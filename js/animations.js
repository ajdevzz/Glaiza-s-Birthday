// @ts-nocheck
/* ==========================================================================
   Subtle Desktop Parallax & Letter Envelope Reveal
   ========================================================================== */

(function () {
  'use strict';

  function initSubtleParallax() {
    const target = document.querySelector('[data-parallax]');
    if (!target) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.innerWidth < 960) return;

    window.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 14;
      const y = (e.clientY / window.innerHeight - 0.5) * 14;
      target.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }, { passive: true });
  }

  function initLetterReveal() {
    const openBtn = document.getElementById('openLetterBtn');
    const gate = document.getElementById('envelopeGate');
    const paper = document.getElementById('letterPaper');

    if (!openBtn || !gate || !paper) return;

    openBtn.addEventListener('click', () => {
      gate.style.transition = 'opacity 0.28s ease, transform 0.28s ease';
      gate.style.opacity = '0';
      gate.style.transform = 'translateY(-8px)';

      window.setTimeout(() => {
        gate.style.display = 'none';
        paper.classList.remove('is-collapsed');
        paper.classList.add('is-revealed');
        paper.setAttribute('tabindex', '-1');
        paper.focus({ preventScroll: true });
      }, 260);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initSubtleParallax();
    initLetterReveal();
  });
})();
