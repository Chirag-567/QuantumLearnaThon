// One palette for CSS, canvas charts and 3D scenes. Colour is reserved for data:
// classical = burnt sienna, quantum = cobalt (bit 1 / detector D1 = muted violet).
export const COLORS = {
  paper: '#faf9f6',
  surface: '#ffffff',
  sunken: '#f3f1ec',
  rule: '#e4e0d7',
  ruleStrong: '#cbc5b8',
  ink: '#1c1e21',
  muted: '#6b6f76',
  classical: '#b0561a',
  quantum: '#1f5fa8',
  violet: '#6a4c9c',
  photon: '#d4762a',
  beam: '#c0392b',
};

export const hexToRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
