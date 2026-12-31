// The lab's examples and sliders, kept in the same ranges and order.
export const KNOBS = {
  quota: { label: 'Provider quota', min: 30_000, max: 600_000, step: 10_000, show: (v) => `${v / 1_000}k tokens/min` },
  workers: { label: 'Batch workers', min: 0, max: 60, step: 1, show: (v) => (v === 1 ? '1 at a time' : `${v} at a time`) },
  batch: { label: 'Batch request size', min: 200, max: 6_000, step: 100, show: (v) => `~${v} tokens` },
  rate: { label: 'Chat requests', min: 1, max: 60, step: 1, show: (v) => `${v} a minute` },
  chat: { label: 'Chat request size', min: 200, max: 6_000, step: 100, show: (v) => `~${v} tokens` },
  weight: { label: 'Chat weight in fairweir', min: 1, max: 8, step: 1, show: (v) => `${v} : 1` },
};

export const DEFAULTS = { quota: 120_000, workers: 24, batch: 2_000, rate: 12, chat: 2_000, weight: 1 };

export const PRESETS = [
  { id: 'flood', label: 'Batch flood', settings: { ...DEFAULTS } },
  { id: 'weighted', label: 'Flood, chat weighted 4 : 1', settings: { ...DEFAULTS, weight: 4 } },
  { id: 'small', label: 'Small chat requests', settings: { ...DEFAULTS, chat: 600, batch: 3_000 } },
  { id: 'room', label: 'Room for everyone', settings: { ...DEFAULTS, workers: 2, quota: 240_000 } },
  { id: 'chat', label: 'Too much chat', settings: { ...DEFAULTS, rate: 60, quota: 90_000 } },
];

export const presetOf = (settings) => PRESETS.find((preset) => Object.keys(DEFAULTS).every((key) => preset.settings[key] === settings[key]))?.id ?? '';
