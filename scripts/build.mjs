import { mkdirSync, writeFileSync } from 'node:fs';
import { fetchGitHub } from '../assets/github.js';
import { renderHome, renderNotFound, renderProjectPage, sitePages, githubConfig } from './render.mjs';
import projects from '../projects/index.js';

const root = new URL('../', import.meta.url);
// Pages publishes the committed files as they are. Refresh the saved copy on
// every build so a deploy cannot keep serving an older GitHub snapshot.
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const github = await fetchGitHub(githubConfig, { headers: token ? { authorization: `Bearer ${token}` } : {} });
writeFileSync(new URL('data/github.json', root), `${JSON.stringify(github, null, 2)}\n`);

writeFileSync(new URL('index.html', root), await renderHome(github));
writeFileSync(new URL('404.html', root), renderNotFound());

for (const project of projects) {
  mkdirSync(new URL(`${project.slug}/`, root), { recursive: true });
  writeFileSync(new URL(`${project.slug}/index.html`, root), await renderProjectPage(project));
}

const names = sitePages().map((p) => p.file);
console.log(`Wrote ${names.join(', ')} and 404.html.`);
console.log(`Saved ${github.repos.length} repositories and ${github.commits.length} commits from GitHub.`);
