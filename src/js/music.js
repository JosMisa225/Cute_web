import { openFile } from './vault.js';

// Un instante de silencio: reproducirlo durante el toque autoriza al navegador
// a que la canción suene después, cuando ya se haya descargado y descifrado.
const SILENCE = `data:audio/wav;base64,UklGRmQGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YUAGAACA${'gICA'.repeat(533)}`;
const FADE_MS = 2500;

export function createMusic(button) {
  const audio = new Audio();
  audio.loop = true;
  let track = null;
  let ready = false;
  let stoppedByHer = false;
  let resumeOnReturn = false;

  const sync = () => {
    const playing = ready && !audio.paused;
    button.classList.toggle('is-playing', playing);
    button.setAttribute('aria-label', playing ? 'Pausar música' : 'Reproducir música');
  };
  audio.addEventListener('play', sync);
  audio.addEventListener('pause', sync);

  // Debe llamarse directamente desde un toque o clic.
  function prime() {
    if (ready) return;
    audio.src = SILENCE;
    audio.play().catch(() => {});
  }

  function fadeIn() {
    const start = performance.now();
    audio.volume = 0;
    const timer = setInterval(() => {
      audio.volume = Math.min(1, (performance.now() - start) / FADE_MS);
      if (audio.volume === 1) clearInterval(timer);
    }, 50);
  }

  async function play() {
    if (!track || button.ariaBusy === 'true' || (ready && !audio.paused)) return;
    button.ariaBusy = 'true';
    try {
      if (!ready) {
        const url = await openFile(track.file, track.type);
        audio.src = url;
        ready = true;
        fadeIn();
      }
      if (document.hidden) resumeOnReturn = true;
      else await audio.play();
    } catch (error) {
      // Si el navegador no lo permite, el botón queda listo para otro toque.
      if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') console.warn('No se pudo reproducir la música.', error);
    } finally {
      button.ariaBusy = 'false';
      sync();
    }
  }

  button.addEventListener('click', () => {
    if (ready && !audio.paused) {
      stoppedByHer = true;
      audio.pause();
      return;
    }
    stoppedByHer = false;
    prime();
    play();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resumeOnReturn ||= ready && !audio.paused;
      audio.pause();
    } else if (resumeOnReturn) {
      resumeOnReturn = false;
      play();
    }
  });

  // Se aparta al avanzar en la lectura y vuelve al subir o al llegar al final.
  let last = scrollY;
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - last) < 12) return;
    const atEnd = scrollY + innerHeight > document.documentElement.scrollHeight - 80;
    button.classList.toggle('is-away', scrollY > last && !atEnd);
    last = scrollY;
  }, { passive: true });

  return {
    prime,
    cancel: () => audio.pause(),
    setTrack(music) {
      track = music;
      button.hidden = !music;
      if (!music) audio.pause();
    },
    // Respeta su decisión si ya la había pausado.
    start: () => (stoppedByHer ? undefined : play()),
  };
}
