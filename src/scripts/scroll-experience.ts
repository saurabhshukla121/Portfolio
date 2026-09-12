import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Native scroll position directly drives every section reveal. */
export function initScrollExperience() {
  gsap.registerPlugin(ScrollTrigger);
  const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'));
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-section-link]'));
  const progress = document.getElementById('scroll-progress-bar');
  const counter = document.getElementById('section-current');
  const media = gsap.matchMedia();
  const abort = new AbortController();
  let frame = 0;
  let resizeTimer = 0;
  let disposed = false;
  let active = '';
  const desktopScrollStep = 2;

  media.add({
    desktop: '(min-width: 1024px) and (min-height: 720px)',
    reduce: '(prefers-reduced-motion: reduce)',
  }, context => {
    const { desktop, reduce } = context.conditions!;
    if (reduce) return;

    if (desktop) {
      document.documentElement.classList.add('scroll-reveal-ready');
      const sectionStop = (index: number) => index * window.innerHeight * desktopScrollStep;

      // Every scene is fixed by CSS. ScrollTrigger owns only the clip radius,
      // avoiding transform corrections against native sticky positioning.
      sections.slice(1).forEach((next, transitionIndex) => {
        const sectionIndex = transitionIndex + 1;
        gsap.set(next, { '--reveal-radius': '0.08%' });

        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: next,
            start: () => sectionStop(sectionIndex - 1),
            end: () => sectionStop(sectionIndex),
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
          .to(next, {
            '--reveal-radius': '100%',
            duration: 1,
          }, 0);
      });

      document.querySelectorAll<HTMLElement>('#projects .project-reveal').forEach((card, index) => {
        gsap.fromTo(card,
          { rotationY: index % 2 ? -9 : 9, rotationZ: index % 2 ? 2 : -2 },
          { rotationY: 0, rotationZ: 0, ease: 'none', scrollTrigger: {
            trigger: card, start: 'top bottom', end: 'top 55%', scrub: 0.5,
          } });
      });
    }

    // Animate wrappers, never the word spans or card transforms owned by React.
    sections.filter(section => !desktop && section.id !== 'hero').forEach(section => {
      const elements = section.querySelectorAll<HTMLElement>('[data-reveal]');
      elements.forEach((element, index) => {
        gsap.fromTo(element,
          { y: desktop ? 64 : 24, opacity: 0.15, filter: desktop && section.id === 'about' ? 'blur(7px)' : 'blur(0px)' },
          { y: 0, opacity: 1, filter: 'blur(0px)', ease: 'none', scrollTrigger: {
            trigger: element, start: 'top 96%', end: `top ${section.id === 'about' ? 85 : desktop ? 72 - Math.min(index, 3) * 3 : 85}%`,
            scrub: desktop ? 0.35 : true,
          } });
      });
    });
    if (desktop) {
      gsap.fromTo('.contact-orbit', { scale: 0.25, opacity: 0 }, {
        scale: 1, opacity: 1, ease: 'none', scrollTrigger: {
          trigger: '#contact', start: 'top bottom', end: 'top 15%', scrub: 0.5,
        },
      });
    }

    return () => {
      document.documentElement.classList.remove('scroll-reveal-ready');
    };
  });

  function update() {
    frame = 0;
    const range = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 1})`;
    let current: HTMLElement | undefined;
    if (document.documentElement.classList.contains('scroll-reveal-ready')) {
      const sectionStep = window.innerHeight * desktopScrollStep;
      const index = Math.min(
        sections.length - 1,
        Math.max(0, Math.floor((window.scrollY + sectionStep * 0.5) / sectionStep)),
      );
      current = sections[index];
    } else {
      current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= window.innerHeight * 0.35) current = section;
      }
    }
    if (!current || current.id === active) return;
    active = current.id;
    links.forEach(link => {
      if (link.dataset.sectionLink === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (counter) counter.textContent = String(sections.indexOf(current) + 1).padStart(2, '0');
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  function navigate(hash: string, smooth: boolean) {
    const target = hash ? document.getElementById(hash.slice(1)) : sections[0];
    if (!target) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sectionIndex = sections.indexOf(target);
    const targetTop = document.documentElement.classList.contains('scroll-reveal-ready') && sectionIndex >= 0
      ? sectionIndex * window.innerHeight * desktopScrollStep
      : target.offsetTop;
    window.scrollTo({ top: targetTop, behavior: smooth && !reduce ? 'smooth' : 'instant' });
    if (target.matches('[data-section], #main-content')) target.focus({ preventScroll: true });
  }
  document.addEventListener('click', event => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const hash = link.getAttribute('href')!;
    if (hash.length < 2 || !document.getElementById(hash.slice(1))) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(null, '', hash);
    navigate(hash, true);
  }, { signal: abort.signal });
  window.addEventListener('popstate', () => navigate(location.hash, false), { signal: abort.signal });
  window.addEventListener('hashchange', () => navigate(location.hash, false), { signal: abort.signal });
  window.addEventListener('scroll', schedule, { passive: true, signal: abort.signal });
  window.addEventListener('resize', () => {
    schedule();
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => { gsap.matchMediaRefresh(); ScrollTrigger.refresh(); schedule(); }, 180);
  }, { passive: true, signal: abort.signal });
  if (document.readyState !== 'complete') {
    window.addEventListener('load', () => {
      ScrollTrigger.refresh();
      schedule();
    }, { once: true, signal: abort.signal });
  }
  // Keyboard focus should never land on a still-faded reveal after Tab navigation.
  document.addEventListener('focusin', event => {
    const element = (event.target as Element).closest<HTMLElement>('[data-reveal]');
    element?.classList.add('reveal-focused');
  }, { signal: abort.signal });
  void document.fonts.ready.then(() => {
    if (disposed) return;
    gsap.matchMediaRefresh();
    ScrollTrigger.refresh();
    if (location.hash) navigate(location.hash, false);
    update();
  });
  update();
  return () => {
    disposed = true;
    abort.abort();
    cancelAnimationFrame(frame);
    window.clearTimeout(resizeTimer);
    media.revert();
  };
}
