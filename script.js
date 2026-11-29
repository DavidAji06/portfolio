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

  // Lock onto interactive targets. One listener on the document (event delegation)
  // also covers elements added later, like links printed by the terminal.
  const targets = 'a, button, input, .entry, .spec-row, .ledger-row';
  document.addEventListener('mouseover', (e) => {
    reticle.classList.toggle('locked', !!e.target.closest(targets));
  }, { passive: true });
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
// ---------------------------------------------------------------------------
// Interactive terminal
// Projects, experience, skills and contact details are read from the page itself,
// so the terminal stays in sync whenever the HTML changes.
// ---------------------------------------------------------------------------
const termBody = document.getElementById('console-body');
const termIntro = document.getElementById('t-intro');
const termHistory = document.getElementById('t-history');
const termInput = document.getElementById('t-input');

if (termBody && termHistory && termInput) {
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const slugify = (str) => str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const pad = (str, n) => str.padEnd(n, ' ');

  const projects = [...document.querySelectorAll('.entry')].map((el) => {
    const title = text(el.querySelector('.entry-title'));
    const link = el.querySelector('.em-link');
    return {
      el,
      title,
      slug: slugify(title),
      num: text(el.querySelector('.entry-no')),
      kind: text(el.querySelector('.em-v')).toLowerCase(),
      repo: link ? link.href : '',
    };
  });

  const roles = [...document.querySelectorAll('.ledger-row')].map((el) => {
    const titleEl = el.querySelector('.lr-title');
    return {
      date: text(el.querySelector('.lr-date')),
      title: titleEl ? titleEl.firstChild.textContent.trim() : '',
    };
  });

  const sectionIds = ['about', 'projects', 'experience', 'contact'];
  const files = ['about.txt', 'skills.txt', 'contact.txt'];

  // --- output helpers (textContent only, so typed input is never treated as HTML) ---
  const span = (str, cls) => {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = str;
    return s;
  };
  const link = (label, href, newTab = true) => {
    const a = document.createElement('a');
    a.className = 't-link';
    a.href = href;
    a.textContent = label;
    if (newTab) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  };
  const print = (parts, cls = 't-out') => {
    const row = document.createElement('div');
    row.className = 't-line ' + cls;
    (Array.isArray(parts) ? parts : [parts]).forEach((p) => {
      row.appendChild(typeof p === 'string' ? document.createTextNode(p) : p);
    });
    termHistory.appendChild(row);
  };
  const echo = (cmd) => print(span('$ ' + cmd, 't-cmd'), '');
  const scrollDown = () => { termBody.scrollTop = termBody.scrollHeight; };

  const goTo = (el, block = 'start') => {
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block });
  };
  const ping = (el) => {
    el.classList.add('pinged');
    setTimeout(() => el.classList.remove('pinged'), 2400);
  };
  const findProject = (q) => {
    if (!q) return null;
    const n = q.replace(/^0+/, '');
    return projects.find((p) => p.slug === q || (n && p.num.replace(/^0+/, '') === n))
      || projects.find((p) => p.slug.includes(q));
  };

  // --- commands ---
  const commands = {
    help() {
      [
        ['ls', 'list files'],
        ['ls projects', 'list my projects'],
        ['ls experience', "list where I've been"],
        ['open <project>', 'jump to a project'],
        ['repo <project>', 'open its GitHub repo'],
        ['cat <file>', files.join(', ')],
        ['cd <section>', sectionIds.join(', ')],
        ['whoami', 'who I am'],
        ['contact', 'how to reach me'],
        ['clear', 'clear the screen'],
      ].forEach(([cmd, desc]) => print([span(pad(cmd, 16), 't-cmd'), desc]));
    },

    ls(arg) {
      const dir = arg.replace(/\/$/, '');
      if (!dir || dir === '.' || dir === '~') {
        print([span('projects/', 't-dir'), '  ', span('experience/', 't-dir'), '  ' + files.join('  ')]);
      } else if (dir === 'projects') {
        projects.forEach((p) => print([span(p.num, 't-hash'), pad(p.title, 18), span(p.kind, 't-dim')]));
        print('open <name> to jump to one, e.g. open ' + projects[0].slug, 't-dim');
      } else if (dir === 'experience') {
        roles.forEach((r) => print([span(pad(r.date, 11), 't-hash'), r.title]));
      } else {
        print('ls: ' + arg + ': no such directory', 't-err');
      }
    },

    cat(arg) {
      const file = arg.replace(/\.txt$/, '');
      if (!file) {
        print('cat: which file? Try cat about.txt', 't-err');
      } else if (file === 'about') {
        document.querySelectorAll('.about-prose > p:not(.lede)').forEach((p) => print(text(p)));
      } else if (file === 'skills') {
        document.querySelectorAll('.spec-row').forEach((row) => {
          print([span(pad(text(row.querySelector('.spec-k')).toLowerCase(), 15), 't-dim'), text(row.querySelector('.spec-v'))]);
        });
      } else if (file === 'contact') {
        commands.contact();
      } else {
        print('cat: ' + arg + ': no such file', 't-err');
      }
    },

    open(arg) {
      const p = findProject(arg);
      if (!p) {
        print(arg ? 'open: no project called "' + arg + '". Try ls projects' : 'open: which project? Try ls projects', 't-err');
        return;
      }
      print('opening ' + p.title + '...');
      goTo(p.el, 'center');
      ping(p.el);
    },

    repo(arg) {
      const p = findProject(arg);
      if (!p || !p.repo) {
        print('repo: no project called "' + arg + '". Try ls projects', 't-err');
        return;
      }
      print(['opening ', link(p.repo.replace(/^https?:\/\//, ''), p.repo)]);
      window.open(p.repo, '_blank', 'noopener');
    },

    cd(arg) {
      const dest = arg.replace(/\/$/, '');
      if (!dest || dest === '~' || dest === '..' || dest === 'home') {
        goTo(document.getElementById('home'));
      } else if (sectionIds.includes(dest)) {
        goTo(document.getElementById(dest));
      } else {
        print('cd: no such section: ' + arg, 't-err');
      }
    },

    whoami() {
      print('david-ajidagba');
      print(text(document.querySelector('.nav-mark-role')).toLowerCase() + ' · cs @ manchester', 't-dim');
    },

    contact() {
      const email = document.querySelector('.contact-email');
      if (email) print([span(pad('email', 10), 't-dim'), link(text(email), email.href, false)]);
      document.querySelectorAll('.crow').forEach((a) => {
        const label = text(a.querySelector('.crow-k')).toLowerCase();
        const handle = a.querySelector('.crow-v').firstChild.textContent.trim();
        print([span(pad(label, 10), 't-dim'), link(handle, a.href)]);
      });
    },

    clear() {
      termHistory.replaceChildren();
      if (termIntro) termIntro.hidden = true;
    },

    // not listed in help: small extras for people who go looking
    hire() {
      print(text(document.querySelector('.stamp')) + '.');
      commands.contact();
    },
    sudo(arg) {
      if (arg.startsWith('hire')) commands.hire();
      else print('sudo: permission denied. Try hire', 't-err');
    },
  };

  const run = (raw) => {
    const line = raw.trim().replace(/\s+/g, ' ');
    echo(line);
    if (line) {
      const [name, ...rest] = line.split(' ');
      const cmd = name.toLowerCase();
      const arg = rest.join(' ').toLowerCase();
      if (Object.prototype.hasOwnProperty.call(commands, cmd)) {
        commands[cmd](arg);
      } else {
        print(['command not found: ' + name + '. Type ', span('help', 't-cmd'), ' for a list.'], 't-err');
      }
    }
    scrollDown();
  };

  // --- tab completion ---
  const completions = {
    '':   () => ['help', 'ls', 'open', 'repo', 'cat', 'cd', 'whoami', 'contact', 'clear'],
    ls:   () => ['projects', 'experience'],
    open: () => projects.map((p) => p.slug),
    repo: () => projects.map((p) => p.slug),
    cat:  () => files,
    cd:   () => sectionIds,
  };

  const complete = (value) => {
    const m = value.match(/^\s*(\S+)\s+(.*)$/); // "command arg"
    const cmd = m ? m[1].toLowerCase() : '';
    const word = (m ? m[2] : value.trim()).toLowerCase();
    const source = completions[cmd];
    if (!source) return false;

    // prefer options that start with what was typed; fall back to ones that contain it ("sto" finds the-stock-signal)
    let matches = source().filter((option) => option.startsWith(word));
    if (!matches.length && word) matches = source().filter((option) => option.includes(word));
    if (matches.length === 1) {
      termInput.value = cmd ? cmd + ' ' + matches[0] : matches[0] + ' ';
      return true;
    }
    if (matches.length > 1) {
      echo(value.trim());
      print(matches.join('   '), 't-dim');
      scrollDown();
      return true;
    }
    return false;
  };

  // --- keyboard: Enter runs, Up/Down walk history, Tab completes ---
  const past = [];
  let pastIdx = 0;
  const remember = (cmd) => {
    if (cmd.trim()) past.push(cmd.trim());
    pastIdx = past.length;
  };

  termInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const value = termInput.value;
      termInput.value = '';
      remember(value);
      run(value);
    } else if (e.key === 'ArrowUp' && past.length) {
      e.preventDefault();
      pastIdx = Math.max(0, pastIdx - 1);
      termInput.value = past[pastIdx];
    } else if (e.key === 'ArrowDown' && past.length) {
      e.preventDefault();
      pastIdx = Math.min(past.length, pastIdx + 1);
      termInput.value = past[pastIdx] || '';
    } else if (e.key === 'Tab' && !e.shiftKey && termInput.value.trim()) {
      // only take over Tab when there is something to complete, so keyboard users can still tab past
      if (complete(termInput.value)) e.preventDefault();
    }
  });

  // clicking anywhere in the terminal focuses the input (unless selecting text or clicking a link)
  termBody.addEventListener('click', (e) => {
    if (e.target.closest('a') || String(window.getSelection())) return;
    termInput.focus({ preventScroll: true });
  });

  // --- suggested commands: type the command out, then run it ---
  let typing = false;
  document.querySelectorAll('.tt-cmd').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (typing) return;
      const cmd = btn.dataset.cmd;
      if (reduceMotion) {
        remember(cmd);
        run(cmd);
        return;
      }
      typing = true;
      let i = 0;
      const type = () => {
        termInput.value = cmd.slice(0, ++i);
        if (i < cmd.length) {
          setTimeout(type, 38);
          return;
        }
        setTimeout(() => {
          termInput.value = '';
          remember(cmd);
          run(cmd);
          typing = false;
        }, 220);
      };
      type();
    });
  });
}