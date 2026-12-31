import { scrollToElement } from './motion.js';

export function startNavigation(nav) {
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map((link) => document.querySelector(link.hash));

  links.forEach((link, index) =>
    link.addEventListener('click', (event) => {
      event.preventDefault();
      scrollToElement(sections[index]);
      (sections[index].querySelector('h2') ?? link).focus({ preventScroll: true });
    }),
  );

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        const active = sections.indexOf(target);
        links.forEach((link, i) => (i === active ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')));
        document.documentElement.classList.toggle('is-night', active === sections.length - 1);
      }
    },
    { rootMargin: '-50% 0px -50% 0px' },
  );
  sections.forEach((section) => observer.observe(section));
  nav.hidden = false;
}
