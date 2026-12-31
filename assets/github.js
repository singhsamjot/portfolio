// Reads public GitHub data and renders the GitHub section. The build uses it to
// save a snapshot, and the page uses it to replace that snapshot with live data.
const API = 'https://api.github.com';
const TIMEOUT_MS = 6000;
const MAX_COMMITS = 6;
const MAX_REPOS = 5;

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function get(path, { fetch, headers, missingOk = false }) {
  const res = await fetch(API + path, { headers: { accept: 'application/vnd.github+json', ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (missingOk && res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${path}`);
  return res.json();
}

/**
 * @param {{ user: string, featured: string[], hidden: string[] }} config `featured` holds "owner/name" repositories.
 */
export async function fetchGitHub(config, { fetch = globalThis.fetch, headers = {} } = {}) {
  const options = { fetch, headers };
  const [repos, ...details] = await Promise.all([
    get(`/users/${config.user}/repos?sort=pushed&per_page=30`, options),
    ...config.featured.map(async (repo) => {
      const [commits, release, runs] = await Promise.all([
        get(`/repos/${repo}/commits?per_page=${MAX_COMMITS}`, options),
        get(`/repos/${repo}/releases/latest`, { ...options, missingOk: true }),
        get(`/repos/${repo}/actions/runs?branch=main&status=completed&per_page=1`, { ...options, missingOk: true }),
      ]);
      return { repo, commits, release, run: runs?.workflow_runs[0] ?? null };
    }),
  ]);

  return {
    fetchedAt: new Date().toISOString(),
    repos: repos
      .filter((r) => !r.fork && !r.archived && !config.hidden.includes(r.name))
      .slice(0, MAX_REPOS)
      .map((r) => {
        const detail = details.find((d) => d.repo === r.full_name);
        return {
          name: r.name,
          url: r.html_url,
          description: r.description,
          language: r.language,
          pushedAt: r.pushed_at,
          release: detail?.release ? { tag: detail.release.tag_name, url: detail.release.html_url } : null,
          checks: detail?.run ? { passed: detail.run.conclusion === 'success', url: detail.run.html_url } : null,
        };
      }),
    commits: details
      .flatMap(({ repo, commits }) =>
        commits.map((c) => ({
          repo: repo.split('/')[1],
          sha: c.sha.slice(0, 7),
          url: c.html_url,
          message: c.commit.message.split('\n')[0],
          date: c.commit.author.date,
        })),
      )
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, MAX_COMMITS),
  };
}

const dateFormat = (timeZone) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone });

export function renderGitHub(data, { timeZone } = {}) {
  const format = dateFormat(timeZone);
  const day = (iso) => `<time datetime="${escapeHtml(iso)}">${format.format(new Date(iso))}</time>`;
  // Every link here should lead to github.com, whatever the response says.
  const link = (href, text) => (href.startsWith('https://github.com/') ? `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>` : escapeHtml(text));

  const commits = data.commits
    .map((c) => `<li><p>${link(c.url, c.message)}</p><p class="meta">${escapeHtml(c.repo)} <code>${escapeHtml(c.sha)}</code> ${day(c.date)}</p></li>`)
    .join('');
  const repos = data.repos
    .map((r) => {
      const facts = [
        r.language && escapeHtml(r.language),
        r.release && link(r.release.url, r.release.tag),
        r.checks && link(r.checks.url, r.checks.passed ? 'checks passing' : 'checks failing'),
        `updated ${day(r.pushedAt)}`,
      ].filter(Boolean);
      return `<li><h4>${link(r.url, r.name)}</h4>${r.description ? `<p>${escapeHtml(r.description)}</p>` : ''}<p class="meta">${facts.map((f) => `<span>${f}</span>`).join('')}</p></li>`;
    })
    .join('');
  return `<div><h3>Latest commits</h3><ol class="commits">${commits}</ol></div><div><h3>Repositories</h3><ul class="repos">${repos}</ul></div>`;
}

export function sourceNote(state, fetchedAt, { timeZone } = {}) {
  const at = new Date(fetchedAt);
  if (state === 'live') return `Live from the GitHub API, checked at ${new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone }).format(at)}.`;
  const saved = `Showing a copy saved on ${dateFormat(timeZone).format(at)}.`;
  return state === 'unavailable' ? `GitHub can't be reached right now. ${saved}` : saved;
}
