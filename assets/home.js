/* BHU-NETRA Map Service - home page behaviour.
   Needs gate.js first (BNGate: captcha before WhatsApp / email / download / form). */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const SHOT = /shot/.test(location.search);                                     // static render for screenshots
const CALM = SHOT || matchMedia('(prefers-reduced-motion: reduce)').matches;
if (SHOT) document.documentElement.classList.add('shotmode');
const FORM_TO = 'https://formsubmit.co/ajax/bhunetramapservice@gmail.com';     // free form-to-email service
const STATES = ['Rajasthan','Madhya Pradesh','Maharashtra','Uttar Pradesh','Bihar','Odisha','Chhattisgarh','Karnataka','Tamil Nadu','Andhra Pradesh','Haryana','Delhi','Goa','Tripura','Kerala','Punjab','Jharkhand','Assam','Telangana','Himachal Pradesh','Other'];
const IN = n => Number(n).toLocaleString('en-IN');

$('#yr').textContent = new Date().getFullYear();

/* ---------- header: shadow on scroll, mobile menu, active link ---------- */
const nav = $('#nav'), menu = $('#menu-btn');
const onScroll = () => nav.classList.toggle('solid', scrollY > 10);
addEventListener('scroll', onScroll, {passive: true}); onScroll();
const closeMenu = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); };
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', nav.classList.toggle('open')));
$$('#nav-links a').forEach(a => a.addEventListener('click', closeMenu));
addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); closeLb(); } });
const navLinks = $$('#nav-links a[href^="#"]');
const ioNav = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
}), {rootMargin: '-45% 0px -50% 0px'});
navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean).forEach(s => ioNav.observe(s));

/* ---------- helper: fill the quote builder and jump to it ---------- */
function toQuote(o) {
  if (o.state) $('#qb-state').value = STATES.includes(o.state) ? o.state : 'Other';
  if (o.n && !$('#qb-n').value) $('#qb-n').value = o.n;
  if (o.where) $('#qb-where').value = o.where;
  buildQuote();
  $('#quote').scrollIntoView({behavior: CALM ? 'auto' : 'smooth'});
}

/* ---------- hero: satellite / khasra comparison, one sample village per state ---------- */
(() => {
  const ba = $('#ba'), top = $('#ba-map'), sat = $('#ba-sat'), bar = $('#ba-bar'), range = $('#ba-range');
  const sel = $('#ba-st'), meta = $('#ba-meta'), code = $('#ba-code');
  let touched = false, drag = false;
  const setPos = p => { p = Math.max(0, Math.min(100, p)); top.style.clipPath = `inset(0 0 0 ${p}%)`; bar.style.left = p + '%'; range.value = p; };
  range.addEventListener('input', () => { touched = true; setPos(+range.value); });       // keyboard
  const at = e => { const r = ba.getBoundingClientRect(); setPos((e.clientX - r.left) / r.width * 100); };
  ba.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); drag = touched = true; at(e); });   // mouse / touch (vertical swipes still scroll)
  ba.addEventListener('dragstart', e => e.preventDefault());
  addEventListener('pointermove', e => { if (drag) at(e); });
  addEventListener('pointerup', () => { drag = false; });
  addEventListener('pointercancel', () => { drag = false; });
  setPos(50);
  const show = s => {
    ba.classList.add('loading');
    const a = new Image(), b = new Image(); let n = 0;
    const done = () => { if (++n < 2) return; sat.src = a.src; top.src = b.src; ba.classList.remove('loading'); };
    a.onload = b.onload = a.onerror = b.onerror = done;
    a.src = `images/states/${s.key}_sat.webp`; b.src = `images/states/${s.key}_map.webp`;
    code.textContent = s.key.toUpperCase();
    const ns = s.lat >= 0 ? 'N' : 'S';
    meta.innerHTML =
      `<div><dt>Village</dt><dd>${esc(s.village || '-')}</dd></div><div><dt>District</dt><dd>${esc(s.district || '-')}</dd></div>` +
      `<div><dt>Khasra</dt><dd class="mono">${s.khasra ? IN(s.khasra) : '-'}</dd></div><div><dt>Area</dt><dd class="mono">${s.area_ha ? IN(s.area_ha) + ' ha' : '-'}</dd></div>`;
    sat.alt = `Satellite imagery of ${s.village || 'the sample village'}, ${s.state}`;
    top.alt = `BHU-NETRA khasra map of ${s.village || 'the sample village'}, ${s.state}` + (s.lat ? ` (${Math.abs(s.lat)}° ${ns}, ${s.lon}° E)` : '');
    $('.vhint').innerHTML = `Drag across the picture to compare &harr; &nbsp;<a href="#quote" data-q="${esc(s.state)}">Quote for ${esc(s.state)} &rarr;</a>`;
  };
  $('.vhint').addEventListener('click', e => {
    const a = e.target.closest('a[data-q]'); if (!a) return;
    e.preventDefault(); toQuote({state: a.dataset.q});
  });
  fetch('images/states/states.json').then(r => r.json()).then(list => {
    list.forEach(s => sel.add(new Option(s.state, s.key)));
    const by = Object.fromEntries(list.map(s => [s.key, s]));
    sel.value = by.rj ? 'rj' : list[0].key;
    show(by[sel.value]);
    sel.addEventListener('change', () => { touched = true; show(by[sel.value]); });
  }).catch(() => { sel.add(new Option('Rajasthan', 'rj')); });
  // a gentle sweep once the picture is seen, so visitors know they can drag it
  if (CALM) return;
  const io = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return; io.disconnect();
    const t0 = performance.now(), D = 2200;
    const step = t => {
      if (touched) return;
      const k = Math.min(1, (t - t0) / D), v = 50 - 28 * Math.sin(k * Math.PI * 2) * (1 - k * .15);
      setPos(k < 1 ? v : 50);
      if (k < 1) requestAnimationFrame(step);
    };
    setTimeout(() => requestAnimationFrame(step), 700);
  }, {threshold: .6});
  io.observe(ba);
})();

/* ---------- deliverables viewer ---------- */
(() => {
  const tabs = $$('#lib [role="tab"]'), img = $('#lib-img');
  const pick = b => {
    tabs.forEach(t => t.setAttribute('aria-selected', t === b ? 'true' : 'false'));
    tabs.forEach(t => t.tabIndex = t === b ? 0 : -1);
    img.style.opacity = .25;
    const n = new Image();
    n.onload = n.onerror = () => { img.src = n.src; img.style.opacity = 1; };
    n.src = b.dataset.img;
    img.alt = b.dataset.t + ' sample';
    $('#lib-t').textContent = b.dataset.t;
    $('#lib-d').innerHTML = b.dataset.d;
    $('#lib-fmt').innerHTML = b.dataset.fmt;
    $('#lib-legend').hidden = !b.dataset.legend;
  };
  tabs.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0;
    b.addEventListener('click', () => pick(b));
    b.addEventListener('keydown', e => {
      const d = {ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1}[e.key]; if (!d) return;
      e.preventDefault(); const nx = tabs[(i + d + tabs.length) % tabs.length]; nx.focus(); pick(nx);
    });
  });
})();

/* ---------- lightbox ---------- */
const lb = $('#lb'), lbImg = $('img', lb);
function closeLb() { lb.hidden = true; lbImg.removeAttribute('src'); }
$$('#lib-img, .pics img, .cover-map img').forEach(i => i.addEventListener('click', () => { lbImg.src = i.currentSrc || i.src; lbImg.alt = i.alt; lb.hidden = false; $('button', lb).focus(); }));
lb.addEventListener('click', closeLb);

/* ---------- counters ---------- */
(() => {
  const els = $$('.count'); if (CALM) return;
  const run = el => { const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 1400), v = to * (1 - Math.pow(1 - k, 3));
      el.textContent = v.toLocaleString('en-IN', {minimumFractionDigits: dec, maximumFractionDigits: dec}); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), {threshold: .5});
  els.forEach(el => io.observe(el));
})();

/* ---------- check your village (census list per state: check/data/<key>.json) ---------- */
(() => {
  const st = $('#vc-st'), q = $('#vc-q'), info = $('#vc-info'), res = $('#vc-res');
  let rows = [];
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const stName = () => st.options[st.selectedIndex].text.replace(/ \(.*$/, '');
  fetch('check/data/index.json').then(r => r.json()).then(idx => {
    st.add(new Option('Choose a state', ''));
    Object.entries(idx).forEach(([name, v]) => st.add(new Option(`${name} (${IN(v.n)} villages)`, v.key)));
    const pre = new URLSearchParams(location.search).get('st');               // ?st=kl#check from the state pages
    if (pre && [...st.options].some(o => o.value === pre)) { st.value = pre; st.dispatchEvent(new Event('change')); setTimeout(() => q.focus(), 400); }
  }).catch(() => { info.textContent = 'Could not load the state list right now - please try again.'; });
  st.addEventListener('change', () => {
    rows = []; res.innerHTML = '';
    if (!st.value) { info.textContent = 'Choose a state to load its village list.'; return; }
    info.textContent = 'Loading the village list ...';
    fetch(`check/data/${st.value}.json`).then(r => r.json()).then(j => {
      for (const [d, subs] of Object.entries(j.d)) for (const [t, vs] of Object.entries(subs)) for (const v of vs) rows.push([v, t, d, norm(v)]);
      info.textContent = `${IN(j.n)} villages of ${j.state} loaded - type a village name.`;
      if (q.value.trim().length >= 2) find();
    }).catch(() => { info.textContent = 'Could not load the list right now - please try again.'; });
  });
  let tm;
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(find, 150); });
  function find() {
    const t = norm(q.value);
    if (!rows.length) { info.textContent = st.value ? 'Loading ...' : 'Choose the state first.'; return; }
    if (t.length < 2) { res.innerHTML = ''; return; }
    const a = [], b = [];
    for (const r of rows) { if (r[3].startsWith(t)) a.push(r); else if (r[3].includes(t)) b.push(r); if (a.length >= 60) break; }
    const hit = a.concat(b).slice(0, 60);
    info.innerHTML = hit.length
      ? `<b>&#10004; ${hit.length >= 60 ? '60+' : hit.length} match${hit.length === 1 ? '' : 'es'}</b> - yes, we can prepare the khasra / cadastral map of these villages.`
      : `No village called "${esc(q.value)}" in the ${esc(stName())} list. Try another spelling, or send us the name - we will check it.`;
    res.innerHTML = hit.map(r => `<div class="vc-it"><div><b>${esc(r[0])}</b><small>${esc(r[1])} &middot; ${esc(r[2])}</small></div>` +
      `<button type="button" data-v="${esc(r[0])}" data-t="${esc(r[1])}" data-d="${esc(r[2])}">Get quote</button></div>`).join('');
  }
  res.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    toQuote({state: stName(), n: '1 village', where: `${b.dataset.v} (${b.dataset.t}, ${b.dataset.d})`});
  });
})();

/* ---------- instant quote builder -> WhatsApp / email ---------- */
const qbState = $('#qb-state'); STATES.forEach(n => qbState.add(new Option(n, n)));
function buildQuote() {
  const v = id => $('#' + id).value.trim();
  const f = $$('.qb-f input:checked').map(i => i.value).join(', ') || 'KML';
  const msg = `Hello BHU-NETRA Map Service,\nI need a quotation:\n- Service: ${v('qb-svc')}\n- State: ${qbState.value}` + (v('qb-n') ? `\n- Villages / area: ${v('qb-n')}` : '') +
    `\n- Formats: ${f}` + (v('qb-where') ? `\n- Details: ${v('qb-where')}` : '') + `\nPlease share the price and delivery time.`;
  $('#qb-msg').textContent = msg;
  $('#qb-wa').dataset.text = msg;
  const m = $('#qb-mail'); m.dataset.subject = 'Quotation request - ' + v('qb-svc') + ' - ' + qbState.value; m.dataset.body = msg;
}
$$('#quote select, #quote input').forEach(el => { el.addEventListener('input', buildQuote); el.addEventListener('change', buildQuote); });
buildQuote();

/* ---------- send a form through FormSubmit (after the captcha) ---------- */
async function post(data) {
  const r = await fetch(FORM_TO, {method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'}, body: JSON.stringify(data)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || String(j.success) === 'false') throw new Error(j.message || r.status);
}

/* enquiry form */
(() => {
  const f = $('#enq'), msg = $('#enq-msg'), btn = $('#enq-btn'), sel = $('#enq-state');
  STATES.forEach(n => sel.add(new Option(n, n)));
  f.addEventListener('submit', e => { e.preventDefault(); BNGate.check(send); });
  async function send() {
    const data = Object.fromEntries(new FormData(f).entries());
    if (data._honey) return;
    data._subject = 'Website enquiry - ' + (data.State || '') + ' - ' + (data.Name || '');
    data._template = 'table'; data._captcha = 'false';
    btn.disabled = true; msg.className = 'fmsg'; msg.textContent = 'Sending ...';
    try { await post(data); msg.className = 'fmsg ok'; msg.textContent = '✔ Thank you! Your enquiry has reached us - we will reply soon.'; f.reset(); }
    catch (err) { msg.className = 'fmsg err'; msg.innerHTML = 'Could not send right now. Please email <a href="#" data-gate="mail">bhunetramapservice@gmail.com</a> or WhatsApp us.'; }
    finally { btn.disabled = false; }
  }
})();

/* client reviews: only reviews we approved (reviews/reviews.json); the form sends a new one for approval */
(() => {
  const list = $('#rv-list');
  fetch('reviews/reviews.json?t=' + Date.now()).then(r => r.json()).then(j => {
    const rv = j.reviews || [];
    if (!rv.length) { list.innerHTML = '<div class="rv-empty">No reviews yet - our first clients are writing theirs. Worked with us? <b>Be the first to review</b> below.</div>'; return; }
    const avg = rv.reduce((a, r) => a + r.rating, 0) / rv.length;
    $('#rv-sum').innerHTML = `<b style="color:#E0A100">${'&#9733;'.repeat(Math.round(avg))}</b> <b>${avg.toFixed(1)} / 5</b> from ${rv.length} client review${rv.length === 1 ? '' : 's'} - every review is from a real client.`;
    list.innerHTML = rv.map(r => `<div class="rv"><div class="st">${'&#9733;'.repeat(r.rating)}${'&#9734;'.repeat(5 - r.rating)}</div><p>${esc(r.text)}</p>` +
      `<b>${esc(r.name)}</b>${r.verified ? '<span class="vf">&#10004; Verified client</span>' : ''}<br><small>${[r.company, r.state, r.date].filter(Boolean).map(esc).join(' &middot; ')}</small></div>`).join('');
  }).catch(() => { list.innerHTML = '<div class="rv-empty">Reviews could not be loaded right now.</div>'; });
  let rating = 0;
  const stars = $$('#rv-stars button'), rt = $('#rv-rt');
  const paint = n => stars.forEach(b => b.classList.toggle('on', +b.dataset.r <= n));
  stars.forEach(b => {
    b.onclick = () => { rating = +b.dataset.r; paint(rating); rt.textContent = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'][rating]; };
    b.onmouseenter = () => paint(+b.dataset.r); b.onmouseleave = () => paint(rating);
  });
  const f = $('#rv-f'), msg = $('#rv-msg');
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!rating) { msg.className = 'fmsg err'; msg.textContent = 'Please tap the stars to give a rating.'; return; }
    BNGate.check(async () => {
      const data = Object.fromEntries(new FormData(f).entries());
      if (data._honey) return;
      data.Rating = rating + ' / 5'; data._subject = 'Website review - ' + rating + ' stars - ' + (data.Name || ''); data._template = 'table'; data._captcha = 'false';
      msg.className = 'fmsg'; msg.textContent = 'Sending ...';
      try { await post(data); msg.className = 'fmsg ok'; msg.textContent = '✔ Thank you! Your review will appear here after we check it.'; f.reset(); rating = 0; paint(0); rt.textContent = 'Tap the stars'; }
      catch (err) { msg.className = 'fmsg err'; msg.textContent = 'Could not send right now - please try again later.'; }
    });
  });
})();

/* ---------- reveal on scroll ---------- */
if (!CALM && 'IntersectionObserver' in window) {
  const els = $$('.head, .svc article, .size, .slist > div, .pics figure, .work article, .ptypes > div, .steps li, .sample, .lib, .vc-box, .cover-map, .qb, .enq');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .08, rootMargin: '0px 0px -40px 0px'});
  els.forEach((el, i) => {
    if (el.getBoundingClientRect().top < innerHeight) return;              // already on screen: no animation
    el.classList.add('rv-in'); el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el);
    const end = e => { if (e.target !== el || e.propertyName !== 'opacity') return;            // revealed: back to normal hover effects
      el.removeEventListener('transitionend', end); el.style.transitionDelay = ''; el.classList.remove('rv-in', 'in'); };
    el.addEventListener('transitionend', end);
  });
}
})();
