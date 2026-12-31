import { openFile } from './vault.js';
import { createSprig } from './flora.js';

const TYPE = 'image/webp';
// Giro de cada foto, en grados. Las posiciones pares van a la izquierda y las impares a la derecha.
const TILTS = [-6, 5, -4.5, 6, -5.5, 4.5];

const label = (photo, index) => photo.caption || `Fotografía ${index + 1}`;

async function loadInto(button, photo) {
  const img = button.querySelector('img');
  button.querySelector('.photo__error')?.remove();
  try {
    img.src = await openFile(photo.small, TYPE);
    await img.decode();
    img.classList.add('is-loaded');
    return true;
  } catch {
    const message = document.createElement('span');
    message.className = 'photo__error';
    message.textContent = 'No se pudo cargar. Toca para reintentar.';
    button.prepend(message);
    return false;
  }
}

function createPhoto(photo, index, open) {
  const figure = document.createElement('figure');
  figure.className = 'photo reveal';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'photo__open';
  button.style.setProperty('--ratio', `${photo.width} / ${photo.height}`);
  button.setAttribute('aria-label', `Ampliar: ${label(photo, index)}`);
  const img = document.createElement('img');
  img.alt = '';
  button.append(img);
  figure.append(button);
  if (photo.caption) {
    const caption = document.createElement('figcaption');
    caption.textContent = photo.caption;
    caption.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 5C22 1 38 7 58 4S98 2 118 5" /></svg>');
    figure.append(caption);
  }
  button.addEventListener('click', () => {
    if (button.querySelector('.photo__error')) loadInto(button, photo);
    else open(index);
  });
  new IntersectionObserver(
    ([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      loadInto(button, photo);
    },
    { rootMargin: '700px 0px' },
  ).observe(button);
  return figure;
}

export function renderGallery(album, viewer, photos) {
  const open = setupViewer(viewer, photos);
  const spreads = photos.map((photo, index) => {
    const wide = photo.width > photo.height;
    const spread = document.createElement('div');
    spread.className = `spread spread--${index % 2 ? 'right' : 'left'}`;
    spread.classList.toggle('is-wide', wide);
    spread.style.setProperty('--tilt', `${TILTS[index % TILTS.length]}deg`);
    const anchor = document.createElement('span');
    anchor.className = 'anchor';
    anchor.dataset.thread = 'curve';
    const figure = createPhoto(photo, index, open);
    spread.append(anchor, createSprig(wide ? 'posy' : index % 4 < 2 ? 'bloom' : 'branch'), figure);
    return spread;
  });
  album.replaceChildren(...spreads);
}

function setupViewer(viewer, photos) {
  const img = viewer.querySelector('img');
  const caption = viewer.querySelector('figcaption');
  const previous = viewer.querySelector('.viewer__prev');
  const next = viewer.querySelector('.viewer__next');
  let current = 0;

  async function show(index) {
    if (index < 0 || index >= photos.length) return;
    current = index;
    const photo = photos[index];
    previous.hidden = index === 0;
    next.hidden = index === photos.length - 1;
    img.alt = label(photo, index);
    caption.textContent = photo.caption;
    img.removeAttribute('src');
    // Primero la versión ligera; la grande la reemplaza cuando está lista.
    for (const file of [photo.small, photo.large]) {
      try {
        const url = await openFile(file, TYPE);
        if (current !== index) return;
        img.src = url;
      } catch {
        if (current === index && !img.src) caption.textContent = 'No se pudo cargar la fotografía.';
      }
    }
  }

  function open(index) {
    show(index);
    viewer.showModal();
    document.documentElement.style.overflow = 'hidden';
    // Permite cerrar con el gesto o botón «atrás» del celular.
    history.pushState({ viewer: true }, '');
  }

  viewer.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    if (history.state?.viewer) history.back();
  });
  addEventListener('popstate', () => viewer.open && viewer.close());
  viewer.querySelector('.viewer__close').addEventListener('click', () => viewer.close());
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });

  let start = null;
  viewer.addEventListener('touchstart', ({ touches }) => {
    start = touches.length === 1 ? [touches[0].clientX, touches[0].clientY] : null;
  }, { passive: true });
  viewer.addEventListener('touchend', ({ changedTouches: [touch] }) => {
    if (!start || (window.visualViewport?.scale ?? 1) > 1.05) return;
    const [dx, dy] = [touch.clientX - start[0], touch.clientY - start[1]];
    start = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  });

  return open;
}
