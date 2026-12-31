// Muestra la carta literalmente (textContent): solo se reparte en hojas y se asignan clases.
const SHORT = 80;

// Primer párrafo de la segunda hoja: el corte entre párrafos más cercano a la mitad.
function findPageBreak(paragraphs) {
  const half = paragraphs.join('').length / 2;
  let best = paragraphs.length;
  let distance = half;
  let length = 0;
  paragraphs.forEach((text, index) => {
    if (index > 1 && Math.abs(length - half) < distance) {
      distance = Math.abs(length - half);
      best = index;
    }
    length += text.length;
  });
  return best;
}

function createSheet(paragraphs) {
  const sheet = document.createElement('article');
  sheet.className = 'sheet reveal';
  sheet.append(...paragraphs);
  return sheet;
}

export function renderLetter(container, paragraphs) {
  const last = paragraphs.length - 1;
  const hasTitle = paragraphs.length > 2 && paragraphs[0].length < SHORT;
  const elements = paragraphs.map((text, index) => {
    const p = document.createElement('p');
    p.textContent = text;
    if (hasTitle && index === 0) p.className = 'sheet__title';
    else if (index === Number(hasTitle)) p.className = 'sheet__opening';
    else if (index === last && text.length < SHORT) p.className = 'sheet__farewell';
    return p;
  });
  const split = findPageBreak(paragraphs);
  const pages = [elements.slice(0, split), elements.slice(split)].filter((page) => page.length);
  container.replaceChildren(...pages.map(createSheet));
}
