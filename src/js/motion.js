const query = matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => query.matches;

export function scrollToElement(element) {
  element.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('is-visible');
      observer.unobserve(target);
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
);
export const observeReveals = (root) => root.querySelectorAll('.reveal, .reveal-sprig').forEach((el) => observer.observe(el));
