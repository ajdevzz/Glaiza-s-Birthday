// @ts-nocheck

(function () {
  'use strict';

  const VALID_PAGES = ['home', 'letter', 'gallery', 'memories', 'cake'];
  let currentPage = 'home';

  function normalizePage(raw) {
    if (!raw) return 'home';
    const clean = String(raw).replace(/^#/, '').trim().toLowerCase();
    if (clean === 'surprise') return 'cake';
    return VALID_PAGES.includes(clean) ? clean : 'home';
  }

  function initNavigation() {
    const views = Array.from(document.querySelectorAll('.page-view[data-page]'));
    const isMultiView = views.length > 1;
    const navTriggers = Array.from(document.querySelectorAll('[data-nav]'));
    const cakeAudioControls = document.getElementById('cakeAudioControls');

    const openBtn = document.getElementById('menuToggle');
    const drawer = document.getElementById('mobileDrawer');
    const closeBtn = document.getElementById('drawerClose');
    const backdrop = document.getElementById('drawerBackdrop');

    function openDrawer() {
      if (!drawer || !openBtn) return;
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      openBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer() {
      if (!drawer || !openBtn) return;
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      openBtn.setAttribute('aria-expanded', 'false');
      if (!document.body.classList.contains('modal-open')) {
        document.body.style.overflow = '';
      }
    }

    if (openBtn) openBtn.addEventListener('click', openDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
        closeDrawer();
      }
    });

    window.addEventListener('pageshow', () => {
      if (!document.body.classList.contains('modal-open')) {
        document.body.style.overflow = '';
      }
    });

    if (!isMultiView) {
      return;
    }

    function showPage(targetPage, updateHash) {
      const page = normalizePage(targetPage);
      const prevPage = currentPage;
      currentPage = page;

      views.forEach((v) => {
        const isMatch = v.getAttribute('data-page') === page;
        v.hidden = !isMatch;
        v.classList.toggle('is-active', isMatch);
        if (isMatch) {
          const t = v.getAttribute('data-title');
          if (t) document.title = t;
        }
      });

      navTriggers.forEach((el) => {
        if (!el.classList.contains('nav-link') && !el.closest('.mobile-drawer__links')) {
          return;
        }
        const isMatch = el.getAttribute('data-nav') === page;
        el.classList.toggle('is-active', isMatch);
        if (isMatch) {
          el.setAttribute('aria-current', 'page');
        } else {
          el.removeAttribute('aria-current');
        }
      });

      if (cakeAudioControls) {
        cakeAudioControls.classList.toggle('is-hidden', page !== 'cake');
      }

      closeDrawer();
      window.scrollTo(0, 0);

      if (updateHash && window.location.hash !== '#' + page) {
        try {
          window.history.pushState({ page: page }, '', '#' + page);
        } catch (err) {
          window.location.hash = page;
        }
      }

      window.dispatchEvent(new CustomEvent('glaiza:pagechange', {
        detail: { page: page, previous: prevPage }
      }));
    }

    navTriggers.forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const target = el.getAttribute('data-nav');
        showPage(target, true);
      });
    });

    window.addEventListener('hashchange', () => {
      showPage(window.location.hash, false);
    });

    window.addEventListener('popstate', () => {
      showPage(window.location.hash, false);
    });

    window.glaizaGoTo = (p) => showPage(p, true);

    showPage(window.location.hash || 'home', false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNavigation);
  } else {
    initNavigation();
  }
})();
