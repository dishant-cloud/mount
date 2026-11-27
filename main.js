/* ==========================================================================
   MOUNT JEE NEET — "The Ascent"
   main.js (ES module, no build step)

   1. CONFIG            — everything the owner is likely to edit
   2. Helpers / env
   3. UI                — nav, reveals, counters, tilt, altimeter, chat, form
   4. Scroll model      — section positions -> climb progress (0..1)
   5. 3D scene          — Three.js, loaded lazily; the page works without it
   6. Boot + the single requestAnimationFrame loop
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. CONFIG — edit these values, save, re-upload. Nothing else is required.
   -------------------------------------------------------------------------- */
const CONFIG = {
  // Name used in the enquiry message sent to WhatsApp / email / the form backend.
  siteName: 'Mount JEE NEET',

  // Shown on the page and used for tel: links.
  phoneDisplay: '+91 97609 88233',
  phoneE164: '+919760988233',

  // WhatsApp number that receives enquiries: country code + number, digits only.
  whatsappNumber: '919760988233',

  // Email addresses shown on the page. Enquiries by email go to emailAdmissions.
  emailInfo: 'info@mountjeeneet.com',
  emailAdmissions: 'admissions@mountjeeneet.com',

  // Status text at the start of the hero badge ("<this> — Limited Seats"),
  // e.g. 'Admissions Open' or 'Starting 6th July 2027'.
  // (Also update the same text in index.html so search engines / no-JS see it.)
  batchStart: 'Admissions Open',

  // OPTIONAL. If you have a form backend (Formspree, Getform, Basin, a Google
  // Apps Script web app, your own API…), paste its URL here. The form will then
  // POST JSON to it and show success / failure inline. Leave '' to use the
  // WhatsApp hand-off (with an email fallback link).
  FORM_ENDPOINT: '',

  // Decorative altitude read-out on the progress indicator, in metres
  // (roughly Gauchar's elevation -> Nanda Devi's summit).
  altitudeBase: 800,
  altitudeSummit: 7816,

  // Set to false to switch the WebGL mountain off entirely (CSS sky is used).
  enable3D: true,
};

/* --------------------------------------------------------------------------
   2. Helpers / environment
   -------------------------------------------------------------------------- */
const root = document.documentElement;
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function onMedia(mq, fn) {
  if (mq.addEventListener) mq.addEventListener('change', fn);
  else if (mq.addListener) mq.addListener(fn);
}

const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
const mqCoarse = window.matchMedia('(pointer: coarse)');

const SECTION_IDS = ['home', 'about', 'features', 'courses', 'mentorship', 'cta', 'contact'];
const STEP_NAMES = ['Base Camp', 'Camp 1', 'Camp 2', 'Camp 3', 'Camp 4', 'Final Ridge', 'Summit'];
const STEPS = SECTION_IDS.length - 1; // 6 intervals

const app = {
  reduced: mqReduced.matches,
  p: 0,          // damped climb progress 0..1
  target: 0,     // raw climb progress 0..1
  scene: null,   // 3D controller once loaded
  glActive: false,
};

onMedia(mqReduced, () => {
  app.reduced = mqReduced.matches;
  if (app.scene) app.scene.invalidate();
});

/* --------------------------------------------------------------------------
   3. UI
   -------------------------------------------------------------------------- */

/** Push CONFIG values into the page so there is one source of truth at runtime. */
function applyConfig() {
  $$('[data-cfg]').forEach((el) => {
    const key = el.getAttribute('data-cfg');
    if (key === 'batchStart') {
      el.textContent = CONFIG.batchStart;
    } else if (key === 'phone') {
      el.textContent = CONFIG.phoneDisplay;
      el.setAttribute('href', 'tel:' + CONFIG.phoneE164);
    } else if (key === 'emailInfo' || key === 'emailAdmissions') {
      el.textContent = CONFIG[key];
      el.setAttribute('href', 'mailto:' + CONFIG[key]);
    }
  });
  // Keep the form's no-JS mailto target in step with CONFIG as well.
  const form = $('#enquiry-form');
  if (form) form.setAttribute('action', 'mailto:' + CONFIG.emailAdmissions + '?subject=' + encodeURIComponent('Admission enquiry'));
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
}

/* ---- navigation ---- */
function initNav() {
  const header = $('#site-header');
  const toggle = $('.nav-toggle');
  const panel = $('#site-nav');
  const links = $$('[data-nav]');
  let open = false;
  let stuck = false;
  let activeId = '';

  function setOpen(next, returnFocus) {
    open = next;
    root.classList.toggle('nav-open', open);
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (!open && returnFocus) toggle.focus();
    }
  }

  if (toggle && panel) {
    // Everything that stays visible while the sheet is open: logo, links, CTA, toggle.
    const bar = header || panel.parentElement || panel;
    toggle.addEventListener('click', () => setOpen(!open, false));
    // Any link in the header closes the sheet — including the logo, which sits above it.
    bar.addEventListener('click', (e) => {
      if (open && e.target.closest('a')) setOpen(false, false);
    });
    document.addEventListener('keydown', (e) => {
      if (!open) return;
      if (e.key === 'Escape') {
        setOpen(false, true);
      } else if (e.key === 'Tab') {
        // DOM order, so Tab walks the list natively and we only wrap at the ends.
        const items = $$('a[href], button', bar);
        if (items.indexOf(toggle) === -1) items.push(toggle);
        const first = items[0];
        const last = items[items.length - 1];
        const cur = document.activeElement;
        if (items.indexOf(cur) === -1) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && cur === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
      }
    });
    onMedia(window.matchMedia('(min-width: 960px)'), (e) => { if (e.matches && open) setOpen(false, false); });
  }

  return {
    setStuck(v) {
      if (v === stuck || !header) return;
      stuck = v;
      header.classList.toggle('is-stuck', v);
    },
    setActive(id) {
      if (id === activeId) return;
      activeId = id;
      links.forEach((a) => {
        if (a.getAttribute('data-nav') === id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    },
  };
}

/* ---- scroll reveals ---- */
function initReveal() {
  const els = $$('[data-reveal]');
  if (!els.length) return;
  if (!('IntersectionObserver' in window) || app.reduced) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  els.forEach((el) => io.observe(el));
}

/* ---- stat count-up ---- */
function initCountUp() {
  const nums = $$('[data-count]');
  if (!nums.length || app.reduced || !('IntersectionObserver' in window)) return;
  nums.forEach((el) => { el.textContent = '0'; });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      const el = entry.target;
      const end = parseInt(el.getAttribute('data-count'), 10) || 0;
      const t0 = performance.now() + 350;
      const dur = 1300;
      const tick = (now) => {
        const t = clamp((now - t0) / dur, 0, 1);
        el.textContent = String(Math.round(end * easeOutExpo(t)));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.4 });
  nums.forEach((el) => io.observe(el));
}

/* ---- 3D tilt + pointer glow on cards (fine pointers only) ---- */
function initTilt() {
  const active = new Set();
  const states = new WeakMap();

  if (mqFine.matches) {
    $$('.card').forEach((el) => {
      const tilts = el.hasAttribute('data-tilt');
      const max = parseFloat(el.getAttribute('data-tilt-max')) || 6;
      const st = { rx: 0, ry: 0, tx: 0, ty: 0 };
      states.set(el, st);
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        if (tilts && !app.reduced) {
          st.tx = (0.5 - y) * 2 * max;
          st.ty = (x - 0.5) * 2 * max;
          if (!active.has(el)) { el.classList.add('is-tilt'); active.add(el); }
        }
      }, { passive: true });
      el.addEventListener('pointerleave', () => {
        st.tx = 0; st.ty = 0;
      }, { passive: true });
    });
  }

  return {
    update(dt) {
      if (!active.size) return;
      const k = 1 - Math.exp(-dt * 9);
      active.forEach((el) => {
        const st = states.get(el);
        st.rx += (st.tx - st.rx) * k;
        st.ry += (st.ty - st.ry) * k;
        el.style.setProperty('--rx', st.rx.toFixed(2) + 'deg');
        el.style.setProperty('--ry', st.ry.toFixed(2) + 'deg');
        if (st.tx === 0 && st.ty === 0 && Math.abs(st.rx) < 0.02 && Math.abs(st.ry) < 0.02) {
          st.rx = 0; st.ry = 0;
          el.classList.remove('is-tilt'); // back to a plain, crisp, untransformed card
          active.delete(el);
        }
      });
    },
  };
}

/* ---- altitude indicator ---- */
function initAltimeter(nav) {
  const fill = $('#alt-fill');
  const barFill = $('#alt-bar-fill');
  const metres = $('#alt-metres');
  const chip = $('#alt-chip');
  const warmth = $('#warmth');
  const backdrop = $('#backdrop');
  const nodes = $$('.alt-nodes a');
  const fmt = (n) => { try { return n.toLocaleString('en-IN'); } catch (e) { return String(n); } };
  let lastP = -1;
  let lastM = -1;
  let lastIdx = -1;

  return {
    update(p, target) {
      const idx = clamp(Math.round(target * STEPS), 0, STEPS);
      let idxChanged = false;
      if (idx !== lastIdx) {
        lastIdx = idx;
        idxChanged = true;
        nodes.forEach((a) => {
          const s = parseInt(a.getAttribute('data-step'), 10);
          if (s === idx) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
          a.classList.toggle('is-passed', s < idx);
        });
        // CTA band has no nav item of its own -> highlight Contact
        nav.setActive(SECTION_IDS[idx] === 'cta' ? 'contact' : SECTION_IDS[idx]);
      }
      if (Math.abs(p - lastP) < 0.0006 && !idxChanged) return;
      lastP = p;
      const s = p.toFixed(4);
      if (fill) fill.style.transform = 'scaleY(' + s + ')';
      if (barFill) barFill.style.transform = 'scaleX(' + s + ')';
      if (warmth) warmth.style.opacity = (p * p * 0.3).toFixed(3);
      if (backdrop && !app.glActive) backdrop.style.setProperty('--p', p.toFixed(3));
      const m = Math.round(lerp(CONFIG.altitudeBase, CONFIG.altitudeSummit, p));
      if (m !== lastM || idxChanged) {
        lastM = m;
        const txt = fmt(m);
        if (metres) metres.textContent = txt;
        if (chip) chip.textContent = STEP_NAMES[idx].toUpperCase() + ' · ' + txt + ' m';
      }
    },
  };
}

/* ---- mentor chat mock ---- */
function initChat() {
  const chat = $('#chat');
  if (!chat || app.reduced || !('IntersectionObserver' in window)) return; // static, fully visible
  const body = $('.chat-body', chat);
  const msgs = $$('.msg', chat);
  const typing = $('.typing', chat);
  const field = $('.chat-field', chat);
  const send = $('.chat-send', chat);
  if (!body || !typing || !field || !send || msgs.length < 3) return;
  const placeholder = field.getAttribute('data-placeholder') || '';
  const studentLine = msgs[1].textContent;
  let timers = [];
  let typer = 0;
  let running = false;

  const later = (ms, fn) => { timers.push(window.setTimeout(fn, ms)); };
  const show = (i) => { msgs[i].classList.add('is-on'); };
  const setTyping = (on) => { typing.hidden = !on; };
  const resetField = () => {
    window.clearInterval(typer);
    field.textContent = placeholder;
    field.classList.add('is-placeholder');
  };
  function reset() {
    timers.forEach((t) => window.clearTimeout(t));
    timers = [];
    resetField();
    setTyping(false);
    send.classList.remove('is-pulse');
    msgs.forEach((m) => m.classList.remove('is-on'));
    chat.classList.remove('is-fading');
  }
  function typeLine() {
    let n = 0;
    field.classList.remove('is-placeholder');
    field.textContent = '';
    typer = window.setInterval(() => {
      n += 1;
      field.textContent = studentLine.slice(0, n);
      if (n >= studentLine.length) window.clearInterval(typer);
    }, 35);
  }
  function play() {
    reset();
    later(400, () => setTyping(true));
    later(1600, () => { setTyping(false); show(0); });
    later(3000, typeLine);
    later(4500, () => send.classList.add('is-pulse'));
    later(4750, () => { send.classList.remove('is-pulse'); resetField(); show(1); });
    later(5400, () => setTyping(true));
    later(6800, () => { setTyping(false); show(2); });
    later(11200, () => chat.classList.add('is-fading'));
    later(11900, () => { if (running) play(); });
  }

  chat.classList.add('is-live');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !running) { running = true; play(); }
      else if (!entry.isIntersecting && running) { running = false; reset(); }
    });
  }, { threshold: 0.35 });
  io.observe(chat);
}

/* ---- enquiry form ---- */
function initForm() {
  const form = $('#enquiry-form');
  if (!form) return;
  const status = $('#f-status');
  const submit = $('#f-submit');
  const hint = $('#f-hint');
  const el = {
    name: $('#f-name'), class: $('#f-class'), exam: $('#f-exam'),
    phone: $('#f-phone'), email: $('#f-email'), message: $('#f-message'), website: $('#f-website'),
  };
  if (!el.name || !el.class || !el.exam || !el.phone || !el.email || !status || !submit) return;

  form.setAttribute('novalidate', ''); // we validate ourselves (native rules remain for no-JS)
  // The HTML hint describes the no-JS mailto fallback; say what really happens with JS.
  if (hint) hint.textContent = CONFIG.FORM_ENDPOINT ? 'We reply within 24 hours.' : 'Opens WhatsApp with your details pre-filled.';
  // The honeypot only gets its bot-bait name here, so it never shows up in a no-JS mailto body.
  if (el.website) el.website.setAttribute('name', 'website');

  const digitsOnly = (raw) => String(raw || '').replace(/\D/g, '');
  // Drop a country code / trunk prefix only when the length shows it is one:
  // 91 + 10 digits or 0 + 10 digits. A plain 10-digit number that happens to
  // start with 91 (a real mobile series) is left alone.
  const normalizePhone = (raw) => {
    let d = digitsOnly(raw);
    if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    return d;
  };

  const rules = {
    name: (v) => (v.trim().length >= 2 ? '' : 'Please enter the student\'s name.'),
    class: (v) => (v ? '' : 'Please select a class.'),
    exam: (v) => (v ? '' : 'Please select a target exam.'),
    phone: (v) => {
      const d = normalizePhone(v);
      if (!d) return 'Please enter a phone number.';
      return /^[6-9]\d{9}$/.test(d) ? '' : 'Enter a valid 10-digit Indian mobile number.';
    },
    email: (v) => {
      const t = v.trim();
      if (!t) return 'Please enter an email address.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? '' : 'Enter a valid email address.';
    },
  };

  function setError(key, msg) {
    const input = el[key];
    const box = $('#e-' + key);
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      if (box) { box.textContent = msg; box.hidden = false; }
    } else {
      input.removeAttribute('aria-invalid');
      if (box) { box.textContent = ''; box.hidden = true; }
    }
  }
  function validateField(key) {
    const msg = rules[key](el[key].value || '');
    setError(key, msg);
    return !msg;
  }

  Object.keys(rules).forEach((key) => {
    el[key].addEventListener('blur', () => { if (el[key].value || el[key].hasAttribute('aria-invalid')) validateField(key); });
    el[key].addEventListener('input', () => { if (el[key].hasAttribute('aria-invalid')) validateField(key); });
    el[key].addEventListener('change', () => { if (el[key].hasAttribute('aria-invalid')) validateField(key); });
  });
  // Keep the phone field to digits (the +91 chip is shown separately). While
  // typing we only remove non-digits — never digits the visitor entered. A
  // pasted / autofilled "+91 …" or "0…" number is reduced to its 10 digits at
  // once, and typed ones when the field is left.
  el.phone.addEventListener('input', (e) => {
    const typing = e && (e.inputType === 'insertText' || e.inputType === 'insertCompositionText' ||
      (typeof e.inputType === 'string' && e.inputType.indexOf('delete') === 0));
    const d = typing ? digitsOnly(el.phone.value) : normalizePhone(el.phone.value);
    if (d !== el.phone.value) el.phone.value = d;
  });
  el.phone.addEventListener('blur', () => {
    const d = normalizePhone(el.phone.value);
    if (d !== el.phone.value) el.phone.value = d;
  });

  function collect() {
    return {
      name: el.name.value.trim(),
      class: el.class.value,
      exam: el.exam.value,
      phone: '+91' + normalizePhone(el.phone.value),
      email: el.email.value.trim(),
      message: el.message ? el.message.value.trim() : '',
    };
  }
  function composeText(d, bold) {
    const b = bold ? '*' : '';
    const lines = [
      b + 'New enquiry — ' + CONFIG.siteName + b,
      '',
      'Student Name: ' + d.name,
      'Class: ' + d.class,
      'Target Exam: ' + d.exam,
      'Phone: ' + d.phone,
      'Email: ' + d.email,
    ];
    if (d.message) lines.push('Message: ' + d.message);
    return lines.join('\n');
  }
  const whatsappUrl = (d) => 'https://wa.me/' + CONFIG.whatsappNumber + '?text=' + encodeURIComponent(composeText(d, true));
  const mailtoUrl = (d) => 'mailto:' + CONFIG.emailAdmissions +
    '?subject=' + encodeURIComponent('Admission enquiry — ' + d.name + ' (' + d.exam + ')') +
    '&body=' + encodeURIComponent(composeText(d, false));

  function showStatus(kind, title, text, links) {
    status.textContent = '';
    const box = document.createElement('div');
    box.className = 'status-box' + (kind ? ' is-' + kind : '');
    const h = document.createElement('p');
    h.textContent = title;
    box.appendChild(h);
    if (text) {
      const p = document.createElement('p');
      p.textContent = text;
      box.appendChild(p);
    }
    if (links && links.length) {
      const row = document.createElement('p');
      row.className = 'status-actions';
      links.forEach((l) => {
        const a = document.createElement('a');
        a.href = l.href;
        a.textContent = l.label;
        if (l.blank) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        row.appendChild(a);
      });
      box.appendChild(row);
    }
    status.appendChild(box);
  }

  let busy = false;
  function setBusy(on) {
    busy = on;
    submit.disabled = on;
    const label = $('span', submit);
    if (label) label.textContent = on ? 'Sending…' : 'Send Enquiry';
  }

  async function postToEndpoint(d) {
    const ctrl = 'AbortController' in window ? new AbortController() : null;
    const timer = window.setTimeout(() => { if (ctrl) ctrl.abort(); }, 10000);
    try {
      const res = await fetch(CONFIG.FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.assign({ source: window.location.hostname || CONFIG.siteName, submittedAt: new Date().toISOString() }, d)),
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return true;
    } finally {
      window.clearTimeout(timer);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;

    const keys = Object.keys(rules);
    const bad = keys.filter((k) => !validateField(k));
    if (bad.length) {
      showStatus('err', 'Please check the highlighted ' + (bad.length === 1 ? 'field' : 'fields') + '.', '', null);
      el[bad[0]].focus();
      if (!app.reduced) {
        form.classList.remove('is-shake');
        void form.offsetWidth; // restart the animation
        form.classList.add('is-shake');
      }
      return;
    }
    if (el.website && el.website.value) return; // honeypot: silently ignore bots

    const data = collect();
    const wa = whatsappUrl(data);
    const mail = mailtoUrl(data);

    if (CONFIG.FORM_ENDPOINT) {
      setBusy(true);
      showStatus('', 'Sending your enquiry…', '', null);
      try {
        await postToEndpoint(data);
        showStatus('ok', 'Enquiry received — we\'ll get back to you within 24 hours.', '', null);
        form.reset();
      } catch (err) {
        showStatus('err', 'We couldn\'t send your enquiry just now.',
          'Nothing was lost — you can send the same details another way:', [
            { href: wa, label: 'Send on WhatsApp', blank: true },
            { href: mail, label: 'Send by email' },
          ]);
      } finally {
        setBusy(false);
      }
      return;
    }

    // Static-host path: hand the message to WhatsApp. We can only *open* the
    // chat — the visitor still has to press Send there, so say exactly that.
    let win = null;
    try { win = window.open(wa, '_blank'); } catch (err) { win = null; }
    if (win) {
      try { win.opener = null; } catch (err) { /* cross-origin: fine */ }
      showStatus('ok', 'WhatsApp opened in a new tab — one step left.',
        'Your enquiry is pre-filled but not sent yet. Press Send in WhatsApp to deliver it.', [
          { href: wa, label: 'Open WhatsApp again', blank: true },
          { href: mail, label: 'or send by email instead' },
        ]);
    } else {
      showStatus('', 'Your enquiry is ready, but your browser blocked the new tab.',
        'Nothing has been sent yet. Choose how you would like to send it:', [
          { href: wa, label: 'Open WhatsApp with my details', blank: true },
          { href: mail, label: 'or send by email instead' },
        ]);
    }
  });

  // "Enquire Now" buttons pre-select the Target Exam, then move focus to the form.
  $$('a[data-exam]').forEach((a) => {
    a.addEventListener('click', () => {
      const want = a.getAttribute('data-exam');
      for (let i = 0; i < el.exam.options.length; i++) {
        if (el.exam.options[i].text === want) { el.exam.selectedIndex = i; break; }
      }
      if (el.exam.hasAttribute('aria-invalid')) validateField('exam');
      window.setTimeout(() => {
        try { el.name.focus({ preventScroll: true }); } catch (err) { /* older browsers */ }
      }, app.reduced ? 0 : 900);
    });
  });
}

/* --------------------------------------------------------------------------
   4. Scroll model — maps the real section positions to climb progress.
      Each section's centre is pinned to one "camp", whatever its height.
   -------------------------------------------------------------------------- */
function createScrollModel() {
  const anchors = SECTION_IDS.map((id) => document.getElementById(id));
  const ok = anchors.every(Boolean);
  let tops = [];

  function measure() {
    if (!ok) return;
    const vh = window.innerHeight || 1;
    const max = Math.max(1, root.scrollHeight - vh);
    const y = window.scrollY || window.pageYOffset || 0;
    let prev = -1;
    tops = anchors.map((node, i) => {
      const r = node.getBoundingClientRect();
      let t = i === 0 ? 0 : r.top + y + r.height / 2 - vh / 2;
      t = clamp(t, 0, max);
      if (t <= prev) t = prev + 1; // force strictly increasing (no divide-by-zero later)
      prev = t;
      return t;
    });
  }

  function target(y) {
    const n = tops.length;
    if (!ok || n < 2) {
      const max = Math.max(1, root.scrollHeight - (window.innerHeight || 1));
      return clamp(y / max, 0, 1);
    }
    if (y <= tops[0]) return 0;
    for (let i = 0; i < n - 1; i++) {
      if (y < tops[i + 1]) return (i + (y - tops[i]) / (tops[i + 1] - tops[i])) / (n - 1);
    }
    return 1;
  }

  let timer = 0;
  const schedule = () => { window.clearTimeout(timer); timer = window.setTimeout(measure, 150); };
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('orientationchange', schedule, { passive: true });
  window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure).catch(() => {});
  if ('ResizeObserver' in window) {
    const main = $('#main');
    if (main) new ResizeObserver(schedule).observe(main);
  }
  measure();
  return { measure, target };
}

/* --------------------------------------------------------------------------
   5. 3D scene — "The Ascent"
   World units ~ metres / 100. Summit at (0, 60, 0); the route climbs the SE
   ridge. Everything is procedural; lighting and fog live in the shaders
   (no scene lights, no shadows, no post-processing, one render pass).

   Precision note: these are THREE.ShaderMaterial programs, so Three.js
   prepends `precision <best supported> float;` to BOTH stages automatically —
   that keeps shared uniforms precision-matched on WebGL1 and WebGL2.
   -------------------------------------------------------------------------- */

const SUMMIT_Y = 60;

// Camera keyframes, one per section (evenly spaced in progress).
// shift = horizontal framing offset (fraction of viewport width, + = scene moves right).
const KEYS = [
  { pos: [20, 6.5, 122],    look: [7, 32, 0],        shift: 0.12 },  // Base Camp  · hero
  { pos: [46, 17, 86],      look: [4, 38, 0],        shift: -0.14 }, // Camp 1     · about
  { pos: [52, 31, 62],      look: [0, 44, -4],       shift: -0.10 }, // Camp 2     · features
  { pos: [10, 42, 64],      look: [0, 54, -20],      shift: 0 },     // Camp 3     · courses
  { pos: [-32, 47, 36],     look: [0, 55, 0],        shift: 0.05 },  // Camp 4     · mentorship
  { pos: [10, 55.5, 25],    look: [0, 60.5, 0],      shift: 0 },     // Final Ridge· CTA
  { pos: [5.2, 63.4, 10.5], look: [-1.2, 62.3, 0],   shift: 0.04 },  // Summit     · contact
];

// Camps along the south-east ridge (x, z); heights come from the terrain.
const ROUTE = [[31, 88], [27, 64], [22, 42], [15, 26], [9, 14], [4, 6], [0, 0]];

const TIERS = {
  high: { name: 'high', dpr: 2.0,  maxPx: 5.2e6, seg: 220, oct: 5, stars: 5200, snow: 1400, pairs: 44, aurora: true,  aa: true },
  med:  { name: 'med',  dpr: 1.5,  maxPx: 3.2e6, seg: 160, oct: 5, stars: 3000, snow: 900,  pairs: 34, aurora: true,  aa: true },
  low:  { name: 'low',  dpr: 1.25, maxPx: 1.6e6, seg: 112, oct: 4, stars: 1200, snow: 450,  pairs: 24, aurora: false, aa: false },
};

function pickTier() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const conn = navigator.connection || {};
  const phone = window.innerWidth < 768 || (mqCoarse.matches && Math.min(window.screen.width, window.screen.height) < 768);
  if (conn.saveData || (phone && (cores <= 4 || mem <= 4))) return TIERS.low;
  if (!phone && !mqCoarse.matches && cores >= 8) return TIERS.high;
  return TIERS.med;
}

function probeWebGL(strict) {
  try {
    const c = document.createElement('canvas');
    const opts = { failIfMajorPerformanceCaveat: strict };
    const gl = c.getContext('webgl2', opts) || c.getContext('webgl', opts) || c.getContext('experimental-webgl', opts);
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch (e) {
    return false;
  }
}

/* ---- seeded gradient noise (CPU) ---- */
function makePerlin(seed) {
  const rnd = mulberry32(seed);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = p[i]; p[i] = p[j]; p[j] = t;
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const GX = new Float32Array(16);
  const GY = new Float32Array(16);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.19;
    GX[i] = Math.cos(a); GY[i] = Math.sin(a);
  }
  // period > 0 makes the lattice wrap (tileable); off decorrelates channels.
  return function noise2(x, y, period, off) {
    let x0 = Math.floor(x);
    let y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    let x1 = x0 + 1;
    let y1 = y0 + 1;
    if (period) {
      x0 = ((x0 % period) + period) % period; x1 = ((x1 % period) + period) % period;
      y0 = ((y0 % period) + period) % period; y1 = ((y1 % period) + period) % period;
    }
    const o = off | 0;
    x0 = (x0 + o) & 255; x1 = (x1 + o) & 255;
    y0 = (y0 + o * 3) & 255; y1 = (y1 + o * 3) & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const g00 = perm[perm[x0] + y0] & 15;
    const g10 = perm[perm[x1] + y0] & 15;
    const g01 = perm[perm[x0] + y1] & 15;
    const g11 = perm[perm[x1] + y1] & 15;
    const a = GX[g00] * fx + GY[g00] * fy;
    const b = GX[g10] * (fx - 1) + GY[g10] * fy;
    const c = GX[g01] * fx + GY[g01] * (fy - 1);
    const d = GX[g11] * (fx - 1) + GY[g11] * (fy - 1);
    const ab = a + (b - a) * u;
    const cd = c + (d - c) * u;
    return (ab + (cd - ab) * v) * 1.41;
  };
}

/* ---- the mountain as a height function: horn peak + four aretes + satellites ---- */
function createTerrainField(octaves) {
  const n2 = makePerlin(1953);

  // [x, z, height, radius, sharpness]
  const PEAKS = [
    [0, 0, 60, 30, 1.3],
    [-52, -14, 38, 21, 1.4],
    [46, -30, 33, 20, 1.4],
    [-12, -74, 30, 24, 1.5],
    [-66, 48, 15, 22, 1.6],
    [74, 36, 13, 22, 1.6],
    [70, -78, 22, 22, 1.5],
    [-88, -60, 24, 24, 1.5],
  ];
  // polylines of [x, z, crestHeight]
  const RIDGES = [
    { w: 8, pts: [[0, 0, 53], [10, 16, 44], [20, 36, 32], [26, 58, 19], [30, 82, 7]] }, // SE — the route
    { w: 7, pts: [[0, 0, 52], [-24, -4, 40], [-52, -14, 36]] },                          // W
    { w: 7, pts: [[0, 0, 52], [22, -14, 38], [46, -30, 31]] },                           // NE
    { w: 7, pts: [[0, 0, 50], [-16, 20, 34], [-34, 44, 16]] },                           // SW spur
  ];

  const smax = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.max(a, b) + h * h * k * 0.25;
  };

  function shape(x, z) {
    let h = 0;
    for (let i = 0; i < PEAKS.length; i++) {
      const pk = PEAKS[i];
      const dx = x - pk[0];
      const dz = z - pk[1];
      const d = Math.sqrt(dx * dx + dz * dz);
      h = smax(h, pk[2] * Math.exp(-Math.pow(d / pk[3], pk[4])), 5);
    }
    for (let r = 0; r < RIDGES.length; r++) {
      const pts = RIDGES[r].pts;
      let best = 1e9;
      let crest = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1];
        const bx = pts[i + 1][0], bz = pts[i + 1][1];
        const ex = bx - ax, ez = bz - az;
        const len2 = ex * ex + ez * ez || 1;
        const t = clamp(((x - ax) * ex + (z - az) * ez) / len2, 0, 1);
        const qx = ax + ex * t - x;
        const qz = az + ez * t - z;
        const d2 = qx * qx + qz * qz;
        if (d2 < best) { best = d2; crest = lerp(pts[i][2], pts[i + 1][2], t); }
      }
      h = smax(h, crest * Math.exp(-Math.pow(Math.sqrt(best) / RIDGES[r].w, 1.25)), 5);
    }
    return h;
  }

  function ridged(x, z) {
    let sum = 0, amp = 0.5, f = 1, w = 1, norm = 0;
    for (let o = 0; o < octaves; o++) {
      let n = 1 - Math.abs(n2(x * f + o * 17.3, z * f - o * 9.1));
      n *= n;
      sum += n * amp * w;
      norm += amp;
      w = clamp(n * 1.6, 0, 1);
      f *= 2.05;
      amp *= 0.5;
    }
    return sum / norm;
  }

  function raw(x, z) {
    const r2 = x * x + z * z;
    const r = Math.sqrt(r2);
    const m = 1 - Math.exp(-r2 / 220); // keeps the very summit untouched
    const wx = x + 5 * m * n2(x * 0.017 + 11.3, z * 0.017 + 4.7);
    const wz = z + 5 * m * n2(x * 0.017 - 3.1, z * 0.017 + 19.2);
    let h = shape(wx, wz);
    h *= 1 + (0.6 + 0.58 * ridged(x * 0.028, z * 0.028) - 1) * m;
    h += (1.5 * n2(x * 0.085 + 3.3, z * 0.085) + 0.6 * n2(x * 0.21, z * 0.21 + 5.5)) * m * clamp(h / 12, 0, 1);
    h += 3.4 + 3.0 * n2(x * 0.011 + 40.2, z * 0.011 - 17.7) + 1.1 * n2(x * 0.047, z * 0.047 + 9.4);
    h *= 1 - 0.85 * smoothstep(104, 146, r);
    return h;
  }

  const offset = raw(0, 0) - SUMMIT_Y; // pin the apex at exactly SUMMIT_Y
  const heightAt = (x, z) => raw(x, z) - offset;
  return { heightAt, noise2: n2 };
}

/* ---- GLSL ---- */

// Shared by sky, terrain fog, far ranges and the cloud sea, so everything melts
// into exactly the same colour at the horizon.
const GLSL_SKY = `
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uGlowCol;
uniform vec3 uSunDir;
uniform float uSunGlow;

vec3 skyBase(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.30, h));
  c = mix(c, uZenith, smoothstep(0.16, 0.85, h));
  float sd = max(dot(d, uSunDir), 0.0);
  vec2 dh = normalize(d.xz + vec2(0.00001, 0.0));
  float az = max(dot(dh, normalize(uSunDir.xz)), 0.0);
  float low = exp(-h * 6.0);
  c += uGlowCol * uSunGlow * (0.30 * low * az * az * az + 0.16 * pow(sd, 8.0) + 0.50 * pow(sd, 64.0));
  return c;
}
`;

const SKY_VS = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FS = GLSL_SKY + `
uniform float uTime;
uniform float uAurora;
uniform sampler2D uNoise;
varying vec3 vDir;

void main() {
  vec3 d = normalize(vDir);
  vec3 c = skyBase(d);

  float sd = dot(d, uSunDir);
  c += vec3(1.0, 0.90, 0.72) * smoothstep(0.99972, 0.99992, sd) * uSunGlow * smoothstep(-0.03, 0.02, d.y);

  #ifdef USE_AURORA
  if (uAurora > 0.001) {
    float ax = atan(d.x, -d.z);
    float w = texture2D(uNoise, vec2(ax * 0.22 + uTime * 0.006, uTime * 0.004)).r;
    float cy = 0.34 + 0.10 * sin(ax * 1.7 + uTime * 0.05) + (w - 0.5) * 0.30;
    float q = (d.y - cy) / 0.13;
    float band = exp(-q * q);
    float rays = texture2D(uNoise, vec2(ax * 1.9 - uTime * 0.012, d.y * 0.35 + 0.2)).g;
    rays = smoothstep(0.30, 0.85, rays);
    vec3 ac = mix(vec3(0.49, 0.23, 0.93), vec3(0.13, 0.83, 0.93), smoothstep(-0.10, 0.14, d.y - cy));
    c += ac * band * (0.30 + 0.70 * rays) * uAurora * smoothstep(0.05, 0.20, d.y);
  }
  #endif

  // tiny dither: hides banding in the dark gradients
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}
`;

const TERRAIN_VS = `
attribute float aAo;
varying vec3 vWorldPos;
varying vec3 vNormal;
varying float vAo;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normal;
  vAo = aAo;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const TERRAIN_FS = GLSL_SKY + `
uniform sampler2D uNoise;
uniform vec3 uMoonDir;
uniform vec3 uMoonCol;
uniform vec3 uSunCol;
uniform vec3 uAmbSky;
uniform vec3 uAmbGround;
uniform vec3 uRimCol;
uniform vec3 uSnowCol;
uniform vec3 uRockLo;
uniform vec3 uRockHi;
uniform float uFogDensity;
uniform float uAlpLine;
varying vec3 vWorldPos;
varying vec3 vNormal;
varying float vAo;

void main() {
  vec3 n = normalize(vNormal);
  #ifdef USE_FACETS
  vec3 fn = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
  if (dot(fn, n) < 0.0) fn = -fn;
  n = normalize(mix(n, fn, 0.65));
  #endif

  float na = texture2D(uNoise, vWorldPos.xz * 0.021).r;
  float nb = texture2D(uNoise, vWorldPos.xz * 0.083).g;

  // snow: above a wandering snow line, and only where the slope can hold it
  float hh = vWorldPos.y + (na - 0.5) * 12.0 + (nb - 0.5) * 4.0;
  float hold = smoothstep(0.34, 0.62, n.y + (nb - 0.5) * 0.25);
  float snow = smoothstep(13.0, 26.0, hh) * hold;
  snow = max(snow, smoothstep(50.0, 57.0, vWorldPos.y) * 0.6);
  // wind-blown patches on the flats below the snow line
  snow = max(snow, smoothstep(0.56, 0.78, na) * smoothstep(0.78, 0.93, n.y) * 0.42);

  float strata = 0.5 + 0.5 * sin(vWorldPos.y * 1.9 + na * 9.0);
  vec3 rock = mix(uRockLo, uRockHi, smoothstep(0.25, 0.85, n.y)) * (0.82 + 0.30 * nb) * (0.90 + 0.20 * strata);
  vec3 albedo = mix(rock, uSnowCol, snow);

  // moonlight + sun (alpenglow creeps down from the summit as dawn arrives)
  float ndm = max(dot(n, uMoonDir), 0.0);
  float nds = max((dot(n, uSunDir) + 0.30) / 1.30, 0.0);
  float alp = smoothstep(uAlpLine - 10.0, uAlpLine + 8.0, vWorldPos.y);
  vec3 amb = mix(uAmbGround, uAmbSky, n.y * 0.5 + 0.5);
  vec3 col = albedo * (amb + uMoonCol * ndm + uSunCol * nds * alp) * vAo;

  vec3 toCam = cameraPosition - vWorldPos;
  float dist = length(toCam);
  vec3 v = toCam / max(dist, 0.0001);
  float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  col += uRimCol * fr * (0.10 + 0.50 * snow);

  // aerial perspective: thick in the valleys, clear at the summit
  float fog = 1.0 - exp(-dist * uFogDensity * exp(-max(vWorldPos.y, 0.0) * 0.055));
  fog = max(fog, smoothstep(118.0, 147.0, length(vWorldPos.xz)));
  vec3 fd = normalize(vec3(-v.x, max(-v.y, 0.0) + 0.001, -v.z));
  col = mix(col, skyBase(fd), clamp(fog, 0.0, 1.0));

  gl_FragColor = vec4(col, 1.0);
}
`;

const RANGE_VS = `
varying vec3 vWorldPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const RANGE_FS = GLSL_SKY + `
uniform vec3 uMoonCol;
uniform vec3 uSunCol;
uniform vec3 uAmbSky;
uniform vec3 uSnowCol;
uniform vec3 uRockHi;
uniform float uAlpLine;
uniform float uHaze;
uniform float uSnowY;
varying vec3 vWorldPos;

void main() {
  vec3 vd = normalize(vWorldPos - cameraPosition);
  vec3 sky = skyBase(normalize(vec3(vd.x, max(vd.y, 0.0) + 0.001, vd.z)));
  float snow = smoothstep(uSnowY - 5.0, uSnowY + 7.0, vWorldPos.y);
  float alp = smoothstep(uAlpLine - 10.0, uAlpLine + 8.0, vWorldPos.y);
  vec3 rock = uRockHi * (uAmbSky * 1.2 + uMoonCol * 0.2);
  vec3 ice = uSnowCol * (uAmbSky + uMoonCol * 0.45 + uSunCol * 0.55 * alp);
  vec3 col = mix(rock, ice, snow);
  float hz = clamp(uHaze + (1.0 - uHaze) * exp(-max(vWorldPos.y, 0.0) * 0.05), 0.0, 1.0);
  gl_FragColor = vec4(mix(col, sky, hz), 1.0);
}
`;

const CLOUD_FS = GLSL_SKY + `
uniform sampler2D uNoise;
uniform float uTime;
uniform float uCloud;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
varying vec3 vWorldPos;

void main() {
  vec2 uv = vWorldPos.xz * 0.0042;
  float n = texture2D(uNoise, uv + vec2(uTime * 0.0035, 0.0)).r * 0.62
          + texture2D(uNoise, uv * 2.7 - vec2(0.0, uTime * 0.005)).g * 0.38;
  float a = smoothstep(0.30, 0.62, n);
  vec3 toFrag = vWorldPos - cameraPosition;
  float dist = length(toFrag);
  vec3 vd = toFrag / max(dist, 0.0001);
  vec3 sky = skyBase(normalize(vec3(vd.x, 0.001, vd.z)));
  vec3 c = mix(uCloudShade, uCloudLit, smoothstep(0.25, 0.80, n));
  c = mix(c, sky, 1.0 - exp(-dist * 0.0055));
  a = mix(a, 1.0, smoothstep(130.0, 340.0, dist));
  gl_FragColor = vec4(c, a * uCloud);
}
`;

const STAR_VS = `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
uniform float uTime;
uniform float uPR;
uniform float uStar;
varying vec3 vCol;
varying float vA;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  float tw = 0.72 + 0.28 * sin(uTime * (0.6 + aPhase * 1.8) + aPhase * 40.0);
  float fade = smoothstep(0.0, 0.2, normalize(position).y);
  vA = tw * uStar * fade;
  vCol = aColor;
  gl_PointSize = clamp(aSize * uPR, 1.0, 16.0);
}
`;

const STAR_FS = `
varying vec3 vCol;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.08, 0.5, d);
  gl_FragColor = vec4(vCol, a * vA);
}
`;

const SNOW_VS = `
attribute vec3 aSeed;
uniform float uTime;
uniform float uPR;
uniform float uScale;
uniform float uDensity;
uniform vec3 uCamPos;
varying float vA;
void main() {
  vec3 p = position;
  p.y -= uTime * (1.0 + aSeed.x * 1.4);
  p.x += sin(uTime * 0.5 + aSeed.y * 6.283) * 1.2 + uTime * 0.6;
  p.z += cos(uTime * 0.4 + aSeed.y * 4.0) * 0.8;
  vec3 rel = mod(p - uCamPos + 30.0, 60.0) - 30.0;
  vec4 mv = viewMatrix * vec4(uCamPos + rel, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 0.5);
  gl_PointSize = clamp((0.10 + aSeed.z * 0.14) * uScale / dist, 1.0, 14.0 * uPR);
  float fade = 1.0 - smoothstep(18.0, 30.0, length(rel));
  vA = fade * step(aSeed.y, uDensity) * 0.6;
}
`;

const SNOW_FS = `
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = (1.0 - smoothstep(0.15, 0.5, d)) * vA;
  gl_FragColor = vec4(0.93, 0.95, 1.0, a);
}
`;

// Soft additive sprites: lanterns, route lights, electrons, DNA nodes.
// aS < 0 -> always lit; otherwise the point ignites once climb progress passes aS.
const GLOW_VS = `
attribute float aSize;
attribute float aS;
attribute vec3 aColor;
uniform float uScale;
uniform float uPR;
uniform float uP;
uniform float uTime;
uniform float uOpacity;
varying vec3 vCol;
varying float vA;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float on = smoothstep(aS - 0.03, aS + 0.01, uP);
  float flick = 0.88 + 0.12 * sin(uTime * 5.0 + aS * 60.0 + position.x);
  float sz = max(aSize * uScale / max(-mv.z, 1.0), 2.0 * uPR);
  gl_PointSize = min(sz * (0.45 + 0.55 * on), 64.0);
  vA = (0.14 + 0.86 * on) * flick * uOpacity;
  vCol = aColor;
}
`;

const GLOW_FS = `
varying vec3 vCol;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = 1.0 - smoothstep(0.0, 0.28, d);
  float halo = pow(max(1.0 - d, 0.0), 2.2);
  gl_FragColor = vec4(vCol, (core * 0.9 + halo * 0.55) * vA);
}
`;

const FLAG_VS = `
uniform float uTime;
uniform float uUnfurl;
varying vec2 vUv;
varying float vShade;
void main() {
  vUv = uv;
  vec3 p = position;
  float k = uv.x;
  float ph = p.x * 3.0 - uTime * 5.0 + p.y * 1.3;
  p.z += (sin(ph) * 0.17 + sin(p.x * 5.5 - uTime * 7.3) * 0.05) * k;
  p.y += sin(p.x * 2.0 - uTime * 3.0) * 0.05 * k;
  p.x *= uUnfurl;
  vShade = cos(ph) * k;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const FLAG_FS = `
uniform vec3 uFlagCol;
uniform vec3 uFlagTint;
varying vec2 vUv;
varying float vShade;
void main() {
  // white mountain-triangle mark (SDF), aspect-corrected for the 2.6 x 1.6 cloth
  vec2 q = (vUv - vec2(0.5, 0.47)) * vec2(1.625, 1.0);
  float edge = 0.878 * abs(q.x) + 0.479 * (q.y - 0.30);
  float tri = max(edge, -(q.y + 0.25));
  float mark = 1.0 - smoothstep(-0.012, 0.012, tri);
  float inner = 1.0 - smoothstep(-0.012, 0.012, tri + 0.075);
  vec3 col = mix(uFlagCol, vec3(1.0), mark - inner * 0.82);
  col *= 0.80 + 0.26 * vShade;
  col = mix(col, col * uFlagTint, 0.55);
  gl_FragColor = vec4(col, 1.0);
}
`;

async function initScene() {
  const canvas = document.getElementById('scene');
  if (!CONFIG.enable3D || !canvas) throw new Error('3D disabled');
  const force = /[?&]gl=force\b/.test(window.location.search); // allow software GL for testing
  if (!probeWebGL(!force)) throw new Error('WebGL unavailable');

  // Lazy import: a blocked CDN, an old browser without import maps, or an
  // offline visit lands in the caller's catch and the CSS sky stays.
  const THREE = await import('three');

  // We author colours directly in display (sRGB) space and do our own shading,
  // so switch Three's automatic colour conversion off for a predictable palette.
  THREE.ColorManagement.enabled = false;

  const tier = pickTier();
  root.classList.add('tier-' + tier.name);

  let W = canvas.clientWidth || window.innerWidth || 1;
  let H = canvas.clientHeight || window.innerHeight || 1;
  const pickPR = () => Math.max(0.75, Math.min(tier.dpr, window.devicePixelRatio || 1, Math.sqrt(tier.maxPx / Math.max(1, W * H))));
  let pr = pickPR();
  let prCap = Infinity; // lowered only by the quality governor; pickPR() stays free to follow the window

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: tier.aa && pr <= 1.5,
    alpha: false,
    stencil: false,
    depth: true,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: !force,
  });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x05040d, 1);
  renderer.setPixelRatio(pr);
  renderer.setSize(W, H, false);

  let shaderFailed = false;
  renderer.debug.onShaderError = function () { shaderFailed = true; };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.5, 2400);

  const field = createTerrainField(tier.oct);
  const heightAt = field.heightAt;
  const noise2 = field.noise2;
  const rnd = mulberry32(77031);

  /* ---------- tileable noise texture (replaces fragile in-shader hash noise) ---------- */
  function buildNoiseTexture() {
    const S = 128;
    const data = new Uint8Array(S * S * 4);
    const tmp = [new Float32Array(S * S), new Float32Array(S * S)];
    for (let ch = 0; ch < 2; ch++) {
      let mn = 1e9, mx = -1e9;
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          let s = 0, amp = 0.5, per = 4;
          for (let o = 0; o < 4; o++) {
            s += amp * noise2((x / S) * per, (y / S) * per, per, 31 + ch * 57 + o * 13);
            amp *= 0.5; per *= 2;
          }
          tmp[ch][y * S + x] = s;
          if (s < mn) mn = s;
          if (s > mx) mx = s;
        }
      }
      const range = mx - mn || 1;
      for (let i = 0; i < S * S; i++) data[i * 4 + ch] = Math.round(((tmp[ch][i] - mn) / range) * 255);
    }
    for (let i = 0; i < S * S; i++) { data[i * 4 + 2] = 128; data[i * 4 + 3] = 255; }
    const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }
  const noiseTex = buildNoiseTexture();

  /* ---------- shared uniforms (same {value} objects reused across materials) ---------- */
  const col = (hex) => new THREE.Color(hex);
  const U = {
    uTime: { value: 0 },
    uPR: { value: pr },
    uScale: { value: 600 },
    uP: { value: 0 },
    uNoise: { value: noiseTex },
    uZenith: { value: col(0x05040d) },
    uMid: { value: col(0x0d0a24) },
    uHorizon: { value: col(0x1a1440) },
    uGlowCol: { value: new THREE.Color(1.0, 0.60, 0.34) },
    uSunDir: { value: new THREE.Vector3(-0.6, -0.2, -0.8).normalize() },
    uSunGlow: { value: 0 },
    uMoonDir: { value: new THREE.Vector3(0.45, 0.62, 0.64).normalize() },
    uMoonCol: { value: new THREE.Color(0.34, 0.38, 0.56) },
    uSunCol: { value: new THREE.Color(0, 0, 0) },
    uAmbSky: { value: new THREE.Color(0.10, 0.10, 0.20) },
    uAmbGround: { value: new THREE.Color(0.03, 0.025, 0.05) },
    uRimCol: { value: col(0x8b5cf6) },
    uSnowCol: { value: col(0xcfd6ff) },
    uRockLo: { value: col(0x1b1830) },
    uRockHi: { value: col(0x353058) },
    uFogDensity: { value: 0.010 },
    uAlpLine: { value: 90 },
    uStar: { value: 1 },
    uAurora: { value: 0 },
    uCloud: { value: 0 },
    uCloudLit: { value: col(0x4a3f86) },
    uCloudShade: { value: col(0x1b1640) },
    uCamPos: { value: new THREE.Vector3() },
    uDensity: { value: 0.2 },
  };
  const skyUniforms = () => ({
    uZenith: U.uZenith, uMid: U.uMid, uHorizon: U.uHorizon,
    uGlowCol: U.uGlowCol, uSunDir: U.uSunDir, uSunGlow: U.uSunGlow,
  });

  /* ---------- sky dome ---------- */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1200, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: Object.assign(skyUniforms(), { uTime: U.uTime, uAurora: U.uAurora, uNoise: U.uNoise }),
      vertexShader: SKY_VS,
      fragmentShader: SKY_FS,
      defines: tier.aurora ? { USE_AURORA: 1 } : {},
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
    })
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  /* ---------- stars ---------- */
  const starGroup = new THREE.Group();
  (function buildStars() {
    const n = tier.stars;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const phase = new Float32Array(n);
    const color = new Float32Array(n * 3);
    const tiltX = 0.95, tiltY = 0.5;
    const cx = Math.cos(tiltX), sx = Math.sin(tiltX), cy = Math.cos(tiltY), sy = Math.sin(tiltY);
    for (let i = 0; i < n; i++) {
      let x, y, z;
      if (rnd() < 0.32) {
        // a soft galactic band
        const a = rnd() * Math.PI * 2;
        const g = (rnd() + rnd() + rnd() - 1.5) * 0.22;
        const bx = Math.cos(a), by = g, bz = Math.sin(a);
        const y1 = by * cx - bz * sx, z1 = by * sx + bz * cx;
        x = bx * cy + z1 * sy; y = y1; z = -bx * sy + z1 * cy;
        if (y < -0.05) { y = -y; x = -x; }
      } else {
        y = rnd() * 1.05 - 0.05;
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        x = Math.cos(a) * r; z = Math.sin(a) * r;
      }
      const len = Math.sqrt(x * x + y * y + z * z) || 1;
      pos[i * 3] = (x / len) * 700; pos[i * 3 + 1] = (y / len) * 700; pos[i * 3 + 2] = (z / len) * 700;
      const s = rnd();
      size[i] = 1.2 + s * s * s * 2.6;
      phase[i] = rnd();
      const b = 0.7 + rnd() * 0.5;
      const t = rnd();
      let r = 0.86, g2 = 0.89, bl = 1.0;
      if (t < 0.07) { r = 0.77; g2 = 0.71; bl = 0.99; } else if (t < 0.12) { r = 1.0; g2 = 0.86; bl = 0.72; }
      color[i * 3] = r * b; color[i * 3 + 1] = g2 * b; color[i * 3 + 2] = bl * b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uPR: U.uPR, uStar: U.uStar },
      vertexShader: STAR_VS,
      fragmentShader: STAR_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = -9;
    starGroup.add(pts);
    starGroup.userData.points = pts;
  })();
  scene.add(starGroup);

  /* ---------- far ranges: three hazy rings of jagged skyline ---------- */
  (function buildRanges() {
    const defs = [
      { R: 205, lo: 14, hi: 58, haze: 0.46, snowY: 34, seed: 3.7, segs: 220 },
      { R: 300, lo: 24, hi: 92, haze: 0.64, snowY: 46, seed: 21.4, segs: 240 },
      { R: 410, lo: 34, hi: 132, haze: 0.80, snowY: 60, seed: 47.9, segs: 260 },
    ];
    defs.forEach((d) => {
      const n = d.segs;
      const pos = new Float32Array((n + 1) * 2 * 3);
      const idx = new Uint16Array(n * 6);
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const cx = Math.cos(a), sz = Math.sin(a);
        const broad = 0.5 + 0.5 * noise2(cx * 2.6 + d.seed, sz * 2.6 - d.seed);
        let jag = 1 - Math.abs(noise2(cx * 8.5 - d.seed, sz * 8.5 + d.seed * 0.5));
        jag *= jag;
        const fine = noise2(cx * 26 + d.seed * 2, sz * 26);
        const h = d.lo + (d.hi - d.lo) * clamp(0.5 * broad + 0.45 * jag + 0.1 * fine, 0, 1);
        pos[i * 6] = cx * d.R; pos[i * 6 + 1] = h; pos[i * 6 + 2] = sz * d.R;
        pos[i * 6 + 3] = cx * d.R; pos[i * 6 + 4] = -60; pos[i * 6 + 5] = sz * d.R;
        if (i < n) {
          const k = i * 6, v = i * 2;
          idx[k] = v; idx[k + 1] = v + 1; idx[k + 2] = v + 2;
          idx[k + 3] = v + 2; idx[k + 4] = v + 1; idx[k + 5] = v + 3;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const mat = new THREE.ShaderMaterial({
        uniforms: Object.assign(skyUniforms(), {
          uMoonCol: U.uMoonCol, uSunCol: U.uSunCol, uAmbSky: U.uAmbSky, uSnowCol: U.uSnowCol,
          uRockHi: U.uRockHi, uAlpLine: U.uAlpLine,
          uHaze: { value: d.haze }, uSnowY: { value: d.snowY },
        }),
        vertexShader: RANGE_VS,
        fragmentShader: RANGE_FS,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      mesh.renderOrder = -5;
      scene.add(mesh);
    });
  })();

  /* ---------- the mountain ---------- */
  const facetsOK = renderer.capabilities.isWebGL2 || renderer.extensions.has('OES_standard_derivatives');
  (function buildTerrain() {
    const N = tier.seg;
    const SIZE = 300;
    const half = SIZE / 2;
    const step = SIZE / N;
    const row = N + 1;
    const pos = new Float32Array(row * row * 3);
    const ao = new Float32Array(row * row);
    for (let j = 0; j < row; j++) {
      const z = -half + j * step;
      for (let i = 0; i < row; i++) {
        const x = -half + i * step;
        const k = (j * row + i) * 3;
        pos[k] = x; pos[k + 1] = heightAt(x, z); pos[k + 2] = z;
      }
    }
    // baked concavity -> cheap ambient occlusion in the gullies
    const span = Math.max(1, Math.round(3.2 / step));
    const hAt = (i, j) => pos[(clamp(j, 0, N) * row + clamp(i, 0, N)) * 3 + 1];
    for (let j = 0; j < row; j++) {
      for (let i = 0; i < row; i++) {
        const h = hAt(i, j);
        const avg = (hAt(i - span, j) + hAt(i + span, j) + hAt(i, j - span) + hAt(i, j + span)) * 0.25;
        ao[j * row + i] = clamp(1 - (avg - h) * 0.11, 0.42, 1.12);
      }
    }
    const idx = new Uint16Array(N * N * 6); // (N+1)^2 <= 48,841 vertices: fits 16-bit
    let q = 0;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
        idx[q++] = a; idx[q++] = c; idx[q++] = b;
        idx[q++] = b; idx[q++] = c; idx[q++] = d;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aAo', new THREE.BufferAttribute(ao, 1));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mat = new THREE.ShaderMaterial({
      uniforms: Object.assign(skyUniforms(), {
        uNoise: U.uNoise, uMoonDir: U.uMoonDir, uMoonCol: U.uMoonCol, uSunCol: U.uSunCol,
        uAmbSky: U.uAmbSky, uAmbGround: U.uAmbGround, uRimCol: U.uRimCol, uSnowCol: U.uSnowCol,
        uRockLo: U.uRockLo, uRockHi: U.uRockHi, uFogDensity: U.uFogDensity, uAlpLine: U.uAlpLine,
      }),
      vertexShader: TERRAIN_VS,
      fragmentShader: TERRAIN_FS,
      defines: facetsOK ? { USE_FACETS: 1 } : {},
      extensions: { derivatives: true },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  })();

  /* ---------- sea of cloud (appears once you climb above it) ---------- */
  const cloud = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: Object.assign(skyUniforms(), {
        uNoise: U.uNoise, uTime: U.uTime, uCloud: U.uCloud, uCloudLit: U.uCloudLit, uCloudShade: U.uCloudShade,
      }),
      vertexShader: RANGE_VS,
      fragmentShader: CLOUD_FS,
      transparent: true,
      depthWrite: false,
    })
  );
  cloud.rotation.x = -Math.PI / 2;
  cloud.position.y = 30;
  cloud.updateMatrix();
  cloud.matrixAutoUpdate = false;
  cloud.frustumCulled = false;
  cloud.renderOrder = 1;
  cloud.visible = false;
  scene.add(cloud);

  /* ---------- glow sprites helper ---------- */
  const fadeMats = []; // [material-or-uniform, baseOpacity]
  function glowMaterial(opacity, fades) {
    const uOpacity = { value: opacity };
    const mat = new THREE.ShaderMaterial({
      uniforms: { uScale: U.uScale, uPR: U.uPR, uP: U.uP, uTime: U.uTime, uOpacity },
      vertexShader: GLOW_VS,
      fragmentShader: GLOW_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    if (fades) fadeMats.push({ uniform: uOpacity, base: opacity });
    return mat;
  }
  function glowPoints(list, opacity, fades) {
    // list: [{x, y, z, size, s, color:[r,g,b]}]
    const n = list.length;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const s = new Float32Array(n);
    const color = new Float32Array(n * 3);
    list.forEach((g, i) => {
      pos[i * 3] = g.x; pos[i * 3 + 1] = g.y; pos[i * 3 + 2] = g.z;
      size[i] = g.size; s[i] = g.s;
      color[i * 3] = g.color[0]; color[i * 3 + 1] = g.color[1]; color[i * 3 + 2] = g.color[2];
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
    const pts = new THREE.Points(geo, glowMaterial(opacity, fades));
    pts.frustumCulled = false;
    pts.renderOrder = 4;
    return pts;
  }
  function basicFade(params, fades) {
    const mat = new THREE.MeshBasicMaterial(Object.assign({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    }, params));
    if (fades) fadeMats.push({ material: mat, base: mat.opacity });
    return mat;
  }

  /* ---------- the route: camp lanterns + a string of lights up the ridge ---------- */
  (function buildRoute() {
    const AMBER = [0.98, 0.75, 0.14];
    const VIOLET = [0.66, 0.55, 0.98];
    const list = [];
    const camp = (i) => ({ x: ROUTE[i][0], z: ROUTE[i][1], y: heightAt(ROUTE[i][0], ROUTE[i][1]) });
    // route lights between camps
    for (let i = 0; i < ROUTE.length - 1; i++) {
      const steps = 11;
      for (let k = 1; k < steps; k++) {
        const f = k / steps;
        const x = lerp(ROUTE[i][0], ROUTE[i + 1][0], f);
        const z = lerp(ROUTE[i][1], ROUTE[i + 1][1], f);
        list.push({ x, y: heightAt(x, z) + 0.35, z, size: 0.5, s: (i + f) / STEPS, color: VIOLET });
      }
    }
    // camp lanterns (camp 4 = two lanterns side by side: mentor + student)
    const tents = [];
    for (let i = 0; i < ROUTE.length - 1; i++) {
      const c = camp(i);
      list.push({ x: c.x, y: c.y + 0.9, z: c.z, size: 2.3, s: i === 0 ? -1 : i / STEPS, color: AMBER });
      tents.push([c.x + 0.9, c.z + 0.4]);
      if (i === 4) {
        const x2 = c.x - 1.5, z2 = c.z + 0.6;
        list.push({ x: x2, y: heightAt(x2, z2) + 0.9, z: z2, size: 2.3, s: i / STEPS + 0.012, color: [1.0, 0.86, 0.5] });
        tents.push([x2 - 0.9, z2 + 0.3]);
      }
    }
    // the goal: a warm beacon on the summit, visible from the valley
    list.push({ x: 0, y: SUMMIT_Y + 0.5, z: 0, size: 2.6, s: -1, color: [1.0, 0.7, 0.36] });
    scene.add(glowPoints(list, 1, false));

    const tentGeo = new THREE.ConeGeometry(0.62, 0.8, 4);
    const tentMesh = new THREE.InstancedMesh(tentGeo, new THREE.MeshBasicMaterial({ color: 0x5b48c2 }), tents.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
    const one = new THREE.Vector3(1, 1, 1);
    const v = new THREE.Vector3();
    tents.forEach((t, i) => {
      v.set(t[0], heightAt(t[0], t[1]) + 0.3, t[1]);
      m4.compose(v, q, one);
      tentMesh.setMatrixAt(i, m4);
    });
    tentMesh.instanceMatrix.needsUpdate = true;
    tentMesh.frustumCulled = false;
    scene.add(tentMesh);
  })();

  /* ---------- JEE: an atom with a constellation of geometry ---------- */
  const atom = new THREE.Group();
  atom.position.set(-34, 66, -42);
  const ATOM_R = 9;
  const TRAIL = tier.name === 'low' ? 5 : 10;
  const orbitQuats = [];
  const orbitSpeeds = [1.0, 1.3, 0.8];
  const electronPos = new Float32Array(3 * TRAIL * 3);
  let electronAttr = null;
  const constel = new THREE.Group();
  let constelGeo = null;
  let constelSegs = 0;
  (function buildAtom() {
    const orbits = new THREE.Group();
    const torus = new THREE.TorusGeometry(ATOM_R, 0.055, 6, 96);
    const orbitMat = basicFade({ color: 0x8b5cf6, opacity: 0.75 }, true);
    const eulers = [[1.25, 0, 0], [1.25, 1.05, 0.4], [1.25, -1.05, -0.4]];
    eulers.forEach((e) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2], 'YXZ'));
      orbitQuats.push(q);
      const ring = new THREE.Mesh(torus, orbitMat);
      ring.quaternion.copy(q);
      orbits.add(ring);
    });
    const nucleus = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.35, 0),
      basicFade({ color: 0xc4b5fd, opacity: 0.9, wireframe: true }, true)
    );
    orbits.add(nucleus);
    atom.userData.nucleus = nucleus;

    // electrons with short analytic trails
    const n = 3 * TRAIL;
    const size = new Float32Array(n);
    const s = new Float32Array(n);
    const color = new Float32Array(n * 3);
    for (let o = 0; o < 3; o++) {
      for (let j = 0; j < TRAIL; j++) {
        const i = o * TRAIL + j;
        const f = 1 - j / TRAIL;
        size[i] = j === 0 ? 1.9 : 0.4 + 0.9 * f;
        s[i] = -1;
        color[i * 3] = 0.13 * f; color[i * 3 + 1] = 0.83 * f; color[i * 3 + 2] = 0.93 * f;
      }
    }
    const geo = new THREE.BufferGeometry();
    electronAttr = new THREE.BufferAttribute(electronPos, 3);
    electronAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', electronAttr);
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
    const electrons = new THREE.Points(geo, glowMaterial(1, true));
    electrons.frustumCulled = false;
    electrons.renderOrder = 4;
    orbits.add(electrons);
    orbits.add(glowPoints([{ x: 0, y: 0, z: 0, size: 3.6, s: -1, color: [0.6, 0.5, 0.95] }], 0.6, true));
    atom.add(orbits);
    atom.userData.orbits = orbits;

    // "math constellation": triangle, parabola on axes, benzene ring, sine wave
    const segs = [];
    const stars = [];
    const seg = (x1, y1, x2, y2) => { segs.push(x1, y1, 0, x2, y2, 0); };
    const star = (x, y) => { stars.push({ x, y, z: 0, size: 1.0, s: -1, color: [0.8, 0.74, 1.0] }); };
    // right triangle with its right-angle mark
    seg(-26, 7, -15, 7); seg(-15, 7, -15, 14.5); seg(-15, 14.5, -26, 7);
    seg(-16.5, 7, -16.5, 8.5); seg(-16.5, 8.5, -15, 8.5);
    star(-26, 7); star(-15, 7); star(-15, 14.5);
    // axes + parabola
    seg(-28, -13.5, -13, -13.5); seg(-20.5, -15, -20.5, -4.5);
    for (let i = 0; i < 14; i++) {
      const xa = -6 + (12 * i) / 14, xb = -6 + (12 * (i + 1)) / 14;
      seg(-20.5 + xa, -13.5 + 0.23 * xa * xa, -20.5 + xb, -13.5 + 0.23 * xb * xb);
    }
    star(-20.5, -13.5);
    // benzene ring
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6, b = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
      seg(20 + Math.cos(a) * 4.6, 10 + Math.sin(a) * 4.6, 20 + Math.cos(b) * 4.6, 10 + Math.sin(b) * 4.6);
      if (i % 2 === 0) seg(20 + Math.cos(a) * 3.5, 10 + Math.sin(a) * 3.5, 20 + Math.cos(b) * 3.5, 10 + Math.sin(b) * 3.5);
      star(20 + Math.cos(a) * 4.6, 10 + Math.sin(a) * 4.6);
    }
    // sine wave
    for (let i = 0; i < 20; i++) {
      const xa = (i / 20) * 16, xb = ((i + 1) / 20) * 16;
      seg(12 + xa, -10 + Math.sin(xa * 0.785) * 2.3, 12 + xb, -10 + Math.sin(xb * 0.785) * 2.3);
    }
    star(12, -10); star(28, -10);
    constelSegs = segs.length / 6;
    constelGeo = new THREE.BufferGeometry();
    constelGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs), 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xa78bfa, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    fadeMats.push({ material: lineMat, base: 0.5 });
    const lines = new THREE.LineSegments(constelGeo, lineMat);
    lines.frustumCulled = false;
    constel.add(lines);
    const cs = glowPoints(stars, 0.8, true);
    constel.add(cs);
    constel.userData.stars = cs;
    atom.add(constel);
  })();
  scene.add(atom);

  /* ---------- NEET: a DNA double helix ---------- */
  const dna = new THREE.Group();
  dna.position.set(34, 60, -38);
  dna.rotation.z = 0.32;
  const dnaSpin = new THREE.Group();
  dna.add(dnaSpin);
  (function buildDNA() {
    const N = tier.pairs;
    const R = 2.6, PITCH = 0.62, TWIST = 0.42;
    const sphGeo = new THREE.SphereGeometry(0.4, 8, 6);
    const sph = new THREE.InstancedMesh(sphGeo, basicFade({ color: 0xffffff, opacity: 0.85 }, true), N * 2);
    const rungGeo = new THREE.CylinderGeometry(0.06, 0.06, 1, 5);
    const rung = new THREE.InstancedMesh(rungGeo, basicFade({ color: 0xe9d5ff, opacity: 0.5 }, true), N);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const cA = new THREE.Color(0x22d3ee);
    const cB = new THREE.Color(0xf472b6);
    const halos = [];
    for (let i = 0; i < N; i++) {
      const y = (i - (N - 1) / 2) * PITCH;
      const a = i * TWIST;
      const x = Math.cos(a) * R, z = Math.sin(a) * R;
      m4.makeTranslation(x, y, z); sph.setMatrixAt(i * 2, m4); sph.setColorAt(i * 2, cA);
      m4.makeTranslation(-x, y, -z); sph.setMatrixAt(i * 2 + 1, m4); sph.setColorAt(i * 2 + 1, cB);
      dir.set(Math.cos(a), 0, Math.sin(a));
      q.setFromUnitVectors(up, dir);
      v.set(0, y, 0);
      sc.set(1, R * 2, 1);
      m4.compose(v, q, sc);
      rung.setMatrixAt(i, m4);
      halos.push({ x, y, z, size: 1.7, s: -1, color: [0.13, 0.83, 0.93] });
      halos.push({ x: -x, y, z: -z, size: 1.7, s: -1, color: [0.96, 0.45, 0.71] });
    }
    sph.instanceMatrix.needsUpdate = true;
    if (sph.instanceColor) sph.instanceColor.needsUpdate = true;
    rung.instanceMatrix.needsUpdate = true;
    sph.frustumCulled = false;
    rung.frustumCulled = false;
    dnaSpin.add(sph);
    dnaSpin.add(rung);
    dnaSpin.add(glowPoints(halos, 0.55, true));
  })();
  scene.add(dna);

  /* ---------- summit flag ---------- */
  const flag = new THREE.Group();
  flag.position.set(0, SUMMIT_Y - 0.25, 0);
  flag.rotation.y = 0.53;
  const POLE_H = 4.3;
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.06, POLE_H, 6);
  poleGeo.translate(0, POLE_H / 2, 0);
  const pole = new THREE.Mesh(poleGeo, new THREE.MeshBasicMaterial({ color: 0xe5e7eb }));
  const clothGeo = new THREE.PlaneGeometry(2.6, 1.6, 14, 8);
  clothGeo.translate(1.3, 0, 0);
  const flagUniforms = {
    uTime: U.uTime,
    uUnfurl: { value: 0 },
    uFlagCol: { value: col(0x7c3aed) },
    uFlagTint: { value: new THREE.Color(1, 1, 1) },
  };
  const cloth = new THREE.Mesh(clothGeo, new THREE.ShaderMaterial({
    uniforms: flagUniforms,
    vertexShader: FLAG_VS,
    fragmentShader: FLAG_FS,
    side: THREE.DoubleSide,
  }));
  cloth.frustumCulled = false;
  flag.add(pole);
  flag.add(cloth);
  flag.visible = false;
  scene.add(flag);

  /* ---------- snowfall (wraps around the camera in the vertex shader) ---------- */
  let snow = null;
  (function buildSnow() {
    const n = tier.snow;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = rnd() * 60; pos[i * 3 + 1] = rnd() * 60; pos[i * 3 + 2] = rnd() * 60;
      seed[i * 3] = rnd(); seed[i * 3 + 1] = rnd(); seed[i * 3 + 2] = rnd();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    snow = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uPR: U.uPR, uScale: U.uScale, uDensity: U.uDensity, uCamPos: U.uCamPos },
      vertexShader: SNOW_VS,
      fragmentShader: SNOW_FS,
      transparent: true,
      depthWrite: false,
    }));
    snow.frustumCulled = false;
    snow.renderOrder = 5;
    scene.add(snow);
  })();

  /* ---------- camera path ---------- */
  const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(k.pos[0], k.pos[1], k.pos[2])), false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(k.look[0], k.look[1], k.look[2])), false, 'centripetal');
  const vPos = new THREE.Vector3();
  const vLook = new THREE.Vector3();
  const vTmp = new THREE.Vector3();

  function shiftAt(p) {
    const u = clamp(p, 0, 1) * (KEYS.length - 1);
    const i = Math.min(Math.floor(u), KEYS.length - 2);
    const f = u - i;
    return lerp(KEYS[i].shift, KEYS[i + 1].shift, f * f * (3 - 2 * f));
  }
  function groundAround(x, z) {
    let g = heightAt(x, z);
    g = Math.max(g, heightAt(x + 2.5, z), heightAt(x - 2.5, z), heightAt(x, z + 2.5), heightAt(x, z - 2.5));
    return g;
  }

  /* ---------- palettes: night -> blue hour -> dawn ---------- */
  const PAL = {
    zen: [col(0x05040d), col(0x0b0f33), col(0x1c2a6b)],
    mid: [col(0x0d0a24), col(0x2a1f66), col(0x7a4fd0)],
    hor: [col(0x1e174a), col(0x6d3fb8), col(0xf58f66)],
    ambSky: [new THREE.Color(0.10, 0.10, 0.20), new THREE.Color(0.17, 0.15, 0.33), new THREE.Color(0.36, 0.30, 0.52)],
    ambGround: [new THREE.Color(0.03, 0.025, 0.05), new THREE.Color(0.06, 0.045, 0.10), new THREE.Color(0.14, 0.09, 0.13)],
    rim: [col(0x8b5cf6), col(0xa67cf0), col(0xffb37a)],
    snow: [col(0xcfd6ff), col(0xdcdcff), col(0xfff1e2)],
    cloudLit: [col(0x3a3170), col(0x6f5aa8), col(0xf6c0a6)],
    cloudShade: [col(0x14102e), col(0x2b2156), col(0x7a4e8e)],
    flagTint: [new THREE.Color(0.55, 0.55, 0.85), new THREE.Color(0.8, 0.75, 1.0), new THREE.Color(1.15, 1.0, 0.95)],
  };
  const MOON = new THREE.Color(0.34, 0.38, 0.56);
  const SUN = new THREE.Color(1.15, 0.66, 0.40);
  function mix3(out, stops, d) {
    if (d < 0.5) out.lerpColors(stops[0], stops[1], d * 2);
    else out.lerpColors(stops[1], stops[2], (d - 0.5) * 2);
  }

  /* ---------- state ---------- */
  let time = 0;
  let portrait = W / H < 0.9;
  let lastShift = 99;
  let needResize = true;
  let dirty = true;
  let lost = false;
  let dead = false;
  let lastStep = -1;
  let flagA = 0;
  let flagWant = 0;
  let lastFade = -1;
  let sizedW = 0, sizedH = 0, sizedPR = 0;
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  const DEG = Math.PI / 180;

  function resize() {
    needResize = false;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (!w || !h) return;
    W = w; H = h;
    pr = Math.min(prCap, pickPR()); // follows the window / monitor, but never above what the governor settled on
    // Mobile URL-bar show/hide fires resize without changing the (lvh-sized) canvas: skip the realloc.
    if (w === sizedW && h === sizedH && pr === sizedPR) return;
    sizedW = w; sizedH = h; sizedPR = pr;
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    portrait = W / H < 0.9;
    camera.aspect = W / H;
    camera.fov = portrait ? 62 : 50;
    camera.clearViewOffset();
    lastShift = 99;
    U.uPR.value = pr;
    U.uScale.value = (H * pr) / (2 * Math.tan((camera.fov * DEG) / 2));
    dirty = true;
  }

  function apply(p, dt) {
    p = clamp(p, 0, 1);
    const d = smoothstep(0.42, 1.0, p); // 0 night -> 1 dawn

    // sky + light
    mix3(U.uZenith.value, PAL.zen, d);
    mix3(U.uMid.value, PAL.mid, d);
    mix3(U.uHorizon.value, PAL.hor, d);
    mix3(U.uAmbSky.value, PAL.ambSky, d);
    mix3(U.uAmbGround.value, PAL.ambGround, d);
    mix3(U.uRimCol.value, PAL.rim, d);
    mix3(U.uSnowCol.value, PAL.snow, d);
    mix3(U.uCloudLit.value, PAL.cloudLit, d);
    mix3(U.uCloudShade.value, PAL.cloudShade, d);
    mix3(flagUniforms.uFlagTint.value, PAL.flagTint, d);
    const elev = (-12 + 19 * d) * DEG;
    const ce = Math.cos(elev);
    U.uSunDir.value.set(-0.6 * ce, Math.sin(elev), -0.8 * ce);
    U.uSunGlow.value = smoothstep(0.18, 0.95, d);
    U.uMoonCol.value.copy(MOON).multiplyScalar(1 - d * 0.9);
    U.uSunCol.value.copy(SUN).multiplyScalar(smoothstep(0.25, 0.9, d));
    U.uAlpLine.value = lerp(84, -30, smoothstep(0.28, 0.95, d));
    U.uFogDensity.value = lerp(0.010, 0.006, p);
    U.uStar.value = clamp(1 - d * 1.15, 0, 1);
    U.uAurora.value = tier.aurora ? (1 - smoothstep(0.0, 0.5, d)) * 0.24 : 0;
    U.uCloud.value = smoothstep(0.58, 0.86, p);
    cloud.visible = U.uCloud.value > 0.002;
    U.uDensity.value = p < 0.6 ? lerp(0.2, 1.0, smoothstep(0.26, 0.56, p)) : lerp(1.0, 0.3, smoothstep(0.66, 0.95, p));
    U.uP.value = p + 0.02;
    starGroup.userData.points.visible = U.uStar.value > 0.003;

    // camera on its rails
    posCurve.getPoint(p, vPos);
    lookCurve.getPoint(p, vLook);
    if (portrait) vPos.sub(vLook).multiplyScalar(1.12).add(vLook);
    const floor = groundAround(vPos.x, vPos.z) + 2.4;
    if (vPos.y < floor) vPos.y = floor;
    camera.position.copy(vPos);
    camera.lookAt(vLook);
    if (!app.reduced) {
      const k = 1 - Math.exp(-dt * 3);
      par.x += (par.tx - par.x) * k;
      par.y += (par.ty - par.y) * k;
      camera.translateX(par.x * 1.2 + Math.sin(time * 0.5) * 0.12);
      camera.translateY(-par.y * 0.6 + Math.sin(time * 1.26) * 0.14);
      camera.lookAt(vLook);
    }
    const shift = portrait ? 0 : shiftAt(p);
    if (Math.abs(shift - lastShift) > 0.0004) {
      lastShift = shift;
      if (Math.abs(shift) < 0.0004) camera.clearViewOffset();
      else camera.setViewOffset(W, H, -shift * W, 0, W, H);
    }
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    starGroup.position.copy(camera.position);
    starGroup.rotation.y = time * 0.004;
    U.uCamPos.value.copy(camera.position);

    // sky objects: present from the valley, fully alive by the Courses camp
    const fade = (0.45 + 0.55 * smoothstep(0.22, 0.5, p)) * (1 - 0.5 * smoothstep(0.82, 1.0, p));
    if (Math.abs(fade - lastFade) > 0.002) {
      lastFade = fade;
      for (let i = 0; i < fadeMats.length; i++) {
        const f = fadeMats[i];
        if (f.uniform) f.uniform.value = f.base * fade;
        else f.material.opacity = f.base * fade;
      }
    }
    atom.userData.orbits.rotation.y = time * 0.12;
    atom.userData.nucleus.rotation.x = time * 0.4;
    atom.userData.nucleus.rotation.z = time * 0.27;
    for (let o = 0; o < 3; o++) {
      for (let j = 0; j < TRAIL; j++) {
        const a = time * orbitSpeeds[o] + o * 2.1 - j * 0.07;
        vTmp.set(Math.cos(a) * ATOM_R, Math.sin(a) * ATOM_R, 0).applyQuaternion(orbitQuats[o]);
        const i = (o * TRAIL + j) * 3;
        electronPos[i] = vTmp.x; electronPos[i + 1] = vTmp.y; electronPos[i + 2] = vTmp.z;
      }
    }
    electronAttr.needsUpdate = true;
    constel.quaternion.copy(camera.quaternion);
    const drawn = Math.floor(constelSegs * smoothstep(0.1, 0.5, p));
    constelGeo.setDrawRange(0, drawn * 2);
    constel.userData.stars.visible = drawn > constelSegs * 0.5;
    dnaSpin.rotation.y = time * 0.25;

    // summit flag: planted on the final ridge, flying by the summit
    if (p >= 0.80) flagWant = 1; else if (p < 0.76) flagWant = 0;
    if (app.reduced) flagA = flagWant ? 1.25 : 0;
    else flagA = clamp(flagA + (flagWant ? dt : -dt * 1.6), 0, 1.25);
    flag.visible = flagA > 0.001;
    if (flag.visible) {
      const sy = Math.max(0.001, easeOutBack(clamp(flagA / 0.7, 0, 1)));
      pole.scale.y = sy;
      const unfurl = easeOutCubic(clamp((flagA - 0.6) / 0.6, 0, 1));
      flagUniforms.uUnfurl.value = unfurl;
      cloth.visible = unfurl > 0.002;
      cloth.position.y = POLE_H * sy - 0.95;
    }
  }

  /* ---------- adaptive quality: only ever steps down ----------
     A slow frame average is not always a slow GPU: where the browser caps
     requestAnimationFrame (30 Hz displays, iOS Low Power Mode, battery savers)
     every frame takes ~33 ms whatever we draw, and lowering quality would cost
     sharpness for nothing. So the first time frames look slow we hold the
     current image for a few frames (probe) and time the display on its own.
     Quality then only steps down while we are clearly slower than that floor. */
  let gSkip = 140, gAcc = 0, gFrames = 0, gLevel = 0;
  let gProbe = 0, gFloor = 0, gProbeMin = 1;
  function governor(rawDt) {
    if (app.reduced || rawDt > 0.25) return;
    if (gSkip > 0) { gSkip--; return; }
    gAcc += rawDt; gFrames++;
    if (gFrames < 90) return;
    const avg = gAcc / gFrames;
    gAcc = 0; gFrames = 0;
    if (avg < 0.024 || gLevel >= 6) return;
    if (!gFloor) { gProbe = 14; gProbeMin = 1; return; } // measure the display first
    if (avg < gFloor * 1.3) return;                      // refresh-capped, not GPU-bound
    gLevel++;
    gSkip = 40;
    if (pr > 1.0) {
      prCap = Math.max(1.0, pr - 0.25);
      needResize = true;
    } else if (snow && snow.geometry.drawRange.count > tier.snow / 2 + 1) {
      snow.geometry.setDrawRange(0, Math.floor(tier.snow / 2));
    } else {
      const sg = starGroup.userData.points.geometry;
      sg.setDrawRange(0, Math.floor(tier.stars / 2));
      root.classList.add('tier-low'); // also drops CSS backdrop blur
      gLevel = 6;
    }
  }
  // Runs in place of a render for 14 frames (the canvas keeps showing the last
  // one). The shortest frame interval seen is what the display delivers when we
  // draw nothing; the first few frames still carry the previous render.
  function probe(rawDt) {
    gProbe--;
    if (gProbe < 10 && rawDt > 0.002) gProbeMin = Math.min(gProbeMin, rawDt);
    if (gProbe > 0) return;
    gFloor = gProbeMin < 1 ? gProbeMin : 1 / 60;
    gSkip = 20;
  }

  function fail() {
    // a shader failed on this GPU after start-up: fall back to the CSS sky for good
    dead = true;
    app.glActive = false;
    root.classList.remove('gl-ready');
    root.classList.add('no-webgl');
    try { renderer.dispose(); } catch (e) { /* ignore */ }
  }

  function update(p, target, dt, rawDt) {
    if (dead || lost) return;
    if (shaderFailed) { fail(); return; }
    if (gProbe > 0 && !app.reduced) { probe(rawDt); return; } // see governor(): a brief hold, not a render
    if (needResize) resize();
    let pp = p;
    let step = dt;
    if (app.reduced) {
      // no travel: jump camp to camp with a brief cross-fade, render on demand
      const sp = Math.round(target * STEPS) / STEPS;
      if (sp === lastStep && !dirty) return;
      if (sp !== lastStep && lastStep >= 0) {
        canvas.classList.remove('is-swap');
        void canvas.offsetWidth;
        canvas.classList.add('is-swap');
      }
      lastStep = sp;
      pp = sp;
      step = 0;
    } else {
      time += dt;
      lastStep = -1;
    }
    dirty = false;
    U.uTime.value = time;
    apply(pp, step);
    renderer.render(scene, camera);
    governor(rawDt);
  }

  /* ---------- events ---------- */
  window.addEventListener('resize', () => { needResize = true; }, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(() => { needResize = true; }).observe(canvas);

  if (mqFine.matches) {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      par.tx = clamp((e.clientX / (window.innerWidth || 1)) * 2 - 1, -1, 1);
      par.ty = clamp((e.clientY / (window.innerHeight || 1)) * 2 - 1, -1, 1);
    }, { passive: true });
  } else if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission !== 'function') {
    // Gyro parallax where it needs no permission prompt (we never prompt on iOS).
    let g0 = null, b0 = null;
    const onTilt = (e) => {
      if (e.gamma == null || e.beta == null) return;
      if (g0 === null) { g0 = e.gamma; b0 = e.beta; }
      par.tx = clamp((e.gamma - g0) / 15, -1, 1);
      par.ty = clamp((e.beta - b0) / 15, -1, 1);
    };
    window.addEventListener('touchstart', function once() {
      window.removeEventListener('touchstart', once);
      window.addEventListener('deviceorientation', onTilt, { passive: true });
    }, { passive: true });
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    app.glActive = false;
    root.classList.remove('gl-ready');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    needResize = true;
    dirty = true;
    app.glActive = true;
    root.classList.add('gl-ready');
  });

  /* ---------- first frame ---------- */
  // Warm-up: draw once with every object visible so all programs compile now
  // (no hitch later mid-scroll) and any shader error is caught before we show
  // the canvas. The canvas is still at opacity 0 here.
  resize();
  U.uTime.value = 0;
  apply(app.target, 0);
  cloud.visible = true;
  flag.visible = true;
  cloth.visible = true;
  starGroup.userData.points.visible = true;
  constel.userData.stars.visible = true;
  renderer.render(scene, camera);
  if (shaderFailed) {
    dead = true;
    try { renderer.dispose(); } catch (e) { /* ignore */ }
    throw new Error('Shader compilation failed');
  }
  dirty = true;

  return {
    update,
    invalidate() { dirty = true; lastStep = -1; },
    tier: tier.name,
  };
}

/* --------------------------------------------------------------------------
   6. Boot + the single animation loop
   -------------------------------------------------------------------------- */
function boot() {
  root.classList.add('js');
  let nav, tilt, altimeter, scroll;
  try {
    applyConfig();
    nav = initNav();
    initReveal();
    initCountUp();
    tilt = initTilt();
    altimeter = initAltimeter(nav);
    initChat();
    initForm();
    scroll = createScrollModel();
  } catch (err) {
    // Fail open: without the `js` class every [data-reveal] block is simply
    // visible and the no-JS layout applies, so a script error never hides content.
    root.classList.remove('js', 'app-ready');
    throw err;
  }
  // Only now tell the 4 s watchdog in index.html that the page is in good hands.
  root.classList.add('app-ready');

  let rafId = 0;
  let lastT = 0;
  let first = true;

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    const rawDt = lastT ? (now - lastT) / 1000 : 0.016;
    lastT = now;
    const dt = clamp(rawDt, 0.001, 0.05);

    const y = window.scrollY || window.pageYOffset || 0;
    const target = scroll.target(y);
    app.target = target;
    if (first || app.reduced) { app.p = target; first = false; }
    else {
      app.p += (target - app.p) * (1 - Math.exp(-dt * 4.2));
      if (Math.abs(target - app.p) < 0.00005) app.p = target;
    }

    nav.setStuck(y > 40);
    altimeter.update(app.p, target);
    tilt.update(dt);
    if (app.scene) app.scene.update(app.p, target, dt, rawDt);
  }

  function start() {
    if (rafId) return;
    lastT = 0;
    rafId = requestAnimationFrame(frame);
  }
  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) { scroll.measure(); start(); } });
  if (!document.hidden) start();

  // 3D is a pure enhancement: any failure simply leaves the CSS sky in place.
  initScene().then((sceneCtl) => {
    app.scene = sceneCtl;
    app.glActive = true;
    scroll.measure();
    requestAnimationFrame(() => root.classList.add('gl-ready'));
  }).catch((err) => {
    root.classList.add('no-webgl');
    if (window.console && console.info) console.info('[' + CONFIG.siteName + '] 3D scene not started:', err && err.message ? err.message : err);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
