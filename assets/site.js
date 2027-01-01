import { fetchGitHub, renderGitHub, sourceNote } from './github.js';

const CACHE_KEY = 'portfolio:github:v1';
const CACHE_MS = 15 * 60 * 1000;

const hash = location.hash.slice(1);
if (hash && document.querySelector(`.work-list a[href="./${CSS.escape(hash)}/"]`)) {
  location.replace(`./${hash}/`);
}

function whenNear(element, run) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      run();
    },
    { rootMargin: '600px' },
  );
  observer.observe(element);
}

for (const container of document.querySelectorAll('[data-demo]')) {
  whenNear(container, async () => {
    try {
      const { mount } = await import(new URL(container.dataset.demo, document.baseURI));
      mount(container);
    } catch (error) {
      console.error(error);
      const message = container.querySelector('[data-error]');
      if (message) message.hidden = false;
    }
  });
}

for (const menu of document.querySelectorAll('.nav-narrow')) {
  for (const link of menu.querySelectorAll('a')) {
    link.addEventListener('click', () => {
      menu.open = false;
    });
  }
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY));
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // Private browsing or full storage: the page works without a cache.
  }
}

async function showGitHub(section) {
  const body = section.querySelector('[data-github-body]');
  const note = section.querySelector('[data-github-note]');
  const { fetchedAt, ...config } = JSON.parse(section.dataset.github);
  const show = (data, state) => {
    body.innerHTML = renderGitHub(data);
    note.textContent = sourceNote(state, data.fetchedAt);
  };

  const cached = readCache();
  if (cached && Date.now() - Date.parse(cached.fetchedAt) < CACHE_MS) {
    show(cached, 'live');
    return;
  }
  try {
    const data = await fetchGitHub(config);
    writeCache(data);
    show(data, 'live');
  } catch {
    if (cached && cached.fetchedAt > fetchedAt) show(cached, 'unavailable');
    else note.textContent = sourceNote('unavailable', fetchedAt);
  }
}

const github = document.querySelector('[data-github]');
if (github) whenNear(github, () => showGitHub(github));
