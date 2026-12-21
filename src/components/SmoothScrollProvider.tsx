import React, { useEffect } from 'react';
import type Lenis from 'lenis';

interface SmoothScrollProps {
  children: React.ReactNode;
}

let activeLenis: Lenis | null = null;

export const setSmoothScrollLocked = (locked: boolean) => {
  if (!activeLenis) return;
  if (locked) activeLenis.stop();
  else activeLenis.start();
};

export const smoothScrollTo = (target: number | string | HTMLElement, offset = 0) => {
  if (activeLenis) {
    activeLenis.scrollTo(target, { offset });
    return;
  }

  let top = 0;
  if (typeof target === 'number') {
    top = target + offset;
  } else {
    const el =
      typeof target === 'string'
        ? document.getElementById(target.replace(/^#/, '')) || document.querySelector(target)
        : target;
    if (!el) return;
    top = el.getBoundingClientRect().top + window.scrollY + offset;
  }

  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
};

export const SmoothScrollProvider: React.FC<SmoothScrollProps> = ({ children }) => {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      activeLenis = null;
      return;
    }

    let disposed = false;
    let cleanup = () => {};

    void (async () => {
      const [{ default: LenisClass }, { default: gsap }, { ScrollTrigger }] = await Promise.all([
        import('lenis'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (disposed) return;

      gsap.registerPlugin(ScrollTrigger);
      const lenis = new LenisClass({
        duration: 1.1,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        touchMultiplier: 1.5,
      });

      activeLenis = lenis;
      const updateScrollTrigger = () => ScrollTrigger.update();
      const updateLenis = (time: number) => lenis.raf(time * 1000);

      lenis.on('scroll', updateScrollTrigger);
      gsap.ticker.add(updateLenis);
      gsap.ticker.lagSmoothing(0);

      cleanup = () => {
        lenis.off('scroll', updateScrollTrigger);
        gsap.ticker.remove(updateLenis);
        if (activeLenis === lenis) activeLenis = null;
        lenis.destroy();
      };
    })().catch((error: unknown) => {
      if (!disposed) {
        console.warn('Smooth scrolling enhancement unavailable; using native scrolling.', error);
      }
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <>{children}</>;
};
