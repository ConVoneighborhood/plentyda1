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
      ? "You're on the list. We'll email you when Crown Heavy drops."
      : 'Inquiry sent. The team will reply by email.';
    form.reset();
  });
});

// Links still waiting on real URLs
document.querySelectorAll('[data-placeholder]').forEach((a) => {
  a.addEventListener('click', (e) => e.preventDefault());
  a.setAttribute('title', 'Link coming soon');
});

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
