// Photos: brighten into view, open full size
document.documentElement.classList.add('js');
const photos = [...document.querySelectorAll('[data-photo]')];
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); }
  }), { threshold: .15 });
  photos.forEach((p) => io.observe(p));
} else photos.forEach((p) => p.classList.add('seen'));

const viewer = document.querySelector('.viewer');
if (viewer && viewer.showModal) {
  const big = viewer.querySelector('img');
  let at = 0;
  const show = (i) => {
    at = (i + photos.length) % photos.length;
    const thumb = photos[at].querySelector('img');
    big.src = thumb.currentSrc || thumb.src; // instant, then full size
    big.alt = thumb.alt;
    const full = new Image();
    const want = at;
    full.onload = () => { if (want === at) big.src = full.src; };
    full.src = photos[at].href;
  };
  photos.forEach((p, i) => p.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault(); show(i); viewer.showModal();
  }));
  viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
  viewer.querySelector('.viewer-prev').addEventListener('click', () => show(at - 1));
  viewer.querySelector('.viewer-next').addEventListener('click', () => show(at + 1));
  big.addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
}

// Mobile menu
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('site-nav');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
});
nav.addEventListener('click', (e) => {
  if (e.target.tagName === 'A' && nav.classList.contains('open')) toggle.click();
});

// Pre-select inquiry type from "Ask about a session"
document.querySelectorAll('[data-inquiry]').forEach((link) => {
  link.addEventListener('click', () => {
    const select = document.getElementById('f-type');
    if (select) select.value = link.dataset.inquiry;
  });
});

// Forms (front end only — not connected to a backend yet)
document.querySelectorAll('form[data-form]').forEach((form) => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = form.querySelector('.form-note');
    if (!form.checkValidity()) {
      const first = form.querySelector(':invalid');
      note.textContent = first && first.type === 'email'
        ? 'Enter a valid email address, like name@example.com.'
        : 'Fill in the highlighted fields to send this.';
      note.classList.add('error');
      if (first) first.focus();
      return;
    }
    note.classList.remove('error');
    note.textContent = form.dataset.form === 'signup'
      ? "You're on the list. You'll hear about Crown Heavy and merch drops first."
      : 'Inquiry sent. PlentyDa1 will reply by email with rates and availability.';
    form.reset();
  });
});

// Links still waiting on real URLs
document.querySelectorAll('[data-placeholder]').forEach((a) => {
  a.addEventListener('click', (e) => e.preventDefault());
  a.setAttribute('title', 'Link coming soon');
});

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

// Overseer timecode
const tc = document.querySelector('[data-timecode]');
if (tc) {
  const start = performance.now();
  const pad = (n) => String(n).padStart(2, '0');
  const tick = () => {
    const t = (performance.now() - start) / 1000;
    tc.textContent = `${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(Math.floor(t) % 60)}:${pad(Math.floor((t % 1) * 24))}`;
    requestAnimationFrame(tick);
  };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) tick();
}
