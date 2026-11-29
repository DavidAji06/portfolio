const reticle = document.getElementById('reticle');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (reticle && finePointer) {
  let rx = window.innerWidth / 2;
  let ry = window.innerHeight / 2;
  let tx = rx, ty = ry;

  document.addEventListener('mousemove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
  }, { passive: true });

  const drawReticle = () => {
    rx += (tx - rx) * 0.28;
    ry += (ty - ry) * 0.28;
    reticle.style.left = rx + 'px';
    reticle.style.top  = ry + 'px';
    requestAnimationFrame(drawReticle);
  };
  drawReticle();

  // Lock onto interactive targets
  const targets = 'a, button, .entry, .spec-row, .ledger-row';
  document.querySelectorAll(targets).forEach((el) => {
    el.addEventListener('mouseenter', () => reticle.classList.add('locked'));
    el.addEventListener('mouseleave', () => reticle.classList.remove('locked'));
  });
}

const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('compact', window.scrollY > 60);
}, { passive: true });


const phrases = [
  'CS student @ Manchester',
  'Full-stack developer',
  'MoD Cyber Bursary holder',
  'Hackathon builder',
  'Looking for internships',
];

const twEl = document.getElementById('typewriter');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (twEl && reduceMotion) {
  twEl.textContent = phrases[0];
} else if (twEl) {
  let phraseIdx = 0;
  let charIdx = 0;
  let deleting = false;

  const typeLoop = () => {
    const current = phrases[phraseIdx];

    if (!deleting) {
      twEl.textContent = current.slice(0, ++charIdx);
      if (charIdx === current.length) {
        deleting = true;
        setTimeout(typeLoop, 2000);
        return;
      }
      setTimeout(typeLoop, 62);
    } else {
      twEl.textContent = current.slice(0, --charIdx);
      if (charIdx === 0) {
        deleting = false;
        phraseIdx = (phraseIdx + 1) % phrases.length;
        setTimeout(typeLoop, 320);
        return;
      }
      setTimeout(typeLoop, 28);
    }
  };
  typeLoop();
}

const riseEls = document.querySelectorAll(
  '.entry, .ledger-row, .spec-row, .ro-cell, .contact-lede, .contact-body, .contact-email, .crow, .about-prose > p, .titleblock'
);
riseEls.forEach((el) => el.classList.add('rise'));

const riseObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const siblings = Array.from(entry.target.parentElement.children);
    const delay = Math.min(siblings.indexOf(entry.target), 6) * 80;
    setTimeout(() => entry.target.classList.add('shown'), delay);
    riseObserver.unobserve(entry.target);
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

riseEls.forEach((el) => riseObserver.observe(el));

const headObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('plotted');
    headObserver.unobserve(entry.target);
  });
}, { threshold: 0.5 });

document.querySelectorAll('.head').forEach((h) => headObserver.observe(h));

const termLines = document.querySelectorAll('.t-line');
if (!reduceMotion) {
  termLines.forEach((line, i) => {
    line.style.opacity = '0';
    line.style.transform = 'translateX(-6px)';
    line.style.transition = 'opacity 0.32s ease, transform 0.32s ease';
    setTimeout(() => {
      line.style.opacity = '1';
      line.style.transform = 'none';
    }, 700 + i * 110);
  });
}

// Project schematics: each line draws itself in document order when the figure scrolls into view.
// Trick: set the dash length to the path's full length, offset it by the same amount (hidden),
// then transition the offset to 0 so the stroke "draws" from start to end.
const schems = document.querySelectorAll('.schem');

if (schems.length && !reduceMotion && 'IntersectionObserver' in window) {
  schems.forEach((fig) => {
    let t = 0;
    fig.querySelectorAll('path, text').forEach((el) => {
      if (el.tagName.toLowerCase() === 'path') {
        const len = Math.ceil(el.getTotalLength()) + 1;
        el.style.setProperty('--len', len);
        el.style.setProperty('--d', t + 'ms');
        t += 70;
      } else {
        el.style.setProperty('--d', (t + 120) + 'ms');
      }
    });
    fig.classList.add('armed');
  });

  const drawObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('drawn');
      drawObserver.unobserve(entry.target);
    });
  }, { threshold: 0.35 });

  schems.forEach((fig) => drawObserver.observe(fig));
}

const sheets = [
  { id: 'home',       num: '00', name: 'Cover' },
  { id: 'about',      num: '01', name: 'About' },
  { id: 'projects',   num: '02', name: 'Projects' },
  { id: 'experience', num: '03', name: 'Experience' },
  { id: 'contact',    num: '04', name: 'Contact' },
];

// Scroll ruler: one tick per section, plus a marker that tracks scroll progress.
const ruler = document.getElementById('ruler');
const rulerTicks = [];

if (ruler) {
  const tickBox = document.getElementById('ruler-ticks');
  const marker = document.getElementById('ruler-marker');
  const readout = document.getElementById('rm-read');

  sheets.forEach((s) => {
    const section = document.getElementById(s.id);
    if (!section) return;
    const tick = document.createElement('div');
    tick.className = 'ruler-tick';
    tick.dataset.id = s.id;
    tick.innerHTML = '<span>' + s.num + '</span>';
    tickBox.appendChild(tick);
    rulerTicks.push({ el: tick, section });
  });

  let maxScroll = 1;
  let rulerH = 0;

  const updateRuler = () => {
    const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    marker.style.transform = 'translateY(' + (p * rulerH) + 'px) translateY(-50%)';
    readout.textContent = String(Math.round(p * 100)).padStart(3, '0');
  };

  // Section positions change when fonts load or the window resizes, so recompute them.
  const layoutRuler = () => {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    rulerH = ruler.clientHeight;
    rulerTicks.forEach(({ el, section }) => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      el.style.top = (Math.min(1, top / maxScroll) * rulerH) + 'px';
    });
    updateRuler();
  };

  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; updateRuler(); });
  }, { passive: true });

  window.addEventListener('resize', layoutRuler);
  window.addEventListener('load', layoutRuler);
  if ('ResizeObserver' in window) new ResizeObserver(layoutRuler).observe(document.body);
  layoutRuler();
}

const siNum = document.getElementById('si-num');
const siName = document.getElementById('si-name');
const navLinks = document.querySelectorAll('.nav-links a');

const setSheet = (id) => {
  const sheet = sheets.find((s) => s.id === id);
  if (!sheet) return;
  siNum.textContent = sheet.num;
  siName.textContent = sheet.name;
  navLinks.forEach((link) => {
    link.classList.toggle('current', link.getAttribute('href') === '#' + id);
  });
  rulerTicks.forEach(({ el }) => {
    el.classList.toggle('current', el.dataset.id === id);
  });
};

// Watch a thin line 40% down the screen: whichever section crosses it is current.
// This works however tall a section is (ratio thresholds fail on long sections, e.g. on phones).
const sheetObserver = new IntersectionObserver((entries) => {
  const visible = entries.find((e) => e.isIntersecting);
  if (visible) setSheet(visible.target.id);
}, { threshold: 0, rootMargin: '-40% 0px -59% 0px' });

sheets.forEach((s) => {
  const el = document.getElementById(s.id);
  if (el) sheetObserver.observe(el);
});