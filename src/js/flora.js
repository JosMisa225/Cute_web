// Flores dibujadas a línea para el álbum, del mismo trazo que la rama del sobre.
const NS = 'http://www.w3.org/2000/svg';
const LEAF = 'M0 0C8-11 25-13 40-2 27 9 9 10 0 0Z';
const VEIN = 'M0 0C12-3 22-3 32-2';
const PETAL = 'M0-2C-11-9-12-24-3-30-1-28 1-28 3-30 12-24 11-9 0-2Z';

// leaves: [x, y, giro, escala] · flowers: [x, y, escala, tono] · buds: [x, y, radio]
const SPRIGS = {
  bloom: {
    box: [150, 270],
    stems: ['M62 268C70 214 50 162 70 104 73 92 76 82 78 72', 'M62 168C84 156 100 142 110 124', 'M62 208C46 196 34 184 28 166'],
    leaves: [[66, 236, -28, 1], [62, 214, -150, 0.7], [59, 180, -158, 0.95], [64, 134, -24, 0.85], [68, 112, -146, 0.8], [90, 150, 14, 0.6]],
    flowers: [[80, 50, 1.25, 'rose'], [113, 112, 0.62, 'cream']],
    buds: [[27, 161, 5]],
  },
  branch: {
    box: [150, 270],
    stems: ['M70 268C76 206 62 142 80 84 86 62 96 42 104 24', 'M73 142C58 126 48 116 42 94', 'M83 78C98 72 110 66 120 52'],
    leaves: [[73, 226, -32, 1.05], [72, 200, -148, 1], [73, 168, -28, 1], [74, 146, -152, 0.55], [79, 106, -24, 0.9], [82, 80, -142, 0.85], [93, 52, -152, 0.65], [104, 24, -66, 0.7]],
    flowers: [[41, 82, 0.6, 'rose']],
    buds: [[122, 48, 4.5], [57, 118, 3.5]],
  },
  posy: {
    box: [150, 130],
    stems: ['M58 74C38 88 24 98 8 104', 'M84 62C104 48 116 36 134 26'],
    leaves: [[44, 84, 168, 0.85], [30, 94, 118, 0.6], [100, 54, 22, 0.8], [112, 42, -78, 0.6], [74, 88, 62, 0.8]],
    flowers: [[62, 62, 1.05, 'rose'], [98, 78, 0.68, 'cream']],
    buds: [[137, 23, 4.5]],
  },
};

function node(name, attributes, ...children) {
  const element = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

const delayed = (element, seconds) => {
  element.style.setProperty('--delay', `${seconds.toFixed(2)}s`);
  return element;
};

function createLeaf([x, y, angle, scale], delay) {
  return node(
    'g',
    { transform: `translate(${x} ${y}) rotate(${angle}) scale(${scale})` },
    delayed(node('g', { class: 'grow' }, node('path', { class: 'sprig__leaf', d: LEAF }), node('path', { class: 'sprig__vein', d: VEIN })), delay),
  );
}

function createFlower([x, y, scale, tone], order) {
  const start = 0.9 + order * 0.35;
  const petals = Array.from({ length: 6 }, (_, i) =>
    node('g', { transform: `rotate(${i * 60 + order * 14})` }, delayed(node('path', { class: 'grow', d: PETAL }), start + i * 0.07)),
  );
  const stamens = Array.from({ length: 6 }, (_, i) => {
    const angle = ((i * 60 + 30) * Math.PI) / 180;
    return node('circle', { class: 'sprig__stamen', cx: Math.sin(angle) * 8, cy: Math.cos(angle) * 8, r: 1.3 });
  });
  const heart = delayed(node('g', { class: 'grow' }, node('circle', { class: 'sprig__heart', r: 4.5 }), ...stamens), start + 0.5);
  return node('g', { class: `sprig__flower sprig__flower--${tone}`, transform: `translate(${x} ${y}) scale(${scale})` }, ...petals, heart);
}

export function createSprig(kind) {
  const { box, stems, leaves, flowers, buds } = SPRIGS[kind];
  const svg = node(
    'svg',
    { viewBox: `0 0 ${box[0]} ${box[1]}` },
    ...stems.map((d, i) => delayed(node('path', { class: 'sprig__stem', d, pathLength: 1 }), i * 0.35)),
    ...leaves.map((leaf, i) => createLeaf(leaf, 0.3 + i * 0.12)),
    ...buds.map(([x, y, r]) => node('g', { transform: `translate(${x} ${y})` }, delayed(node('circle', { class: 'grow sprig__bud', r }), 1))),
    ...flowers.map(createFlower),
  );
  const sprig = document.createElement('div');
  sprig.className = `sprig sprig--${kind} reveal-sprig`;
  sprig.setAttribute('aria-hidden', 'true');
  sprig.append(svg);
  return sprig;
}
