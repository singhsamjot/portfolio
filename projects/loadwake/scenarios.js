export const SCENARIOS = {
  checkout: {
    label: 'Checkout',
    dependency: 'the payment provider',
    story: 'An online checkout calls a payment provider. The provider slows down for a few seconds, and every service in the chain retries. Change the retry policy to bring checkout back.',
    defaults: { retries: 3, budget: false, fault: 12, rps: 110 },
    fault: { min: 2, max: 30, step: 1 },
    rps: { min: 60, max: 130, step: 5 },
  },
  llm: {
    label: 'AI agent',
    dependency: 'the model provider',
    story: 'An AI agent calls a model provider through a shared gateway. The provider slows down, and the app, the agent and the gateway each retry. Change the retry policy to bring the agent back.',
    defaults: { retries: 2, budget: false, fault: 30, rps: 10 },
    fault: { min: 5, max: 60, step: 5 },
    rps: { min: 4, max: 14, step: 1 },
  },
};

export const RETRIES = { min: 0, max: 5, step: 1 };
