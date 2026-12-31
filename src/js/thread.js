import { reducedMotion } from './motion.js';

// Dibuja un único hilo que pasa por todos los elementos [data-thread] visibles.
export function startThread(main) {
  const svg = main.querySelector('.thread');
  const path = svg.querySelector('path');
  let samples = [];
  let total = 0;

  function build() {
    const box = main.getBoundingClientRect();
    const points = [...main.querySelectorAll('[data-thread]')]
      .filter((el) => el.offsetParent)
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return { x: rect.left - box.left, y: rect.top - box.top, type: el.dataset.thread };
      });
    let d = `M${points[0].x} ${points[0].y}`;
    // Con la portada sola, el hilo baja hasta el borde: anuncia que hay más.
    if (main.querySelector('#historia').hidden) points.push({ x: points.at(-1).x, y: box.height, type: 'curve' });
    for (let i = 1; i < points.length; i += 1) {
      const [a, b] = [points[i - 1], points[i]];
      const half = (b.y - a.y) / 2;
      if (b.type === 'line') d += `L${b.x} ${b.y}`;
      else if (b.type === 'finish') d += `C${a.x} ${b.y - 24} ${a.x + 4} ${b.y} ${a.x + 32} ${b.y}L${b.x} ${b.y}`;
      else d += `C${a.x} ${a.y + half} ${b.x} ${b.y - half} ${b.x} ${b.y}`;
    }
    svg.style.height = `${box.height}px`;
    path.setAttribute('d', d);
    total = path.getTotalLength();
    path.style.strokeDasharray = reducedMotion() ? 'none' : total;
    samples = Array.from({ length: 301 }, (_, i) => {
      const length = (total * i) / 300;
      return { length, y: path.getPointAtLength(length).y };
    });
    draw();
  }

  function draw() {
    if (reducedMotion() || !samples.length) return;
    const range = document.documentElement.scrollHeight - innerHeight;
    const progress = range > 0 ? scrollY / range : 1;
    const target = scrollY + innerHeight * (0.65 + 0.35 * progress) + 1;
    let low = 0;
    let high = samples.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (samples[middle].y <= target) low = middle;
      else high = middle - 1;
    }
    path.style.strokeDashoffset = total - samples[low].length;
  }

  let frame = 0;
  addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }, { passive: true });
  new ResizeObserver(build).observe(main);
}
