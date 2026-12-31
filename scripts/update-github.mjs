// Saves the GitHub data shown when the live API can't be reached.
import { writeFileSync } from 'node:fs';
import { fetchGitHub } from '../assets/github.js';
import { githubConfig } from './render.mjs';

const token = process.env.GITHUB_TOKEN;
const data = await fetchGitHub(githubConfig, { headers: token ? { authorization: `Bearer ${token}` } : {} });
writeFileSync(new URL('../data/github.json', import.meta.url), `${JSON.stringify(data, null, 2)}\n`);
console.log(`Saved ${data.repos.length} repositories and ${data.commits.length} commits. Run npm run build next.`);
