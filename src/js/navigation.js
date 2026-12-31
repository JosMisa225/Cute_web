// Al llegar al cierre nocturno, los controles flotantes cambian a tonos claros.
export function watchNight(section) {
  new IntersectionObserver(
    ([entry]) => document.documentElement.classList.toggle('is-night', entry.isIntersecting),
    { rootMargin: '-50% 0px -50% 0px' },
  ).observe(section);
}
