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
