import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchGitHub, renderGitHub, sourceNote } from '../assets/github.js';

const config = { user: 'sam', featured: ['sam/app'], hidden: ['sam'] };
const repo = (name, extra = {}) => ({
  name,
  full_name: `sam/${name}`,
  html_url: `https://github.com/sam/${name}`,
  description: null,
  language: 'Python',
  pushed_at: '2026-12-30T10:00:00Z',
  fork: false,
  archived: false,
  ...extra,
});
const commit = (sha, date, message) => ({ sha, html_url: `https://github.com/sam/app/commit/${sha}`, commit: { message, author: { date } } });

function api(overrides = {}) {
  const calls = [];
  const routes = {
    '/users/sam/repos': [repo('app'), repo('sam'), repo('copy', { fork: true }), repo('old', { archived: true })],
    '/repos/sam/app/commits': [commit('aaaaaaaaaa', '2026-12-29T00:00:00Z', 'Older'), commit('bbbbbbbbbb', '2026-12-30T00:00:00Z', 'Newer\n\nBody')],
    '/repos/sam/app/releases/latest': 404,
    '/repos/sam/app/actions/runs': { workflow_runs: [{ conclusion: 'success', html_url: 'https://github.com/sam/app/actions/runs/1' }] },
    ...overrides,
  };
  const fetch = async (url, options) => {
    calls.push({ url, options });
    const body = routes[new URL(url).pathname];
    return typeof body === 'number' ? new Response('{}', { status: body }) : Response.json(body);
  };
  return { fetch, calls };
}

test('keeps own active repositories and sorts commits by date', async () => {
  const data = await fetchGitHub(config, api());
  assert.deepEqual(data.repos.map((r) => r.name), ['app']);
  assert.equal(data.repos[0].release, null);
  assert.equal(data.repos[0].checks.passed, true);
  assert.deepEqual(data.commits.map((c) => c.message), ['Newer', 'Older']);
});

test('sends no credentials by default', async () => {
  const { fetch, calls } = api();
  await fetchGitHub(config, { fetch });
  for (const { options } of calls) assert.deepEqual(Object.keys(options.headers), ['accept']);
});

test('rejects when GitHub limits the rate or fails, so the page keeps its saved copy', async () => {
  for (const status of [403, 429, 500]) await assert.rejects(fetchGitHub(config, api({ '/users/sam/repos': status })), new RegExp(status));
});

test('escapes repository text and refuses links that leave github.com', () => {
  const html = renderGitHub({
    commits: [{ repo: 'app', sha: 'abc1234', url: 'javascript:alert(1)', message: '<img src=x onerror=alert(1)>', date: '2026-12-30T00:00:00Z' }],
    repos: [{ name: 'app', url: 'https://github.com/sam/app', description: '"><script>', language: null, pushedAt: '2026-12-30T00:00:00Z', release: null, checks: null }],
  });
  assert.doesNotMatch(html, /<img|<script|javascript:/);
});

test('says where the data came from', () => {
  const at = '2026-12-30T20:05:00Z';
  const utc = { timeZone: 'UTC' };
  assert.match(sourceNote('live', at, utc), /^Live from the GitHub API, checked at 8:05/);
  assert.equal(sourceNote('saved', at, utc), 'Showing a copy saved on Dec 30, 2026.');
  assert.equal(sourceNote('unavailable', at, utc), "GitHub can't be reached right now. Showing a copy saved on Dec 30, 2026.");
});
