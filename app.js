(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
    document.addEventListener('click', event => {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const header = document.querySelector('.site-header');
  if (header && !document.body.classList.contains('menu-page')) {
    let lastY = window.scrollY;
    const onHeaderScroll = () => {
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      const threshold = header.offsetHeight + 20;
      const menuOpen = nav && nav.classList.contains('open');

      if (y <= 10) {
        header.classList.remove('is-floating', 'is-visible');
        lastY = y;
        return;
      }

      if (Math.abs(delta) < 5) return;

      if (y > threshold) {
        header.classList.add('is-floating');
        if (delta < 0 || menuOpen) {
          header.classList.add('is-visible');
        } else {
          header.classList.remove('is-visible');
        }
      } else if (header.classList.contains('is-floating') && delta < 0) {
        header.classList.add('is-visible');
      }
      lastY = y;
    };
    window.addEventListener('scroll', onHeaderScroll, { passive: true });
  }

  const controlsWrap = document.getElementById('menuControlsWrap');
  const controls = document.getElementById('menuControls');
  if (controlsWrap && controls) {
    const searchInput = document.getElementById('menuSearch');
    let lastY = window.scrollY;
    const syncControls = (force = false) => {
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      const rect = controlsWrap.getBoundingClientRect();
      const isFloating = controls.classList.contains('is-floating');

      if (rect.top >= 0) {
        if (isFloating) {
          controls.classList.remove('is-floating', 'is-visible');
          controlsWrap.style.minHeight = '';
        }
        lastY = y;
        return;
      }

      if (!force && Math.abs(delta) < 6) return;

      if (!isFloating && rect.bottom <= 0) {
        controlsWrap.style.minHeight = `${controls.offsetHeight}px`;
        controls.classList.add('is-floating');
        if (delta < 0) {
          requestAnimationFrame(() => controls.classList.add('is-visible'));
        }
      } else if (isFloating) {
        const searchFocused = searchInput && document.activeElement === searchInput;
        if (delta < 0 || searchFocused) {
          controls.classList.add('is-visible');
        } else if (delta > 0) {
          controls.classList.remove('is-visible');
        }
      }
      lastY = y;
    };
    window.addEventListener('scroll', () => syncControls(false), { passive: true });
    window.addEventListener('resize', () => {
      if (controls.classList.contains('is-floating')) {
        controlsWrap.style.minHeight = `${controls.offsetHeight}px`;
      }
      syncControls(true);
    });
    controls.addEventListener('click', () => {
      requestAnimationFrame(() => syncControls(true));
    });
  }

  const locationBoxes = document.querySelectorAll('.location-box');
  if (locationBoxes.length) {
    const mapTitle = document.getElementById('mapTitle');
    const mapCoords = document.getElementById('mapCoords');
    const mapFrame = document.getElementById('mapFrame');
    const mapOpenLink = document.getElementById('mapOpenLink');
    const visitDirectionsLink = document.getElementById('visitDirectionsLink');

    locationBoxes.forEach(box => {
      box.addEventListener('click', () => {
        locationBoxes.forEach(item => {
          const active = item === box;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        if (mapTitle) mapTitle.textContent = box.dataset.title || '';
        if (mapCoords) mapCoords.textContent = box.dataset.coords || '';
        if (mapFrame && box.dataset.embed && mapFrame.getAttribute('src') !== box.dataset.embed) {
          mapFrame.src = box.dataset.embed;
        }
        if (mapFrame && box.dataset.frameTitle) {
          mapFrame.title = box.dataset.frameTitle;
        }
        if (mapOpenLink && box.dataset.maps) mapOpenLink.href = box.dataset.maps;
        if (visitDirectionsLink && box.dataset.maps) visitDirectionsLink.href = box.dataset.maps;
      });
    });
  }

  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    items.forEach(item => observer.observe(item));
  } else items.forEach(item => item.classList.add('is-visible'));
})();
