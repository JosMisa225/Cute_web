import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/playfair-display/latin-400-italic.css';
import '@fontsource/lato/latin-400.css';
import '@fontsource/caveat/latin-600.css';
import '@fontsource/pinyon-script/latin-400.css';
import '../css/styles.css';
import '../css/animations.css';
import '../css/responsive.css';

import { unlock, resume, WrongPassphrase, NotReady } from './vault.js';
import { renderLetter } from './letter.js';
import { renderGallery } from './gallery.js';
import { startNavigation } from './navigation.js';
import { fillSky } from './sky.js';
import { startThread } from './thread.js';
import { createMusic } from './music.js';
import { observeReveals, reducedMotion, scrollToElement } from './motion.js';

const $ = (id) => document.getElementById(id);
const cover = $('prologo');
const discover = $('descubrir');
const form = $('llave');
const input = $('clave');
const notice = $('aviso');
const song = createMusic($('musica'));
let unlocked = false;

function reveal({ letter, photos, music }) {
  unlocked = true;
  renderLetter($('hoja'), letter);
  renderGallery($('album'), $('visor'), photos);
  $('recuerdos').hidden = photos.length === 0;
  $('historia').hidden = false;
  if (!photos.length) document.querySelector('.marks a[href="#recuerdos"]').remove();
  fillSky($('cielo'), [...document.querySelectorAll('.ending__text h2, .ending__phrase, .ending__date')]);
  observeReveals($('historia'));
  startNavigation($('marcas'));
  song.setTrack(music);
}

async function enter() {
  cover.classList.add('is-open');
  if (!reducedMotion()) await new Promise((done) => setTimeout(done, 1500));
  scrollToElement($('carta'));
  $('carta-titulo').focus({ preventScroll: true });
}

discover.addEventListener('click', () => {
  if (unlocked) {
    song.prime();
    song.start();
    enter();
    return;
  }
  discover.hidden = true;
  form.hidden = false;
  input.focus();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = form.querySelector('button');
  if (submit.disabled) return;
  if (!input.value.trim()) return input.focus();
  submit.disabled = true;
  song.prime();
  notice.textContent = 'Abriendo…';
  try {
    const content = await unlock(input.value);
    input.value = '';
    input.blur();
    notice.textContent = '';
    form.hidden = true;
    discover.hidden = false;
    reveal(content);
    song.start();
    await enter();
  } catch (error) {
    song.cancel();
    if (error instanceof WrongPassphrase) {
      notice.textContent = 'Esa no es la fecha. Inténtalo otra vez.';
      input.select();
    } else if (error instanceof NotReady) {
      notice.textContent = 'Este regalo todavía se está preparando.';
    } else {
      console.error(error);
      notice.textContent = 'No se pudo abrir. Revisa la conexión e inténtalo de nuevo.';
    }
  } finally {
    submit.disabled = false;
  }
});

const saved = await resume();
if (saved && !unlocked) reveal(saved);
startThread($('libro'));
