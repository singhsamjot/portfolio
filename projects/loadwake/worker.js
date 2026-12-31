import { runScenario, shareUrl } from './model.js';

self.onmessage = async ({ data: { id, settings } }) => {
  try {
    self.postMessage({ id, result: runScenario(settings), url: await shareUrl(settings) });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
