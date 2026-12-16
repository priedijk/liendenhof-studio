// The interface: the menus at the edges, the Redesign panel and the keyboard. It changes nothing itself: it calls studio.js and views.js.
import * as THREE from 'three';

const ICONS = {
  home: '<path d="M4 11.2 12 4.5l8 6.7V19a1 1 0 0 1-1 1h-4.6v-5.6H9.600V20H5a1 1 0 0 1-1-1z"/>', chevron: '<path d="m6 9 6 6 6-6"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', person: '<circle cx="12" cy="7.500" r="3.500"/><path d="M5 20c.6-4 3.300-6 7-6s6.400 2 7 6"/>', plan: '<path d="M4 4h16v16H4zM4 12h7M11 4v4M11 12v3M14 20v-6h6"/>',
  camera: '<path d="M4 8h3.200L9 5.500h6L16.800 8H20v11H4z"/><circle cx="12" cy="13" r="3.300"/>', bookmark: '<path d="M7 4h10v16l-5-3.800L7 20z"/>', dots: '<circle cx="5.500" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="18.500" cy="12" r=".8"/>', brush: '<path d="M14.500 5.500 19 10l-7.500 7.500-4.500-4.500zM7 13c-2 .3-2.300 2-2.500 3.500-.1 1-.6 1.700-1.500 2.200 2.300 1.300 6.500 1 8-1.700"/>',
  sun: '<circle cx="12" cy="12" r="3.800"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>', moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', reset: '<path d="M4.500 12a7.500 7.500 0 1 0 2.400-5.500M4.500 4v4h4"/>',
  expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>', palette: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.600-2.200-.5-1.500.3-2.600 2-2.600h2.200c1.700 0 2.700-1.300 2.700-3.200 0-5-3.800-9-8.500-9z"/><circle cx="7.800" cy="11" r=".9"/><circle cx="11" cy="7.500" r=".9"/><circle cx="15.800" cy="8.500" r=".9"/>', compare: '<path d="M12 3v18M4 6h5v12H4zM15 6h5v12h-5z"/>',
  help: '<path d="M9 9.200c.2-1.900 1.500-2.900 3.200-2.900 1.800 0 3 1.100 3 2.700 0 2.300-3 2.400-3 4.700"/><circle cx="12.100" cy="17.300" r=".7"/>', undo: '<path d="M8.500 5 4.500 9l4 4M4.500 9h9.500a5 5 0 0 1 0 10H9"/>', redo: '<path d="m15.500 5 4 4-4 4M19.500 9H10a5 5 0 0 0 0 10h5"/>', trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7"/>', copy: '<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>',
  steps: '<path d="M7 4.500c1.700 0 2.600 1.800 2.400 4-.1 1.500-.7 2.700-.8 3.700L5.700 12C5.300 10.500 4.600 9.300 4.600 7.700c0-1.800.9-3.200 2.400-3.200zM5.900 14.200l2.600.2c.2 1.400-.3 2.600-1.400 2.600s-1.600-1.300-1.200-2.800zM17 7.500c-1.700 0-2.600 1.800-2.400 4 .1 1.500.7 2.700.8 3.700l2.900-.2c.4-1.500 1.100-2.700 1.100-4.300 0-1.800-.9-3.200-2.400-3.200zM18.100 17.200l-2.600.2c-.2 1.400.3 2.600 1.400 2.600s1.600-1.300 1.200-2.800z"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', left: '<path d="M19 12H5M11 6l-6 6 6 6"/>', right: '<path d="M5 12h14M13 6l6 6-6 6"/>', turn: '<path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.500 4v4h-4"/>', hide: '<path d="M4 4l16 16M9.500 5.900A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-3 3.700M6 7.700A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-1"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', save: '<path d="M12 4v11M7 10.500l5 5 5-5M4.500 20h15"/>', open: '<path d="M12 16V5M7 9.500l5-5 5 5M4.500 20h15"/>', cube: '<path d="m12 3 8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>', sound: '<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4zM16 9.500l5 5M21 9.500l-5 5"/>',
  living: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3.500 12a1.800 1.800 0 0 1 3.500 0v2h10v-2a1.800 1.800 0 0 1 3.500 0v5.500h-17zM6 17.500V19M18 17.500V19"/>', kitchen: '<path d="M6 10h12v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM3.500 12H6M18 12h2.500M9 7V5M12 7V4M15 7V5"/>', bathroom: '<path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM7 12V6.500A2 2 0 0 1 11 6M7.500 19 7 21M16.500 19l.5 2"/>', toilet: '<path d="M7 4h4v7H7zM5 11h14c0 4-2.500 6-5.500 6.300L14 20H8l.5-3.500C6 15.500 5 13.500 5 11z"/>',
  bedroom1: '<path d="M3.500 18V6M3.500 15h17v3M20.500 15v-2.500a2.500 2.500 0 0 0-2.500-2.500H10v5M6.800 12.500h.1"/>', study: '<path d="M3.500 10h17M5 10v9M19 10v9M13 10v5h6M7 10V6h6"/>', landing: '<path d="M4 19h4v-4h4v-4h4V7h4"/>', hall: '<path d="M7 20V4h10v16M4.500 20h15M14 12h.1"/>', balcony: '<path d="M12 20v-7M12 13c0-3.500 2-6 6-6.500 0 4-2.300 6.500-6 6.500zM12 15.500c0-2.800-1.800-4.800-5.500-5.200.1 3.300 2 5.200 5.500 5.200zM8 20h8"/>',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
for (const e of document.querySelectorAll('[data-i]')) e.innerHTML = icon(e.dataset.i);   // before the model loads

function h(tag, props = {}, ...kids) {   // a small element maker: h('button', { class, onclick, i: icon name }, text...)
  const e = document.createElement(tag); if (tag === 'button') e.type = 'button';
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'i') e.innerHTML = icon(v); else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'pressed') e.setAttribute('aria-pressed', v); else if (k in e && k !== 'list') e[k] = v === true ? true : v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((k) => k != null && k !== false)); return e;
}

export function setupUI(ctx, studio, views) {
  const { $, canvas, me, hooks, meta } = ctx, stage = $('stage');
  const { CATALOG, TONES, STYLES, PALETTES } = studio;
  let tab = 'room', room = 'living', follow = true, category = 'sofa', frameFor = null, replacing = false;

  // ---------- messages
  let toastTimer = 0;
  hooks.say = (text, bad = false) => { const t = $('toast'); t.textContent = text; t.classList.toggle('bad', bad); t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, bad ? 5200 : 2800); };

  // ---------- pictures of the furniture, made once each by a small second renderer
  const thumbs = new Map(); let studioCam = null, thumbChain = Promise.resolve();
  function draw(group) {
    if (!studioCam) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(224, 168, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
      const s = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfffaf2, 2.6); sun.position.set(1.2, 2.2, 1.6); s.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b8, 2.3), sun); studioCam = { r, s, c: new THREE.PerspectiveCamera(24, 4 / 3, 0.05, 40) };
    }
    const { r, s, c } = studioCam; s.add(group); group.updateMatrixWorld(true);
    const box = new THREE.Box3(); group.traverse((o) => { if (o.isMesh && o.visible) box.expandByObject(o); });
    const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), low = size.y < 0.1, dir = new THREE.Vector3(0.62, low ? 1.5 : 0.62, 1).normalize();
    const fit = Math.max(size.y * 1.12, Math.hypot(size.x, size.z) * 0.72, low ? size.z * 0.95 : 0) / (2 * Math.tan((c.fov * Math.PI) / 360)) + Math.hypot(size.x, size.z) * 0.3;
    c.position.copy(mid).addScaledVector(dir, fit); c.lookAt(mid); r.render(s, c); s.remove(group); return r.domElement.toDataURL('image/png');
  }
  function thumb(key, make) {   // an <img> that gets its picture when the renderer has time
    const i = new Image(); i.alt = '';
    if (!thumbs.has(key)) thumbs.set(key, thumbChain = thumbChain.then(() => new Promise((ok) => setTimeout(ok, 0))).then(make).then(draw).catch(() => ''));
    thumbs.get(key).then((u) => { if (u) i.src = u; }); return i;
  }
  const variantThumb = (type, v, c) => thumb(`${type}/${v}/${c || ''}`, async () => (await studio.construct(type, { v, c })).group);
  function pieceThumb(m) {
    const o = studio.choice(m); if (o && CATALOG[studio.typeOf(m)]?.variants[o.v]) return variantThumb(studio.typeOf(m), o.v, o.c || CATALOG[studio.typeOf(m)].variants[o.v][2]);
    return thumb(`${m.id}/${JSON.stringify([o?.v, o?.c, o?.file, o?.w, o?.d, o?.h])}`, () => { const g = new THREE.Group(); for (const c of m.node.children) if (c !== m.shadow && c.visible) { const q = c.clone(true); if (q.isMesh && !m.node.isGroup) q.position.set(0, 0, 0); g.add(q); } if (!m.custom) g.rotation.y = Math.PI * 0.5; return g; });
  }

  // ---------- menus
  const pops = { 'place-pop': 'place-btn', 'saved-pop': 't-saved', 'more-pop': 't-more', 'palette-pop': 's-palette' };
  function pop(id) {   // open one menu and close the others; null closes all
    for (const [p, b] of Object.entries(pops)) { const on = p === id && $(p).hidden; $(p).hidden = !on; $(b).setAttribute('aria-expanded', on); }
    if (id === 'place-pop') showRooms(); if (id === 'saved-pop') showSaved(); if (id === 'more-pop') showMore();
  }
  for (const [p, b] of Object.entries(pops)) $(b).addEventListener('click', () => pop(p));
  addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.pop') && !Object.values(pops).some((b) => $(b).contains(e.target))) pop(null); }, true);
  const back = () => canvas.focus({ preventScroll: true });

  const rooms = ctx.ROOMS.filter(([key]) => meta.spawn[key]), labelOf = (key) => rooms.find((r) => r[0] === key)?.[1] || '';
  const here = () => ctx.roomKey(ctx.roomAt(me.x, me.y))?.[0];
  const sizeOf = (names) => meta.rooms.filter((r) => names.includes(r.name)).map((r) => r.size || [Math.abs(r.rect[2] - r.rect[0]), Math.abs(r.rect[3] - r.rect[1])]);
  function walkToRoom(key) {
    const s = meta.spawn[key]; if (views.mode() === 'plan') views.centreOn(s[0], s[1]);
    if (!ctx.walkTo(s[0], s[1])) ctx.goTo(key); else hooks.say(`Walking to: ${labelOf(key)}`);
  }
  function showRooms() {
    const now = here();
    $('room-list').replaceChildren(...rooms.map(([key, label, names]) => { const d = sizeOf(names), area = d.reduce((s, [w, l]) => s + w * l, 0);
      return h('div', { class: `list-row${key === now ? ' on' : ''}` }, h('button', { onclick: () => { pop(null); ctx.goTo(key); } }, h('span', { i: key }), h('span', {}, h('b', {}, label), h('small', {}, `${area.toFixed(1)} m²`))), h('button', { class: 'ico', i: 'steps', title: `Walk to: ${label}`, onclick: () => { pop(null); walkToRoom(key); back(); } })); }));
  }
  function showSaved() {
    const all = studio.looks();
    $('saved-list').replaceChildren(...(all.length ? all.map(({ name, pic }) => h('div', { class: 'list-row' }, h('button', { onclick: () => studio.openLook(name), title: `Open ${name}` }, pic ? h('img', { src: pic, alt: '', class: 'photo' }) : h('span', { i: 'bookmark' }), h('span', {}, h('b', {}, name))), h('button', { class: 'ico', i: 'trash', title: `Delete ${name}`, onclick: () => studio.deleteLook(name) })))
      : [h('div', { class: 'empty' }, 'You have no saved versions yet.')]));
  }
  $('saved-form').addEventListener('submit', (e) => { e.preventDefault(); const n = $('saved-name').value.trim(); if (!n) return; studio.saveLook(n); e.target.reset(); });
  const pickFile = (accept, fn, multiple = false) => { const i = h('input', { type: 'file', accept, multiple }); i.addEventListener('change', () => { if (i.files.length) fn(i.files); }); i.click(); };
  function showMore() {
    const item = (i, text, fn, key) => h('button', { onclick: () => { pop(null); fn(); back(); } }, h('span', { i }), text, key && h('kbd', {}, key));
    $('more-pop').replaceChildren(item('bookmark', 'Saved versions', () => setTimeout(() => pop('saved-pop'))), item('compare', 'Compare two styles', studio.compare), h('hr'),
      item('hide', 'Hide the controls', () => clean(true), 'H'), item('full', document.fullscreenElement ? 'Leave full screen' : 'Full screen', full, 'F'), item(ctx.soundOn() ? 'sound' : 'mute', ctx.soundOn() ? 'Cat sounds: on' : 'Cat sounds: off', () => ctx.sound(!ctx.soundOn())), h('hr'),
      item('camera', 'Save a photo', photo, 'C'), item('cube', 'Download the 3D model', studio.exportModel), item('save', 'Export my design', studio.exportBackup), item('open', 'Open a design file', () => pickFile('.json', (f) => studio.importBackup(f[0]))), h('hr'),
      item('reset', 'Reset this layout', () => studio.useStyle(studio.style())), item('help', 'Controls', () => help(true), '?'));
  }
  function photo() { studio.photo(); }
  function full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
  function clean(on) { stage.classList.toggle('clean', on); $('show-ui').hidden = !on; if (on) panel(false); }
  function help(on) { $('help').hidden = !on; if (on) $('help-close').focus(); else back(); }
  $('show-ui').addEventListener('click', () => { clean(false); back(); }); $('help-close').addEventListener('click', () => help(false)); $('help').addEventListener('click', (e) => { if (e.target === $('help')) help(false); });
  const KEYS = [['Walk', 'W', 'A', 'S', 'D'], ['Walk to a place', 'click the floor'], ['Look around', 'drag'], ['Walk faster', 'Shift'], ['Open a door or a curtain', 'E', 'or click it'], ['First or third person', 'V'], ['Floor plan', 'P'], ['Flat or 3D plan', 'T'], ['Zoom', 'scroll'], ['Day or evening', 'L'],
    ['Styles', '1', '…', '6'], ['Redesign', 'R'], ['Select a piece', 'click it'], ['Move the selected piece', 'drag it'], ['Turn the selected piece', '[', ']'], ['Remove the selected piece', 'Delete'], ['Undo, redo', 'Ctrl Z', 'Ctrl Y'], ['Pet a cat', 'click it'], ['Name a cat', 'right-click it'], ['Save a photo', 'C'], ['Hide the controls', 'H'], ['Full screen', 'F'], ['Back', 'Esc']];
  $('help-keys').replaceChildren(...KEYS.map(([what, ...keys]) => h('div', {}, what, h('span', {}, keys.map((k) => (/^([A-Z]|\d|Shift|Ctrl .|Esc|Delete|\[|\])$/.test(k) ? h('kbd', {}, k) : k))))));
  $('tip-help').addEventListener('click', () => help(true)); $('t-photo').addEventListener('click', () => { photo(); back(); });

  // ---------- views, light, zoom
  for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => { views.set(b.dataset.mode); back(); });
  $('r-flat').addEventListener('click', () => { views.plan(!views.flat()); back(); }); $('r-light').addEventListener('click', () => { ctx.setEvening(!ctx.evening()); back(); });
  $('r-in').addEventListener('click', () => { views.zoom(2); back(); }); $('r-out').addEventListener('click', () => { views.zoom(-2); back(); }); $('r-reset').addEventListener('click', () => { views.reset(); back(); });
  $('mini-open').addEventListener('click', () => { views.set('plan'); back(); });
  function showView() {
    const plan = views.mode() === 'plan', flat = views.flat(); $('r-flat').hidden = !plan; $('r-flat').textContent = flat ? '3D' : '2D';
    $('tip-text').innerHTML = plan ? (flat ? '<b>Choose a room</b> · drag to move' : '<b>Click</b> to walk · <b>Drag</b> to turn') : '<b>Click the floor</b> to walk · <b>Drag</b> to look';
  }

  // ---------- styles and palettes
  for (const [key, s] of Object.entries(STYLES)) { const i = h('img', { src: `looks/${key}.jpg`, alt: '' }); $('styles').append(h('button', { 'data-style': key, title: s.about || s.name, onclick: () => { studio.useStyle(key); back(); } }, i, h('span', { class: 'check', i: 'check' }), s.name)); }
  for (const box of document.querySelectorAll('[data-palettes]')) for (const [key, p] of Object.entries(PALETTES)) box.append(h('button', { onclick: () => { studio.usePalette(key); } }, h('i', {}, p.dots.map((c) => h('u', { style: `background:${c}` }))), p.name));
  $('s-compare').addEventListener('click', () => studio.compare());
  function showStyle() { for (const b of $('styles').children) b.setAttribute('aria-pressed', b.dataset.style === studio.style()); }

  // ---------- the Redesign panel
  const open = () => !$('side').hidden;
  function panel(on, to = null) {
    if (to) tab = to; $('side').hidden = !on; $('t-redesign').setAttribute('aria-pressed', on);
    if (!on) { if (ctx.picked()) ctx.pick(null); studio.setHanging(false); if (ctx.painting()) ctx.setPainting(false); replacing = false; }
    if (on) showPanel();
  }
  $('t-redesign').addEventListener('click', () => { panel(!open()); if (!open()) back(); }); $('side-close').addEventListener('click', () => { panel(false); back(); });
  $('undo').addEventListener('click', () => studio.undo()); $('redo').addEventListener('click', () => studio.redo());
  $('side-save').addEventListener('click', () => { $('saved-pop').hidden = true; pop('saved-pop'); $('saved-name').focus(); });
  $('side-reset').addEventListener('click', () => studio.useStyle(studio.style()));
  for (const b of $('tabs').children) b.addEventListener('click', () => { tab = b.dataset.tab; replacing = false; if (ctx.picked()) ctx.pick(null); if (tab !== 'art') studio.setHanging(false); if (tab !== 'colours' && ctx.painting()) ctx.setPainting(false); showPanel(); $('side-body').scrollTop = 0; });

  function showPanel() {
    if (!open()) return;
    const m = ctx.picked(), page = m ? 'piece' : tab;
    for (const p of ['piece', 'room', 'furniture', 'art', 'colours']) $(`p-${p}`).hidden = p !== page;
    for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === page);
    $('side-title').textContent = m ? 'Edit piece' : 'Redesign';
    if (page === 'piece') showPiece(m); if (page === 'room') showRoom(); if (page === 'furniture') showFurniture(); if (page === 'art') showArt(); if (page === 'colours') showColours();
  }
  const sec = (title, ...kids) => h('div', { class: 'sec' }, h('span', { class: 'cap' }, title), kids);

  function showRoom() {
    if (follow) room = here() || room;
    const list = studio.pieces().filter((m) => studio.roomOf(m) === room), walls = studio.art().filter((a) => ctx.roomKey(ctx.roomAt(a.x + a.nx * 0.3, a.y + a.ny * 0.3))?.[0] === room);
    $('p-room').replaceChildren(
      h('div', { class: 'row' }, h('select', { 'aria-label': 'Room', onchange: (e) => { room = e.target.value; follow = false; showRoom(); } }, rooms.map(([k, l]) => new Option(l, k, false, k === room))), h('button', { class: 'ico', i: 'steps', title: 'Walk to this room', onclick: () => { walkToRoom(room); follow = true; back(); } })),
      h('select', { 'aria-label': 'Restyle this room', onchange: (e) => { if (e.target.value) studio.restyleRoom(room, e.target.value); } }, new Option('Restyle this room…', ''), Object.entries(STYLES).map(([k, s]) => new Option(s.name, k))),
      h('span', { class: 'cap' }, `In this room (${list.length + walls.length})`),
      ...(list.length || walls.length ? [] : [h('div', { class: 'empty' }, 'There is no loose furniture here.')]),
      ...list.map((m) => h('div', { class: 'list-row' }, h('button', { onclick: () => select(m) }, pieceThumb(m), h('span', {}, h('b', {}, studio.nameOf(m).split(',')[0]), h('small', {}, studio.sizeText(m)))), h('button', { class: 'ico', i: 'trash', title: 'Remove', onclick: () => studio.remove(m) }))),
      ...walls.map((a) => h('div', { class: 'list-row' }, h('button', { onclick: () => { tab = 'art'; studio.choose(a); showPanel(); } }, h('img', { class: 'photo', alt: '', src: studio.urlOf(a.img) }), h('span', {}, h('b', {}, studio.library.get(a.img)?.name || 'Artwork'), h('small', {}, 'On the wall'))), h('button', { class: 'ico', i: 'trash', title: 'Take it down', onclick: () => studio.takeDown(a) }))),
      h('button', { class: 'small', onclick: () => { tab = 'furniture'; showPanel(); } }, 'Add furniture'));
  }
  function select(m) {   // from a list: turn the view towards the piece
    if (views.mode() === 'plan') views.centreOn(m.x, m.y);
    else if (ctx.roomKey(ctx.roomAt(m.x, m.y))?.[0] === here() || Math.hypot(m.x - me.x, m.y - me.y) < 4) me.yaw = Math.atan2(m.y - me.y, m.x - me.x);
    ctx.pick(m);
  }

  const variantCards = (type, used, fn) => Object.entries(CATALOG[type].variants).map(([v, d]) => h('button', { class: 'card', pressed: v === used, onclick: () => fn(v, d) }, variantThumb(type, v, d[2]), h('b', {}, d[0].split(' · ')[0]), d[0].includes(' · ') ? h('small', {}, d[0].split(' · ').slice(1).join(' · ')) : null));
  function ownForm(target) {   // your own sizes, or your own 3D file
    const name = h('input', { placeholder: 'Name', maxLength: 40 }), n = (l) => h('label', {}, l, h('input', { type: 'number', min: 2, max: 400 })), [w, d, z] = [n('Width, cm'), n('Depth, cm'), n('Height, cm')], val = (e) => parseFloat(e.querySelector('input').value) || 0;
    return h('div', { class: 'own' }, name, h('div', { class: 'fields' }, w, d, z), h('div', { class: 'row' },
      h('button', { class: 'small', onclick: async () => { if (!val(w) || !val(d) || !val(z)) return hooks.say('Fill in the three sizes first.', true); const o = { v: 'size', w: val(w), d: val(d), h: val(z), name: name.value.trim() || 'My piece', c: 'Oat' }; if (target) await studio.replace(target, o); else await studio.add('', o); } }, 'Make a block'),
      h('button', { class: 'small', onclick: () => pickFile('.glb', (f) => studio.addFile(target, f[0], { w: val(w), name: name.value.trim() })) }, 'Use a 3D file (.glb)')));
  }
  function showFurniture() {
    $('p-furniture').replaceChildren(h('select', { 'aria-label': 'Kind of furniture', onchange: (e) => { category = e.target.value; showFurniture(); } }, Object.entries(CATALOG).map(([k, c]) => new Option(c.label, k, false, k === category))),
      h('div', { class: 'grid' }, variantCards(category, null, (v, d) => studio.add(category, { v, c: d[2] }))), h('span', { class: 'note' }, 'A click puts the piece in front of you. Drag it to its place.'), sec('Your own piece', ownForm(null)));
  }

  function showPiece(m) {
    const o = studio.choice(m), type = studio.typeOf(m), kind = studio.toneKind(m), colour = studio.colourOf(m), k = Math.round((o?.k || 1) * 100), deg = ((Math.round((m.rot * 180) / Math.PI) % 360) + 360) % 360;
    const dots = kind ? TONES[kind].map(([name, hex]) => h('button', { title: name, 'aria-label': name, style: `background:${hex}`, pressed: name === colour, onclick: () => studio.recolour(m, name) })) : [];
    const range = (label, unit, value, min, max, step, fn) => { const out = h('output', {}, `${value}${unit}`); return h('label', { class: 'slider' }, h('span', { class: 'row' }, label, out), h('input', { type: 'range', min, max, step, value, oninput: (e) => { out.textContent = `${e.target.value}${unit}`; }, onchange: (e) => fn(+e.target.value) })); };
    const arrow = (i, title, dx, dy) => h('button', { class: 'ico', i, title, onclick: () => move(m, dx, dy) });
    $('p-piece').replaceChildren(
      h('div', { class: 'hero' }, pieceThumb(m), h('div', {}, h('b', {}, studio.nameOf(m).split(',')[0]), h('small', {}, labelOf(studio.roomOf(m)) || 'On the floor'), h('small', {}, studio.sizeText(m)))),
      h('div', { class: 'row tight' }, h('button', { class: 'small', onclick: () => studio.duplicate(m) }, 'Duplicate'), h('button', { class: 'small', onclick: () => studio.remove(m) }, 'Remove'), !m.added && o ? h('button', { class: 'small', onclick: () => studio.original(m) }, 'Original') : null),
      kind ? sec('Colour', h('div', { class: 'dots' }, dots), h('label', { class: 'custom' }, 'Own colour ', h('input', { type: 'color', value: /^#/.test(colour) ? colour : studio.tone(kind, colour || TONES[kind][0][0]), onchange: (e) => studio.recolour(m, e.target.value) }))) : null,
      m.wall ? sec('Position on the wall', h('div', { class: 'move' }, h('div', { class: 'pad' }, h('span'), h('button', { class: 'ico', i: 'up', title: 'Higher', onclick: () => studio.nudge(m, 0, 0, 0.05) }), h('span'), h('button', { class: 'ico', i: 'left', title: 'Left', onclick: () => studio.nudge(m, -0.05, 0) }), h('span'), h('button', { class: 'ico', i: 'right', title: 'Right', onclick: () => studio.nudge(m, 0.05, 0) }), h('span'), h('button', { class: 'ico', i: 'down', title: 'Lower', onclick: () => studio.nudge(m, 0, 0, -0.05) }), h('span')),
        h('div', {}, h('span', { class: 'note' }, `The lower side is ${Math.round(m.lift * 100)} cm above the floor. You can also drag the piece over a wall.${type === 'catstep' && studio.reach(m) ? ' The cats cannot get to this step: put a lower one within 70 cm.' : ''}`)))) :
      sec('Position', h('div', { class: 'move' }, h('div', { class: 'pad' }, h('span'), arrow('up', 'Away from you', 0, 1), h('span'), arrow('left', 'Left', -1, 0), h('button', { class: 'ico', i: 'turn', title: 'Turn 15°', onclick: () => turn(m, Math.PI / 12) }), arrow('right', 'Right', 1, 0), h('span'), arrow('down', 'Towards you', 0, -1), h('span')),
        h('div', {}, h('button', { class: 'small', onclick: () => turn(m, Math.PI / 2) }, 'Turn 90°'), h('button', { class: 'small', onclick: () => { views.set('plan'); views.plan(true); views.centreOn(m.x, m.y); hooks.say('Drag the piece to its new place.'); } }, 'Move it on the plan'))), range('Turn', '°', deg, 0, 355, 5, (v) => turn(m, ((v - deg) * Math.PI) / 180))),
      sec('Size', range('Scale', '%', k, 70, 140, 5, (v) => studio.resize(m, v / 100))),
      CATALOG[type] ? sec(`Replace with another ${CATALOG[type].label.toLowerCase()}`, h('div', { class: 'grid' }, variantCards(type, o?.v, (v, d) => studio.replace(m, { v, c: d[2], ...(o?.k && o.k !== 1 ? { k: o.k } : {}) })))) : null,
      h('div', { class: 'sec' }, h('button', { class: 'fold', 'aria-expanded': replacing, onclick: () => { replacing = !replacing; showPiece(m); } }, h('b', {}, 'Use your own piece'), h('span', { i: 'chevron' })), replacing ? ownForm(m) : null));
  }
  function turn(m, by) { if (!ctx.turnPicked(1, by)) hooks.say('There is no space to turn it here.', true); else ctx.pick(m); }
  function move(m, right, away) {   // 5 cm, along the axis of the plan that comes closest to the direction on your screen
    const a = views.mode() === 'plan' ? Math.PI / 2 : me.yaw, q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2), c = Math.round(Math.cos(q)), s = Math.round(Math.sin(q));
    studio.nudge(m, (c * away + s * right) * 0.05, (s * away - c * right) * 0.05);
  }

  const printPic = new Map();
  function printThumb(n) {   // what hangs in one of the two frames over the sofa
    const id = studio.prints()[n]; if (id) return studio.urlOf(id);
    if (!printPic.has(n)) { const img = studio.printMap(n); let u = ''; try { const c = document.createElement('canvas'); c.width = 120; c.height = 160; c.getContext('2d').drawImage(img, 0, 0, 120, 160); u = c.toDataURL('image/jpeg', 0.8); } catch (_) {} printPic.set(n, u); }
    return printPic.get(n);
  }
  function showArt() {
    const a = studio.chosen(), image = studio.image(), next = a || studio.nextArt(), f = studio.library.get(a?.img || image), wide = h('input', { type: 'number', min: 10, max: 250, value: next.w, onchange: (e) => studio.styleArt({ w: +e.target.value || 50 }) });
    const names = { Print_Erasmusbrug: 'Left frame', Print_Euromast: 'Right frame' };
    $('p-art').replaceChildren(...[
      f ? h('div', { class: 'hero' }, h('img', { src: studio.urlOf(f.id), alt: '' }), h('div', {}, h('b', {}, f.name), h('small', {}, `${next.w} × ${Math.round((next.w * f.h) / f.w)} cm`), h('small', {}, a ? 'Drag it on the wall to move it.' : 'Click a wall to hang it.'))) : null,
      f ? h('div', { class: 'fields' }, h('label', {}, 'Width, cm', wide), h('label', {}, 'Frame', h('select', { onchange: (e) => studio.styleArt({ frame: e.target.value }) }, Object.entries(studio.FRAMES).map(([k, v]) => new Option(v[0], k, false, k === next.frame)))), h('label', {}, 'Mount', h('select', { onchange: (e) => studio.styleArt({ mat: e.target.value === '1' }) }, new Option('Yes', '1', false, next.mat), new Option('No', '', false, !next.mat)))) : null,
      f ? h('div', { class: 'row tight' }, a ? h('button', { class: 'small', onclick: () => studio.takeDown(a) }, 'Take it down') : !f.builtin ? h('button', { class: 'small', onclick: () => studio.forgetPicture(f.id) }, 'Delete this picture') : null, h('button', { class: 'small solid', onclick: () => { studio.setHanging(false); back(); } }, 'Done')) : null,
      h('div', { class: f ? 'sec' : 'own' }, h('div', { class: 'row' }, h('span', { class: 'cap' }, 'On the walls'), studio.art().length ? h('button', { class: 'link', onclick: studio.clearWalls }, 'Remove all') : null),
        h('div', { class: 'grid three' }, studio.PRINTS.map((n) => h('button', { class: 'card art', pressed: frameFor === n, title: 'Choose a picture below to change it', onclick: () => { frameFor = frameFor === n ? null : n; showArt(); } }, h('img', { src: printThumb(n), alt: '' }), h('small', {}, names[n]))), studio.art().map((q) => h('button', { class: 'card art', pressed: q === a, onclick: () => studio.choose(q) }, h('img', { src: studio.urlOf(q.img), alt: '' }), h('small', {}, studio.library.get(q.img)?.name || '')))),
        frameFor ? h('div', { class: 'row' }, h('span', { class: 'note' }, `Choose a picture for the ${names[frameFor].toLowerCase()}.`), h('button', { class: 'link', onclick: () => { const n = frameFor; frameFor = null; studio.setPrint(n, null); } }, 'Original')) : null),
      sec('Add artwork', h('label', { class: 'drop' }, 'Upload your own pictures', h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr', onchange: (e) => studio.addFiles([...e.target.files]) })),
        h('div', { class: 'grid three' }, [...studio.library.values()].filter((q) => q.kind === 'image').reverse().map((q) => h('button', { class: 'card art', pressed: q.id === image, onclick: () => { if (frameFor) { const n = frameFor; frameFor = null; studio.setPrint(n, q.id); } else { studio.choose(null, q.id); hooks.say('Click a wall to hang it.'); } } }, h('img', { src: studio.urlOf(q.id), alt: '' }), h('small', {}, q.name))))),
    ].filter(Boolean));
  }
  function showColours() { $('paint-toggle').textContent = ctx.painting() ? 'Click a wall' : 'One wall'; }
  $('paint-room').addEventListener('click', () => { const r = here(), names = ctx.ROOMS.find((q) => q[0] === r)?.[2] || []; for (const n of names) ctx.paintRoom(n, ctx.paintHex()); studio.commit(); hooks.say(`The walls of this room are painted: ${labelOf(r)}.`); });

  // ---------- a click in the 3D view
  hooks.busy = () => ctx.painting() || studio.hanging() || !!ctx.picked();
  hooks.tap = (ndc) => {
    const a = studio.artAt(ndc); if (a) { tab = 'art'; panel(true); studio.choose(a); return; }
    const w = ctx.whatAt(ndc); if (!w) return;
    if (w.kind === 'piece') { ctx.pick(w.piece); if (!open()) panel(true); return; }
    if (ctx.picked()) { ctx.pick(null); return; }   // a click beside the piece ends the selection
    if (w.kind === 'door') ctx.toggleDoor(w.door); else if (w.kind === 'curtain') ctx.toggleDoor(w.curtain);
    else if (w.kind === 'floor' && ctx.roomAt(...w.at)) { if (!ctx.walkTo(...w.at)) hooks.say('You cannot walk there.', true); }
  };

  // ---------- keyboard (walking keys and E are in index.html)
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.matches?.('input, select, textarea')) { if (e.key === 'Escape') e.target.blur?.(); return; }
    if (!$('compare').hidden) return;
    const picked = ctx.picked(), run = { KeyV: () => views.set(views.mode() === 'first' ? 'third' : 'first'), KeyP: () => views.set(views.mode() === 'plan' ? views.walkMode() : 'plan'), KeyT: () => { if (views.mode() !== 'plan') { views.set('plan'); views.plan(false); } else views.plan(!views.flat()); }, KeyR: () => panel(!open()), KeyL: () => ctx.setEvening(!ctx.evening()), KeyC: photo, KeyH: () => clean(!stage.classList.contains('clean')), KeyF: full,
      BracketLeft: () => picked && turn(picked, Math.PI / 12), BracketRight: () => picked && turn(picked, -Math.PI / 12), Delete: () => drop(), Backspace: () => drop(), Escape: () => esc() }[e.code];
    const drop = () => { if (picked) studio.remove(picked); else if (studio.chosen()) studio.takeDown(studio.chosen()); };
    const esc = () => { if (!$('help').hidden) help(false); else if (Object.keys(pops).some((p) => !$(p).hidden)) pop(null); else if (stage.classList.contains('clean')) clean(false); else if (ctx.painting()) ctx.setPainting(false); else if (studio.hanging()) studio.setHanging(false); else if (picked) ctx.pick(null); else if (open()) panel(false); else if (views.mode() === 'plan') views.set(views.walkMode()); };
    if (run) { run(); return; }
    if (e.key === '?') help(true);
    const n = parseInt(e.key, 10), key = Object.keys(STYLES)[n - 1]; if (key) studio.useStyle(key);
  });

  // ---------- keep the screen up to date
  const dirty = new Set();
  hooks.changed = (what) => { if (!dirty.size) queueMicrotask(() => { const d = new Set(dirty); dirty.clear(); refresh(d); }); dirty.add(what); };
  function refresh(d) {
    if (d.has('view')) showView();
    if (d.has('light')) { $('r-light').innerHTML = icon(ctx.evening() ? 'moon' : 'sun'); $('r-light').setAttribute('aria-pressed', ctx.evening()); }
    if (d.has('style')) showStyle(); if (d.has('looks') && !$('saved-pop').hidden) showSaved(); if (d.has('room') && !$('place-pop').hidden) showRooms();
    if (d.has('undo') || d.has('style')) { $('undo').disabled = !studio.undoCount(); $('redo').disabled = !studio.redoCount(); }
    if (d.has('room') && !(tab === 'room' && follow && !ctx.picked())) d.delete('room');
    if (['pick', 'art', 'style', 'undo', 'paint', 'room'].some((k) => d.has(k))) showPanel();
  }
  new ResizeObserver(() => { const w = stage.clientWidth; stage.dataset.w = w < 720 ? 's' : w < 1180 ? 'm' : 'l'; }).observe(stage);
  setInterval(() => { stage.classList.toggle('walking', Math.hypot(me.vx || 0, me.vy || 0) > 0.25 && views.mode() !== 'plan'); }, 180);
  showView(); showStyle(); hooks.changed('undo');
  return { panel, pop, open, tab: (t) => { tab = t; showPanel(); }, thumbsReady: () => thumbChain, help };
}
