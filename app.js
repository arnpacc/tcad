import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js?v=8';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js?v=8';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js?v=8';

/* ============================================================
   Data & helpers
   ============================================================ */
const MODELS = window.SCULta_MODELS || [];
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
const faNum = (n) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: 2 });
const pad3 = (n) => String(n).padStart(3, '0');
const esc = (t) => { const d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; };
const escAttr = (t) => esc(t).replace(/"/g, '&quot;');
const norm = (s) => (s || '')
  .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
  .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  .replace(/[\u200c\u200e\u200f\s]+/g, '')
  .toLowerCase();

const MATERIALS = {
  steel: { label: 'فولاد', color: '#8a929b' },
  stainless: { label: 'فولاد زنگ‌نزن', color: '#c9ced4' },
  aluminium: { label: 'آلومینیوم', color: '#b7bec6' },
  brass: { label: 'برنج', color: '#c9a24b' },
  copper: { label: 'مس', color: '#b87333' },
  cast_iron: { label: 'چدن', color: '#5d636b' },
  blackened_steel: { label: 'فولاد سیاه‌شده', color: '#3f444b' },
  zinc: { label: 'فولاد گالوانیزه', color: '#aeb4ba' },
  tinned_copper: { label: 'مس قلع‌اندود', color: '#b9b3a6' },
  red_anodized: { label: 'آلومینیوم آنودایز قرمز', color: '#c8402e' },
  blue_anodized: { label: 'آلومینیوم آنودایز آبی', color: '#2f66a8' },
  gold_anodized: { label: 'آلومینیوم آنودایز طلایی', color: '#c9a13c' },
  bakelite: { label: 'باکلیت', color: '#3a2a20' },
  grey_plastic: { label: 'پلاستیک خاکستری', color: '#8e949a' },
  black_plastic: { label: 'پلاستیک مشکی', color: '#2c3035' },
  white_plastic: { label: 'پلاستیک سفید', color: '#e9e7e1' },
  red_pvc: { label: 'PVC قرمز', color: '#c23b30' },
  blue_plastic: { label: 'پلاستیک آبی', color: '#2f69b3' },
  green_plastic: { label: 'پلاستیک سبز', color: '#2e8b57' },
  yellow_pvc: { label: 'PVC زرد', color: '#d6a51f' },
  orange_plastic: { label: 'پلاستیک نارنجی', color: '#d96b1f' },
};
const materialInfo = (raw) => MATERIALS[raw] || { label: raw || '—', color: '#8b949e' };

const G_MECH = 'قطعات مکانیکی و صنعتی';
const G_ELEC = 'ابزار و تجهیزات برق';
const G_PANEL = 'تابلو برق و اکوسیستم آن';
const GROUP_ORDER = [G_MECH, G_ELEC, G_PANEL];
const GROUP_META = {
  [G_MECH]: { num: '۰۱', short: 'مکانیکی' },
  [G_ELEC]: { num: '۰۲', short: 'ابزار برق' },
  [G_PANEL]: { num: '۰۳', short: 'تابلو برق' },
};

const ICONS = {
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>`,
  ruler: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 15.5 15.5 3.5l5 5-12 12z"/><path d="m7 12 1.6 1.6M10 9l1.6 1.6M13 6l1.6 1.6"/></svg>`,
  box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7 12 12l8.7-5"/><path d="M12 22V12"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r="1.05" fill="currentColor" stroke="none"/></svg>`,
  chevRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`,
  chevLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>`,
  searchOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8.5 8.5 13.5 13.5M13.5 8.5 8.5 13.5"/></svg>`,
};

const els = {
  sidebar: $('#sidebar'), scrim: $('#scrim'), menuBtn: $('#menuBtn'),
  sideScroll: $('#sideScroll'), groups: $('#groupsRoot'), searchPanel: $('#searchPanel'),
  sideMeta: $('#sideMeta'), totalCount: $('#totalCount'),
  search: $('#searchInput'), searchClear: $('#searchClear'), searchCount: $('#searchCount'),
  themeBtn: $('#themeBtn'),
  stage: $('#stage'), workspace: $('#workspace'), viewer: $('#viewer'), stageGhost: $('#stageGhost'), stageIndex: $('#stageIndex'),
  btnSpin: $('#btnSpin'), btnReset: $('#btnReset'), btnFull: $('#btnFull'), btnInfo: $('#btnInfo'),
  viewBtns: $$('.view-btn'),
  capsule: $('#capsule'), inspector: $('#inspector'), inspClose: $('#inspClose'),
  inspDesc: $('#inspDesc'), specIndex: $('#specIndex'), specMatDot: $('#specMatDot'), specMat: $('#specMat'),
  specDims: $('#specDims'), specVol: $('#specVol'), specCat: $('#specCat'), specSlug: $('#specSlug'),
  sheetLink: $('#sheetLink'), sheetLinkImg: $('#sheetLinkImg'), sheetImg: $('#sheetImg'),
  loader: $('#loader'), loadText: $('#loadText'), loadBarFill: $('#loadBarFill'),
  glError: $('#glError'), errorPoster: $('#errorPoster'), retryBtn: $('#retryBtn'),
  filmstrip: $('#filmstrip'),
  titleFa: $('#titleFa'), titleEn: $('#titleEn'), titleCat: $('#titleCat'), poolProgress: $('#poolProgress'),
  metaChips: $('#metaChips'), btnPrev: $('#btnPrev'), btnNext: $('#btnNext'), bottombar: $('.bottombar'), toast: $('#toast'),
};
const bySlug = new Map(MODELS.map((m) => [m.slug, m]));
const SEARCH_INDEX = MODELS.map((m) => norm([m.fa, m.en, m.slug, m.g, m.sub, m.cat, m.desc, materialInfo(m.mat).label].join(' ')));

let renderer = null;
let needsRender = true;
function invalidate() { needsRender = true; ensureLoop(); }

/* ============================================================
   Theme / toast / mobile drawer
   ============================================================ */
const THEME_KEY = 'sculta-viewer-theme';
function applyTheme(t, persist = true) {
  const theme = t === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, theme);
      localStorage.removeItem('sculta-theme');
    } catch (_) {}
  }
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#0e1013' : '#efede8';
  const dark = theme === 'dark';
  els.themeBtn.setAttribute('aria-label', dark ? 'تغییر به تم روشن' : 'تغییر به تم تیره');
  els.themeBtn.title = dark ? 'تم روشن' : 'تم تیره';
  syncSceneTheme();
  invalidate();
}
function syncSceneTheme() {
  if (!ground) return;
  const dark = document.documentElement.dataset.theme === 'dark';
  ground.material.opacity = dark ? 0.34 : 0.2;
  contactBlob.material.opacity = dark ? 0.5 : 0.36;
  invalidate();
}

let toastTimer = null;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  els.toast.style.animation = 'none';
  void els.toast.offsetWidth;
  els.toast.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2500);
}

function openSidebarMobile() {
  els.sidebar.classList.add('open');
  els.scrim.hidden = false;
  els.menuBtn.setAttribute('aria-expanded', 'true');
}
function closeSidebarMobile() {
  if (!els.sidebar.classList.contains('open')) return;
  els.sidebar.classList.remove('open');
  els.menuBtn.setAttribute('aria-expanded', 'false');
  els.scrim.hidden = true;
}
els.scrim.addEventListener('click', closeSidebarMobile);
els.menuBtn.addEventListener('click', () => {
  if (els.sidebar.classList.contains('open')) closeSidebarMobile(); else openSidebarMobile();
});

/* ============================================================
   Global state
   ============================================================ */
const state = {
  pool: MODELS.slice(),
  pos: 0,
  current: null,
  mode: 'library', // 'library' | 'search'
  filter: { group: null, sub: null }, // sub === null means whole group
  openGroup: null,
  groupFilterMemo: new Map(),
  preSearch: null,
};
let inspectorOpen = false;
let initializing = false;

/* ============================================================
   Sidebar: groups, chips, model list
   ============================================================ */
const groupsMap = new Map(); // group -> { all:[], subs:Map<sub, models[]> }
for (const m of MODELS) {
  if (!groupsMap.has(m.g)) groupsMap.set(m.g, { all: [], subs: new Map() });
  const g = groupsMap.get(m.g);
  g.all.push(m);
  if (!g.subs.has(m.sub)) g.subs.set(m.sub, []);
  g.subs.get(m.sub).push(m);
}
const groupEls = new Map(); // group -> { el, head, body, chipsEl, listEl }

function buildSidebar() {
  els.groups.innerHTML = '';
  els.totalCount.textContent = faNum(MODELS.length);
  els.sideMeta.textContent = `${faNum(GROUP_ORDER.length)} دسته · ${faNum(new Set(MODELS.map((m) => m.sub)).size)} زیردسته`;
  for (const gname of GROUP_ORDER) {
    const g = groupsMap.get(gname);
    if (!g) continue;
    const el = document.createElement('section');
    el.className = 'group';
    const head = document.createElement('button');
    head.type = 'button'; head.className = 'group-head';
    head.setAttribute('aria-expanded', 'false');
    head.innerHTML = `<span class="group-num">${GROUP_META[gname]?.num || '—'}</span><span class="group-name">${esc(gname)}</span><span class="g-count">${faNum(g.all.length)}</span><svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
    head.addEventListener('click', () => toggleGroup(gname));
    const body = document.createElement('div');
    body.className = 'group-body';
    const chipsEl = document.createElement('div');
    chipsEl.className = 'chips';
    const listEl = document.createElement('div');
    listEl.className = 'model-list';
    listEl.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.model-item');
      if (!btn) return;
      const m = bySlug.get(btn.dataset.slug);
      if (m) { selectModel(m); closeSidebarMobile(); }
    });
    body.append(chipsEl, listEl);
    el.append(head, body);
    els.groups.appendChild(el);
    groupEls.set(gname, { el, head, body, chipsEl, listEl });
  }
}

function setGroupDomOpen(gname) {
  for (const [name, rec] of groupEls) {
    const open = name === gname;
    rec.el.classList.toggle('open', open);
    rec.head.setAttribute('aria-expanded', String(open));
  }
}

function renderGroupBody(gname) {
  const rec = groupEls.get(gname);
  const g = groupsMap.get(gname);
  if (!rec || !g) return;
  const activeSub = state.mode === 'library' && state.filter.group === gname ? state.filter.sub : undefined;
  const chips = [{ sub: null, label: 'همهٔ دسته', count: g.all.length }, ...Array.from(g.subs, ([sub, arr]) => ({ sub, label: sub, count: arr.length }))];
  rec.chipsEl.innerHTML = chips.map((c) => {
    const active = activeSub !== undefined && activeSub === c.sub;
    return `<button type="button" class="chip${c.sub === null ? ' chip-all' : ''}${active ? ' active' : ''}" data-sub="${escAttr(c.sub === null ? '' : c.sub)}" aria-pressed="${active}"><span>${esc(c.label)}</span><span class="c-n">${faNum(c.count)}</span></button>`;
  }).join('');
  rec.chipsEl.querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sub = btn.dataset.sub === '' ? null : btn.dataset.sub;
      applyFilter(gname, sub, { keepCurrent: true });
      closeSidebarMobile();
    });
  });
  renderGroupList(gname);
}

function renderGroupList(gname) {
  const rec = groupEls.get(gname);
  const g = groupsMap.get(gname);
  if (!rec || !g) return;
  const sub = state.filter.group === gname ? state.filter.sub : null;
  const list = sub === null ? g.all : (g.subs.get(sub) || []);
  const caption = `<div class="list-caption"><span>${sub === null ? 'همهٔ مدل‌های این دسته' : esc(sub)}</span><span class="mono" dir="ltr">${pad3(list.length)} ITEMS</span></div>`;
  rec.listEl.innerHTML = caption + list.map((m) =>
    `<button type="button" class="model-item" data-slug="${escAttr(m.slug)}"><span class="m-idx" dir="ltr">${pad3(m.i)}</span><span class="m-name">${esc(m.fa)}</span></button>`
  ).join('');
}

function toggleGroup(gname) {
  const rec = groupEls.get(gname);
  if (!rec) return;
  if (state.openGroup === gname) {
    state.openGroup = null;
    rec.el.classList.remove('open');
    rec.head.setAttribute('aria-expanded', 'false');
    return;
  }
  let sub;
  if (state.mode === 'library' && state.filter.group === gname) sub = state.filter.sub;
  else if (state.groupFilterMemo.has(gname)) sub = state.groupFilterMemo.get(gname);
  else if (state.current && state.current.g === gname) sub = state.current.sub;
  else sub = null;
  applyFilter(gname, sub, { keepCurrent: true });
}

function applyFilter(group, sub, opts = {}) {
  if (!groupsMap.has(group)) return;
  if (state.mode === 'search') leaveSearchWithoutRestore();
  state.mode = 'library';
  state.filter = { group, sub };
  state.openGroup = group;
  state.groupFilterMemo.set(group, sub);
  els.groups.hidden = false;
  els.searchPanel.hidden = true;
  setGroupDomOpen(group);
  renderGroupBody(group);
  const g = groupsMap.get(group);
  const list = sub === null ? g.all.slice() : (g.subs.get(sub) || []).slice();
  setPool(list, { keepCurrent: opts.keepCurrent !== false });
}

function markSidebarActive(model) {
  $$('.model-item.active').forEach((el) => el.classList.remove('active'));
  if (!model) return;
  const btn = document.querySelector(`.model-item[data-slug="${CSS.escape(model.slug)}"]`);
  if (btn) btn.classList.add('active');
}
function revealSidebarActive(model) {
  markSidebarActive(model);
  if (initializing) return;
  const scope = state.mode === 'search' ? els.searchPanel : (state.openGroup ? groupEls.get(state.openGroup)?.listEl : null);
  if (!scope) return;
  const active = scope.querySelector('.model-item.active');
  if (active) active.scrollIntoView({ block: 'nearest' });
}

/* ============================================================
   Pool / selection / model info
   ============================================================ */
function setPool(list, opts = {}) {
  state.pool = Array.isArray(list) ? list.slice() : [];
  if (opts.keepCurrent && state.current) {
    const idx = state.pool.findIndex((m) => m.slug === state.current.slug);
    if (idx >= 0) {
      state.pos = idx;
      updatePoolUI();
      markSidebarActive(state.current);
      return;
    }
  }
  state.pos = 0;
  if (state.pool.length) selectModel(state.pool[0]);
  else { updatePoolUI(); markSidebarActive(null); }
}

function updatePoolUI() {
  const total = state.pool.length;
  if (!total) els.poolProgress.textContent = 'بدون نتیجه';
  else els.poolProgress.textContent = `مدل ${faNum(state.pos + 1)} از ${faNum(total)}`;
  const disabled = total < 2;
  els.btnPrev.disabled = disabled;
  els.btnNext.disabled = disabled;
  updateFilmstrip();
}

function selectModel(model, opts = {}) {
  if (!model) return;
  const same = !!(state.current && state.current.slug === model.slug);
  state.current = model;
  const idx = state.pool.findIndex((m) => m.slug === model.slug);
  if (idx >= 0) state.pos = idx;
  renderModelInfo(model);
  updatePoolUI();
  revealSidebarActive(model);
  updateDownloadDock(model);
  renderInspector(model);
  if (!same) loadGLB(model);
  if (!opts.skipHash) {
    try { history.replaceState(null, '', '#m=' + encodeURIComponent(model.slug)); } catch (_) {}
  }
  document.title = `${model.fa} | tCAD`;
}

function renderModelInfo(model) {
  const mat = materialInfo(model.mat);
  const size = Array.isArray(model.size) && model.size.length === 3 ? model.size : null;
  const dims = size ? size.map((x) => faNum(x)).join(' × ') : '—';
  const vol = faNum((Number(model.vol) || 0) / 1000);
  els.titleFa.textContent = model.fa;
  els.titleEn.textContent = model.en;
  els.titleCat.textContent = model.sub;
  els.stageGhost.textContent = pad3(model.i);
  els.stageIndex.textContent = `${pad3(model.i)} / ${MODELS.length}`;
  els.metaChips.innerHTML = `
    <span class="meta-chip">${ICONS.ruler}<span>ابعاد</span><b><span dir="ltr">${dims} mm</span></b></span>
    <span class="meta-chip">${ICONS.box}<span>حجم</span><b><span dir="ltr">${vol} cm³</span></b></span>
    <span class="meta-chip"><i class="mat-dot" style="background:${mat.color}" aria-hidden="true"></i><span>متریال</span><b>${esc(mat.label)}</b></span>
    <button type="button" class="meta-chip" id="chipInfo" aria-label="نمایش مشخصات کامل مدل">${ICONS.info}<span>مشخصات کامل</span></button>`;
  const chipInfo = $('#chipInfo', els.metaChips);
  if (chipInfo) chipInfo.addEventListener('click', () => setInspector(true));
  if (camera) applyViewOffset();
}

function renderInspector(model) {
  const mat = materialInfo(model.mat);
  const size = Array.isArray(model.size) && model.size.length === 3 ? model.size : null;
  const dims = size ? size.map((x) => faNum(x)).join(' × ') : '—';
  els.inspDesc.textContent = model.desc || 'قطعهٔ صنعتی پارامتریک ساخته‌شده با موتور اسکالتا.';
  els.specIndex.textContent = `${pad3(model.i)} / ${MODELS.length}`;
  els.specMat.textContent = mat.label;
  els.specMatDot.style.background = mat.color;
  els.specDims.textContent = `${dims} میلی‌متر`;
  els.specVol.innerHTML = `<span dir="ltr">${faNum((Number(model.vol) || 0) / 1000)} cm³</span>`;
  els.specCat.textContent = `${model.sub} · ${GROUP_META[model.g]?.short || model.g}`;
  els.specSlug.textContent = model.slug;
  const png = model.files.png;
  els.sheetLink.href = png;
  els.sheetLinkImg.href = png;
  els.sheetLink.setAttribute('aria-label', `باز کردن برگهٔ فنی ${model.fa} در تب جدید`);
  if (inspectorOpen) ensureInspectorImage(model);
}
function ensureInspectorImage(model) {
  const png = model.files.png;
  if (els.sheetImg.dataset.slug !== model.slug) {
    els.sheetImg.dataset.slug = model.slug;
    els.sheetImg.src = png;
    els.sheetImg.alt = `برگهٔ فنی چهارنما — ${model.fa}`;
  }
}

function setInspector(open) {
  inspectorOpen = !!open;
  els.inspector.classList.toggle('open', inspectorOpen);
  els.inspector.setAttribute('aria-hidden', String(!inspectorOpen));
  if (inspectorOpen) els.inspector.removeAttribute('inert'); else els.inspector.setAttribute('inert', '');
  els.btnInfo.classList.toggle('is-on', inspectorOpen);
  els.btnInfo.setAttribute('aria-expanded', String(inspectorOpen));
  if (inspectorOpen && state.current) ensureInspectorImage(state.current);
  applyViewOffset();
  invalidate();
}

function nav(delta) {
  if (state.pool.length < 2) return;
  state.pos = (state.pos + delta + state.pool.length) % state.pool.length;
  selectModel(state.pool[state.pos]);
}

/* ============================================================
   Download dock
   ============================================================ */
const EXTS = [
  { ext: 'glb', label: 'GLB', primary: true },
  { ext: 'stl', label: 'STL' },
  { ext: 'obj', label: 'OBJ' },
  { ext: '3mf', label: '3MF' },
  { ext: 'step', label: 'STEP' },
  { ext: 'png', label: 'PNG' },
  { ext: 'svg', label: 'SVG' },
  { ext: 'sculta', label: 'SCULTA' },
];
const dlButtons = new Map();
function buildDownloadDock() {
  els.capsule.innerHTML = `<span class="cap-title"><span>دریافت</span><span class="cap-count" dir="ltr">${EXTS.length} FILES</span></span>`;
  for (const e of EXTS) {
    const a = document.createElement('a');
    a.className = 'dl-btn' + (e.primary ? ' primary' : '');
    a.href = '#';
    a.innerHTML = `${ICONS.download}<span>${e.label}</span>`;
    a.setAttribute('aria-label', `دانلود فایل ${e.label}`);
    a.addEventListener('click', (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
      ev.preventDefault();
      if (!a.href || a.getAttribute('href') === '#') return;
      downloadFile(a.href, a.dataset.filename || 'model', e.label);
    });
    els.capsule.appendChild(a);
    dlButtons.set(e.ext, a);
  }
}
function updateDownloadDock(model) {
  for (const e of EXTS) {
    const a = dlButtons.get(e.ext);
    if (!a) continue;
    a.href = model.files[e.ext];
    a.dataset.filename = `${model.slug}.${e.ext}`;
    a.title = `${e.label} — ${model.fa}`;
    a.setAttribute('aria-label', `دانلود فایل ${e.label} — ${model.fa}`);
  }
}
async function fetchExportBlob(url) {
  const useGzip = Boolean(window.TCAD_COMPRESSED_DOWNLOADS) && !/\.(?:png|glb)(?:[?#]|$)/i.test(url);
  const res = await fetch(useGzip ? `${url}.gz` : url);
  if (!res.ok) throw new Error('fetch failed');
  const buf = new Uint8Array(await res.arrayBuffer());
  if (useGzip && buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
    if (typeof DecompressionStream === 'undefined') throw new Error('DecompressionStream unavailable');
    const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    return await new Response(stream).blob();
  }
  return new Blob([buf]);
}
async function downloadFile(url, filename, label) {
  toast(`دانلود ${label} آغاز شد…`);
  try {
    const blob = await fetchExportBlob(url);
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
  } catch (_) {
    if (window.TCAD_COMPRESSED_DOWNLOADS) toast(`دریافت ${label} ناموفق بود`);
    else window.open(url, '_blank', 'noopener');
  }
}

/* ============================================================
   Search
   ============================================================ */
const SUGGESTIONS = ['فلنج', 'یاتاقان', 'تابلو', 'کلید', 'چرخ‌دنده', 'پولی', 'سیم', 'فلکه'];
let searchTimer = null;

function runSearch(raw) {
  const q = norm(raw);
  if (!q) {
    if (state.mode === 'search') exitSearch(true);
    els.searchCount.textContent = '';
    els.searchClear.hidden = true;
    return;
  }
  els.searchClear.hidden = false;
  if (state.mode !== 'search') {
    state.preSearch = {
      pool: state.pool.slice(),
      pos: state.pos,
      filter: { ...state.filter },
      openGroup: state.openGroup,
      groupFilterMemo: new Map(state.groupFilterMemo),
      currentSlug: state.current ? state.current.slug : null,
    };
    state.mode = 'search';
  }
  const matches = [];
  for (let i = 0; i < MODELS.length; i++) if (SEARCH_INDEX[i].includes(q)) matches.push(MODELS[i]);
  els.searchCount.textContent = `${faNum(matches.length)} نتیجه`;
  renderSearchPanel(matches, raw.trim());
  if (matches.length) setPool(matches, { keepCurrent: true });
  else { state.pool = []; state.pos = 0; updatePoolUI(); markSidebarActive(null); }
}

function renderSearchPanel(matches, query) {
  els.groups.hidden = true;
  els.searchPanel.hidden = false;
  if (!matches.length) {
    els.searchPanel.innerHTML = `
      <div class="sp-empty">
        ${ICONS.searchOff}
        <strong>مدلی پیدا نشد</strong>
        <p>برای «${esc(query)}» نتیجه‌ای نبود. عبارت دیگری را امتحان کنید یا از پیشنهادها انتخاب کنید.</p>
        <div class="sp-suggest">${SUGGESTIONS.map((s) => `<button type="button" data-q="${escAttr(s)}">${esc(s)}</button>`).join('')}</div>
      </div>`;
    return;
  }
  const rows = matches.map((m) =>
    `<button type="button" class="model-item search-item" data-slug="${escAttr(m.slug)}"><span class="m-idx" dir="ltr">${pad3(m.i)}</span><span class="m-name">${esc(m.fa)}<small>${esc(m.sub)} · ${esc(GROUP_META[m.g]?.short || m.g)}</small></span></button>`
  ).join('');
  els.searchPanel.innerHTML = `<div class="sp-head"><h2>نتایج جستجو</h2><span>${faNum(matches.length)} مدل برای «${esc(query)}»</span></div><div class="model-list" style="border-top:0;margin-top:0;padding-top:0">${rows}</div>`;
}

els.searchPanel.addEventListener('click', (ev) => {
  const suggest = ev.target.closest('[data-q]');
  if (suggest) {
    els.search.value = suggest.dataset.q;
    els.searchClear.hidden = false;
    clearTimeout(searchTimer);
    runSearch(els.search.value);
    els.search.focus();
    return;
  }
  const btn = ev.target.closest('.model-item');
  if (!btn) return;
  const m = bySlug.get(btn.dataset.slug);
  if (m) { selectModel(m); closeSidebarMobile(); }
});

function exitSearch(restore) {
  if (state.mode !== 'search') return;
  const snap = state.preSearch;
  state.preSearch = null;
  state.mode = 'library';
  els.searchCount.textContent = '';
  els.searchClear.hidden = true;
  els.searchPanel.hidden = true;
  els.searchPanel.innerHTML = '';
  els.groups.hidden = false;
  if (!snap || !restore) return;
  state.filter = { ...snap.filter };
  state.groupFilterMemo = new Map(snap.groupFilterMemo);
  state.openGroup = snap.openGroup;
  if (state.openGroup && groupEls.has(state.openGroup)) {
    setGroupDomOpen(state.openGroup);
    renderGroupBody(state.openGroup);
  } else {
    for (const rec of groupEls.values()) {
      rec.el.classList.remove('open');
      rec.head.setAttribute('aria-expanded', 'false');
    }
  }
  state.pool = snap.pool.slice();
  state.pos = snap.pos;
  const cur = (snap.currentSlug && bySlug.get(snap.currentSlug)) || state.pool[0] || null;
  if (cur) {
    const idx = state.pool.findIndex((m) => m.slug === cur.slug);
    if (idx >= 0) state.pos = idx;
    selectModel(cur);
  } else updatePoolUI();
}
function leaveSearchWithoutRestore() {
  state.preSearch = null;
  state.mode = 'library';
  els.searchCount.textContent = '';
  els.searchClear.hidden = true;
  els.searchPanel.hidden = true;
  els.searchPanel.innerHTML = '';
  els.groups.hidden = false;
  if (els.search.value) els.search.value = '';
}

els.search.addEventListener('input', () => {
  const raw = els.search.value;
  els.searchClear.hidden = !raw.trim();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => runSearch(raw), 130);
});
els.search.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    clearTimeout(searchTimer);
    runSearch(els.search.value);
    els.search.blur();
    closeSidebarMobile();
  }
});
els.searchClear.addEventListener('click', () => {
  clearTimeout(searchTimer);
  els.search.value = '';
  if (state.mode === 'search') exitSearch(true);
  els.searchClear.hidden = true;
  els.searchCount.textContent = '';
  els.search.focus();
});

/* ============================================================
   Filmstrip
   ============================================================ */
function updateFilmstrip() {
  const total = state.pool.length;
  if (total < 2) { els.filmstrip.hidden = true; els.filmstrip.innerHTML = ''; return; }
  const railH = els.filmstrip.clientHeight || window.innerHeight;
  const half = railH >= 760 ? 4 : railH >= 520 ? 3 : 2;
  const size = half * 2 + 1;
  let start = Math.max(0, state.pos - half);
  const end = Math.min(total, start + size);
  start = Math.max(0, end - size);
  let items = '';
  for (let i = start; i < end; i++) {
    const m = state.pool[i];
    const active = i === state.pos;
    items += `<button type="button" class="film-item${active ? ' active' : ''}" data-idx="${i}" aria-label="مدل ${pad3(m.i)}: ${escAttr(m.fa)}"${active ? ' aria-current="true"' : ''}><span class="film-thumb" style="background-image:url('${m.files.png}')"></span><span class="film-idx" dir="ltr">${pad3(m.i)}</span></button>`;
  }
  els.filmstrip.hidden = false;
  els.filmstrip.innerHTML = `<button type="button" class="film-arrow" data-film-step="-1" aria-label="مدل قبلی در این دسته">${ICONS.chevRight}</button><div class="film-items">${items}</div><button type="button" class="film-arrow" data-film-step="1" aria-label="مدل بعدی در این دسته">${ICONS.chevLeft}</button>`;
}
els.filmstrip.addEventListener('click', (ev) => {
  const item = ev.target.closest('.film-item');
  if (item) {
    const m = state.pool[Number(item.dataset.idx)];
    if (m) selectModel(m);
    return;
  }
  const step = ev.target.closest('[data-film-step]');
  if (step) nav(Number(step.dataset.filmStep));
});

/* ============================================================
   Three.js scene
   ============================================================ */
let scene = null, camera = null, controls = null;
let keyLight = null, rimLight = null, fillLight = null, hemiLight = null, ambientLight = null;
let ground = null, contactBlob = null;
let currentGroup = null, fitInfo = null, camAnim = null;
let gltfLoader = null, threeAvailable = true;
let loopRunning = false, sceneInView = true, lastLoadedSlug = null, lastFrameTs = 0;
const bufferCache = new Map();
const pendingFetches = new Map();
const MAX_CACHE = 8;
let loadToken = 0, activeAbort = null, loaderDelayTimer = null, loadTimeout = null, prefetchTimer = null;

const motionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionMQ.matches;
const VIEW_DIRS = {
  iso: new THREE.Vector3(0.86, 0.56, 1.18).normalize(),
  front: new THREE.Vector3(0, 0.08, 1).normalize(),
  top: new THREE.Vector3(0, 1, 0.001).normalize(),
  side: new THREE.Vector3(1, 0.1, 0).normalize(),
};

function makeContactTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
  g.addColorStop(0, 'rgba(0,0,0,.58)');
  g.addColorStop(0.42, 'rgba(0,0,0,.3)');
  g.addColorStop(0.72, 'rgba(0,0,0,.1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function initThree() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(1, 1, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  els.viewer.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'نمایشگر تعاملی مدل سه‌بعدی. برای چرخاندن بکشید، برای بزرگ‌نمایی اسکرول کنید و با دابل‌کلیک نما را بازنشانی کنید.');
  renderer.domElement.addEventListener('dblclick', () => resetView());

  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(renderer), 0.035);
  scene.environment = envRT.texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.9;
  pmrem.dispose();

  camera = new THREE.PerspectiveCamera(38, 1, 0.01, 1000);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.085;
  controls.rotateSpeed = 0.85;
  controls.zoomSpeed = 0.9;
  controls.panSpeed = 0.7;
  controls.autoRotateSpeed = 1.8;
  controls.addEventListener('start', () => {
    cancelCamAnim();
  });
  controls.addEventListener('change', invalidate);

  keyLight = new THREE.DirectionalLight(0xfffbf4, 1.9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.bias = -0.0002;
  keyLight.shadow.normalBias = 0.0005;
  scene.add(keyLight, keyLight.target);
  rimLight = new THREE.DirectionalLight(0xeef4ff, 1.05);
  scene.add(rimLight, rimLight.target);
  fillLight = new THREE.DirectionalLight(0xfff4e8, 0.55);
  scene.add(fillLight, fillLight.target);
  hemiLight = new THREE.HemisphereLight(0xffffff, 0xb6afa4, 0.5);
  scene.add(hemiLight);
  ambientLight = new THREE.AmbientLight(0xffffff, 0.18);
  scene.add(ambientLight);

  ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShadowMaterial({ opacity: 0.2, depthWrite: false })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = 0;
  scene.add(ground);

  contactBlob = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: makeContactTexture(), transparent: true, opacity: 0.36, depthWrite: false, toneMapped: false })
  );
  contactBlob.rotation.x = -Math.PI / 2;
  contactBlob.renderOrder = 1;
  scene.add(contactBlob);

  gltfLoader = new GLTFLoader();
  new ResizeObserver(resize).observe(els.stage);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', updateLoopState);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      sceneInView = entries[0]?.isIntersecting ?? true;
      updateLoopState();
    }, { threshold: 0.01 }).observe(els.stage);
  }
  resize();
  document.fonts?.ready?.then(() => resize());
  window.addEventListener('load', () => resize(), { once: true });
  setSpin(!reducedMotion);
  ensureLoop();
}

function applyViewOffset() {
  if (!camera || !renderer) return;
  const w = els.stage.clientWidth;
  const h = els.stage.clientHeight;
  if (!w || !h) return;
  const barH = els.bottombar ? els.bottombar.offsetHeight : 0;
  if (els.workspace) els.workspace.style.setProperty('--bar-h', (barH || 120) + 'px');
  let ox = 0, oy = 0;
  if (window.innerWidth > 760) {
    if (barH) oy = Math.round((barH + 10) * 0.44);
    if (inspectorOpen) {
      const inspW = els.inspector.offsetWidth || 338;
      ox = Math.round((inspW + 16) / 2);
    }
  }
  if (ox || oy) camera.setViewOffset(w, h, ox, oy, w, h);
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
function resize() {
  if (!renderer || !camera) return;
  const w = els.stage.clientWidth;
  const h = els.stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  applyViewOffset();
  camera.updateProjectionMatrix();
  invalidate();
}

const _rigRight = new THREE.Vector3(), _rigUp = new THREE.Vector3(), _rigBack = new THREE.Vector3(), _rigDir = new THREE.Vector3();
function updateLightRig() {
  if (!fitInfo || !camera || !keyLight || !fillLight || !rimLight) return;
  const { center, radius } = fitInfo;
  camera.updateMatrixWorld();
  const e = camera.matrixWorld.elements;
  _rigRight.set(e[0], e[1], e[2]).normalize();
  _rigUp.set(e[4], e[5], e[6]).normalize();
  _rigBack.set(e[8], e[9], e[10]).normalize();
  const place = (light, rx, uy, bz, dist) => {
    _rigDir.set(0, 0, 0)
      .addScaledVector(_rigRight, rx)
      .addScaledVector(_rigUp, uy)
      .addScaledVector(_rigBack, bz)
      .normalize();
    light.position.copy(center).addScaledVector(_rigDir, radius * dist);
    light.target.position.copy(center);
    light.target.updateMatrixWorld();
  };
  // Camera-relative studio rig: key upper-right-front, fill left-front, rim behind.
  place(keyLight, 0.62, 0.72, 0.78, 5);
  place(fillLight, -0.85, 0.16, 0.66, 4.2);
  place(rimLight, -0.35, 0.58, -0.92, 5);
}

function fitCamera(object) {
  if (!object || !camera || !controls) return;
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) return;
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const center = sphere.center.clone();
  const radius = Math.max(sphere.radius, 0.001);
  const halfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
  const aspect = camera.aspect || 1;
  const halfMin = Math.min(halfFov, Math.atan(Math.tan(halfFov) * aspect));
  // Extra pull-back keeps the whole part comfortably in frame, clear of the
  // in-stage info dock and toolbar at every viewport size.
  const dist = (radius / Math.sin(halfMin)) * 1.5;
  const dir = VIEW_DIRS.iso.clone();
  camera.position.copy(center).addScaledVector(dir, dist);
  camera.near = Math.max(dist / 250, 0.0005);
  camera.far = dist * 80;
  camera.updateProjectionMatrix();
  controls.target.copy(center);
  controls.minDistance = radius * 0.6;
  controls.maxDistance = radius * 14;
  controls.update();
  fitInfo = { center, radius, dist };
  updateLightRig();

  const sc = keyLight.shadow.camera;
  sc.left = -radius * 2;
  sc.right = radius * 2;
  sc.top = radius * 2;
  sc.bottom = -radius * 2;
  sc.near = radius * 0.5;
  sc.far = radius * 11;
  sc.updateProjectionMatrix();
  keyLight.shadow.normalBias = Math.max(radius * 0.0015, 0.0002);

  const gy = box.min.y - radius * 0.004;
  ground.position.set(center.x, gy, center.z);
  ground.scale.setScalar(radius * 14);
  contactBlob.position.set(center.x, gy + radius * 0.005, center.z);
  const sx = Math.max(box.max.x - box.min.x, radius * 0.7) * 1.65;
  const sz = Math.max(box.max.z - box.min.z, radius * 0.7) * 1.65;
  contactBlob.scale.set(sx, sz, 1);
  syncSceneTheme();
  setActiveView(controls.autoRotate ? null : 'iso');
  invalidate();
}

function setActiveView(view) {
  for (const btn of els.viewBtns) {
    const on = btn.dataset.view === view;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
  }
}
function cancelCamAnim() {
  if (!camAnim) return;
  camAnim = null;
  setActiveView(null);
}
function setView(view) {
  if (!fitInfo || !camera || !controls) return;
  if (controls.autoRotate) setSpin(false);
  const dir = VIEW_DIRS[view] || VIEW_DIRS.iso;
  const toPos = fitInfo.center.clone().addScaledVector(dir, fitInfo.dist);
  if (reducedMotion) {
    camera.position.copy(toPos);
    controls.target.copy(fitInfo.center);
    controls.update();
    setActiveView(view);
    invalidate();
    return;
  }
  camAnim = {
    t0: performance.now(), dur: 520,
    fromPos: camera.position.clone(), toPos,
    fromTarget: controls.target.clone(), toTarget: fitInfo.center.clone(),
    view,
  };
  setActiveView(null);
  ensureLoop();
}
function updateCamAnim(now) {
  if (!camAnim) return false;
  const p = Math.min(1, (now - camAnim.t0) / camAnim.dur);
  const e = 1 - Math.pow(1 - p, 3);
  camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
  controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, e);
  invalidate();
  if (p >= 1) {
    const v = camAnim.view;
    camAnim = null;
    setActiveView(v);
  }
  return true;
}
function resetView() { setView('iso'); }

function setSpin(on, force = false) {
  if (!controls) return;
  const allow = !!on && (!reducedMotion || force);
  controls.autoRotate = allow;
  els.btnSpin.classList.toggle('is-on', allow);
  els.btnSpin.setAttribute('aria-pressed', String(allow));
  if (allow) {
    cancelCamAnim();
    setActiveView(null);
    stopLoop();
  }
  invalidate();
  ensureLoop();
}

function renderFrame(now) {
  if (!renderer) return;
  const ts = now || performance.now();
  const dt = lastFrameTs ? Math.min((ts - lastFrameTs) / 1000, 0.1) : 1 / 60;
  lastFrameTs = ts;
  const animating = updateCamAnim(ts);
  const changed = controls.update(dt);
  if (animating || changed) updateLightRig();
  const active = !!controls.autoRotate;
  if (needsRender || animating || changed || active) {
    renderer.render(scene, camera);
    needsRender = false;
  }
  if (!animating && !active && !changed && !needsRender) stopLoop();
}
function ensureLoop() {
  if (!renderer || loopRunning || document.hidden || !sceneInView) return;
  loopRunning = true;
  lastFrameTs = 0;
  renderer.setAnimationLoop(renderFrame);
}
function stopLoop() {
  if (!renderer) return;
  loopRunning = false;
  lastFrameTs = 0;
  renderer.setAnimationLoop(null);
}
function updateLoopState() {
  if (!renderer) return;
  if (document.hidden || !sceneInView) stopLoop(); else ensureLoop();
}

/* ============================================================
   GLB loading (buffered, cached, abortable)
   ============================================================ */
function touchCache(url, buffer) {
  if (bufferCache.has(url)) bufferCache.delete(url);
  bufferCache.set(url, buffer);
  while (bufferCache.size > MAX_CACHE) bufferCache.delete(bufferCache.keys().next().value);
}
async function fetchBuffer(url, opts = {}) {
  if (bufferCache.has(url)) {
    const buf = bufferCache.get(url);
    touchCache(url, buf);
    opts.onProgress?.(1);
    return buf;
  }
  if (pendingFetches.has(url)) {
    const buf = await pendingFetches.get(url);
    opts.onProgress?.(1);
    return buf;
  }
  const task = (async () => {
    const res = await fetch(url, { signal: opts.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const total = Number(res.headers.get('content-length')) || 0;
    if (!res.body || !res.body.getReader) {
      const buf = await res.arrayBuffer();
      touchCache(url, buf);
      return buf;
    }
    const reader = res.body.getReader();
    const chunks = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.length;
      if (total) opts.onProgress?.(Math.min(1, loaded / total));
    }
    const out = new Uint8Array(loaded);
    let off = 0;
    for (const chunk of chunks) { out.set(chunk, off); off += chunk.length; }
    touchCache(url, out.buffer);
    return out.buffer;
  })();
  pendingFetches.set(url, task);
  try { return await task; } finally { pendingFetches.delete(url); }
}
function schedulePrefetch() {
  clearTimeout(prefetchTimer);
  prefetchTimer = setTimeout(() => {
    if (!state.pool.length) return;
    for (const d of [1, -1]) {
      const m = state.pool[state.pos + d];
      if (!m) continue;
      const url = m.files.glb;
      if (!bufferCache.has(url) && !pendingFetches.has(url)) fetchBuffer(url).catch(() => {});
    }
  }, 420);
}
function hideLoader() {
  clearTimeout(loaderDelayTimer);
  els.loader.hidden = true;
  els.loadBarFill.style.width = '0%';
}
function showLoadError(model) {
  clearTimeout(loaderDelayTimer);
  clearTimeout(loadTimeout);
  els.loader.hidden = true;
  els.stage.setAttribute('aria-busy', 'false');
  els.errorPoster.src = model.files.png;
  els.errorPoster.hidden = false;
  els.glError.hidden = false;
  invalidate();
}
function disposeGroup(group) {
  group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mat of mats) {
        for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap']) {
          const tex = mat[key];
          if (tex && tex.dispose) tex.dispose();
        }
        mat.dispose();
      }
    }
  });
}
function onModelLoaded(gltf, model) {
  clearTimeout(loaderDelayTimer);
  clearTimeout(loadTimeout);
  activeAbort = null;
  if (currentGroup) {
    scene.remove(currentGroup);
    disposeGroup(currentGroup);
  }
  currentGroup = gltf.scene;
  currentGroup.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mat of mats) {
        if (mat && 'envMapIntensity' in mat) mat.envMapIntensity = 1.0;
      }
    }
  });
  scene.add(currentGroup);
  fitCamera(currentGroup);
  controls.update();
  renderer.render(scene, camera);
  needsRender = false;
  els.loader.hidden = true;
  els.glError.hidden = true;
  els.errorPoster.hidden = true;
  els.stage.classList.add('has-model');
  els.stage.setAttribute('aria-busy', 'false');
  lastLoadedSlug = model.slug;
  invalidate();
  ensureLoop();
  schedulePrefetch();
}
function loadGLB(model) {
  if (!threeAvailable || !renderer || !model) return;
  const token = ++loadToken;
  if (activeAbort) { try { activeAbort.abort(); } catch (_) {} activeAbort = null; }
  hideLoader();
  clearTimeout(loadTimeout);
  els.glError.hidden = true;
  els.errorPoster.hidden = true;
  els.stage.setAttribute('aria-busy', 'true');
  els.loadText.textContent = `بارگذاری «${model.fa}»…`;
  loaderDelayTimer = setTimeout(() => {
    if (token !== loadToken) return;
    els.loader.hidden = false;
    els.loadBarFill.style.width = '4%';
  }, 130);
  loadTimeout = setTimeout(() => {
    if (token === loadToken) showLoadError(model);
  }, 22000);
  const ctrl = new AbortController();
  activeAbort = ctrl;
  fetchBuffer(model.files.glb, {
    signal: ctrl.signal,
    onProgress: (p) => {
      if (token !== loadToken) return;
      const pct = Math.max(4, Math.round(p * 100));
      els.loadBarFill.style.width = pct + '%';
      if (!els.loader.hidden) els.loadText.textContent = `بارگذاری «${model.fa}»… ${faNum(pct)}٪`;
    },
  }).then((buffer) => {
    if (token !== loadToken) return;
    gltfLoader.parse(buffer, '', (gltf) => {
      if (token !== loadToken) { disposeGroup(gltf.scene); return; }
      onModelLoaded(gltf, model);
    }, (err) => {
      if (token !== loadToken) return;
      console.warn('GLB parse failed:', err);
      showLoadError(model);
    });
  }).catch((err) => {
    if (token !== loadToken) return;
    if (err && err.name === 'AbortError') return;
    console.warn('GLB load failed:', err);
    showLoadError(model);
  });
}

/* ============================================================
   UI bindings / keyboard
   ============================================================ */
function toggleFullscreen() {
  if (document.fullscreenElement === els.workspace) {
    document.exitFullscreen?.().catch(() => {});
  } else {
    els.workspace.requestFullscreen?.().catch(() => toast('ورود به تمام‌صفحه ممکن نشد'));
  }
}
function bindUI() {
  els.themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });
  els.btnSpin.addEventListener('click', () => {
    setSpin(!controls?.autoRotate, true);
  });
  els.btnReset.addEventListener('click', resetView);
  els.btnFull.addEventListener('click', toggleFullscreen);
  els.btnInfo.addEventListener('click', () => setInspector(!inspectorOpen));
  els.inspClose.addEventListener('click', () => { setInspector(false); els.btnInfo.focus(); });
  els.btnPrev.addEventListener('click', () => nav(-1));
  els.btnNext.addEventListener('click', () => nav(1));
  els.retryBtn.addEventListener('click', () => { if (state.current) loadGLB(state.current); });
  for (const btn of els.viewBtns) btn.addEventListener('click', () => setView(btn.dataset.view));
  document.addEventListener('fullscreenchange', () => {
    const on = document.fullscreenElement === els.workspace;
    els.btnFull.classList.toggle('is-frame', on);
    els.btnFull.setAttribute('aria-pressed', String(on));
    els.btnFull.setAttribute('aria-label', on ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه');
    els.btnFull.dataset.tip = on ? 'خروج (F)' : 'تمام‌صفحه (F)';
    requestAnimationFrame(resize);
    invalidate();
  });
  motionMQ.addEventListener?.('change', (e) => {
    reducedMotion = e.matches;
    if (reducedMotion && controls?.autoRotate) setSpin(false);
  });
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    const tag = (t && t.tagName ? t.tagName : '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || !!(t && t.isContentEditable);
    const mod = e.ctrlKey || e.metaKey || e.altKey;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault(); els.search.focus(); els.search.select(); return;
    }
    if (e.key === 'Escape') {
      if (inspectorOpen) { setInspector(false); els.btnInfo.focus(); e.preventDefault(); return; }
      if (state.mode === 'search' || els.search.value) {
        clearTimeout(searchTimer); els.search.value = '';
        if (state.mode === 'search') exitSearch(true);
        els.searchClear.hidden = true; els.searchCount.textContent = '';
        els.search.blur(); e.preventDefault(); return;
      }
      if (els.sidebar.classList.contains('open')) { closeSidebarMobile(); return; }
      if (document.fullscreenElement) { document.exitFullscreen?.(); return; }
      return;
    }
    if (typing || mod) return;
    if (e.key === '/') { e.preventDefault(); els.search.focus(); els.search.select(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); nav(1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); nav(-1); }
    else if (e.key === 'r' || e.key === 'R') { resetView(); }
    else if (e.key === 'f' || e.key === 'F') { toggleFullscreen(); }
    else if (e.key === 'i' || e.key === 'I') { setInspector(!inspectorOpen); }
    else if (e.key === 'Home' && state.pool.length) { state.pos = 0; selectModel(state.pool[0]); }
    else if (e.key === 'End' && state.pool.length) { state.pos = state.pool.length - 1; selectModel(state.pool[state.pos]); }
  });
  let filmTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(filmTimer);
    filmTimer = setTimeout(updateFilmstrip, 160);
  });
}

/* ============================================================
   Boot
   ============================================================ */
function initSelection(initial) {
  initializing = true;
  state.mode = 'library';
  state.filter = { group: initial.g, sub: initial.sub };
  state.openGroup = initial.g;
  state.groupFilterMemo.set(initial.g, initial.sub);
  els.groups.hidden = false;
  els.searchPanel.hidden = true;
  setGroupDomOpen(initial.g);
  renderGroupBody(initial.g);
  const g = groupsMap.get(initial.g);
  state.pool = (g.subs.get(initial.sub) || g.all).slice();
  state.pos = Math.max(0, state.pool.findIndex((m) => m.slug === initial.slug));
  selectModel(initial);
  initializing = false;
}

if (!MODELS.length) {
  window.__scultaReady = true;
  clearTimeout(window.__scultaBootTimer);
  els.loader.hidden = false;
  els.loadText.textContent = 'دیتای مدل‌ها (data.js) پیدا نشد. صفحه را از داخل پوشه industrial_store با سرور محلی باز کنید: python serve.py';
  els.loadBarFill.style.width = '100%';
  const sp = els.loader.querySelector('.spinner');
  if (sp) sp.style.display = 'none';
  throw new Error('SCULTA_MODELS empty - data.js not loaded');
}

buildSidebar();
buildDownloadDock();
bindUI();
applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light', false);
try {
  initThree();
} catch (err) {
  threeAvailable = false;
  console.error('WebGL initialisation failed:', err);
  els.glError.hidden = false;
  els.errorPoster.hidden = true;
  els.retryBtn.hidden = true;
  const p = els.glError.querySelector('p');
  if (p) p.textContent = 'نمایش سه‌بعدی در این مرورگر ممکن نشد؛ اما جستجو و دانلود همهٔ فایل‌ها فعال است.';
}

let initial = null;
{
  const hash = location.hash.match(/#m=([^&]+)/);
  if (hash) {
    try { initial = bySlug.get(decodeURIComponent(hash[1])) || null; } catch (_) { initial = null; }
  }
  if (!initial) initial = bySlug.get('panel_assembled_kit_residential') || MODELS[0];
}
initSelection(initial);
window.__scultaReady = true;
clearTimeout(window.__scultaBootTimer);
