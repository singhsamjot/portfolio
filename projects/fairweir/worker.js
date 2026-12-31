import { labUrl, run } from './model.js';

self.onmessage = ({ data: { id, settings } }) => {
  try {
    self.postMessage({ id, result: run(settings), url: labUrl(settings) });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
