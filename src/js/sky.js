// Cielo del cierre: muchas estrellas pequeñas y solo unas pocas que titilan despacio.
export function fillSky(sky, texts) {
  // Secuencia fija: el cielo es siempre el mismo, como si fuera el de una noche concreta.
  let seed = 73421;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const count = innerWidth < 768 ? 120 : 230;
  sky.replaceChildren(
    ...Array.from({ length: count }, (_, i) => {
      const star = document.createElement('i');
      const sparkle = i % 17 === 0;
      star.className = `star${sparkle ? ' star--sparkle' : ''}${i % 5 === 0 ? ' star--twinkle' : ''}`;
      star.style.setProperty('--x', `${(random() * 100).toFixed(2)}%`);
      star.style.setProperty('--y', `${(random() * 100).toFixed(2)}%`);
      star.style.setProperty('--size', `${(sparkle ? 8 + random() * 5 : 1.2 + random() ** 2 * 2.4).toFixed(1)}px`);
      star.style.setProperty('--glow', (0.35 + random() * 0.6).toFixed(2));
      star.style.setProperty('--delay', `${(random() * -7).toFixed(1)}s`);
      return star;
    }),
  );

  // Ninguna estrella cae sobre las letras: allí parecería un punto o una tilde.
  const clearText = () => {
    const boxes = texts.map((text) => text.getBoundingClientRect());
    for (const star of sky.children) {
      const { left, top } = star.getBoundingClientRect();
      star.style.visibility = boxes.some((b) => left > b.left - 10 && left < b.right + 10 && top > b.top - 8 && top < b.bottom + 8) ? 'hidden' : '';
    }
  };
  new ResizeObserver(clearText).observe(sky);
}
