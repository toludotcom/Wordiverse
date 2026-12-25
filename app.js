// A small renderer: fills each page's template with its values and updates only what changed.
const look = (path, sc) => path.trim().split('.').reduce((o, k) => (o == null ? undefined : o[k]), sc);
const fill = (s, sc) => { const m = /^\{\{([^}]*)\}\}$/.exec(s); return m ? look(m[1], sc) : s.replace(/\{\{([^}]*)\}\}/g, (_, p) => { const v = look(p, sc); return v == null || v === false ? '' : v; }); };
const HOLE = /\{\{/;
function patchList(parent, tpls, sc) {           // tpls: [[templateNode, scope], ...]
  const kids = parent._k || (parent._k = []);
  tpls.forEach(([t, s], i) => {
    let k = kids[i];
    if (!k || k._t !== t) { const n = make(t); if (k) parent.replaceChild(n, k); else parent.appendChild(n); kids[i] = k = n; }
    patch(k, t, s);
  });
  while (kids.length > tpls.length) kids.pop().remove();
}
function make(t) {
  let n;
  if (t.nodeType === 3) n = document.createTextNode('');
  else if (t.localName.startsWith('sc-')) { n = document.createElement('x-g'); }
  else { n = t.cloneNode(false); for (const a of [...n.attributes]) if (HOLE.test(a.value)) n.removeAttribute(a.name); }
  n._t = t; n._v = {}; return n;
}
const EVENTS = { onclick: 'click', onchange: 'input', onkeydown: 'keydown' };
function patch(n, t, sc) {
  if (t.nodeType === 3) { const v = HOLE.test(t.data) ? String(fill(t.data, sc) ?? '') : t.data; if (n.data !== v) n.data = v; return; }
  if (t.localName === 'sc-part') return patchList(n, kidsOf(document.getElementById('t-' + t.getAttribute('name')).content).map((c) => [c, { ...sc, nav: App.nav() }]));
  if (t.localName === 'sc-if') return patchList(n, fill(t.getAttribute('value'), sc) ? kidsOf(t).map((c) => [c, sc]) : []);
  if (t.localName === 'sc-for') { const as = t.getAttribute('as'), l = fill(t.getAttribute('list'), sc) || []; return patchList(n, l.flatMap((x) => { const s = { ...sc, [as]: x }; return kidsOf(t).map((c) => [c, s]); })); }
  for (const a of t.attributes) {
    if (!HOLE.test(a.value)) continue;
    const v = fill(a.value, sc), ev = EVENTS[a.name];
    if (ev) { if (!n._v[a.name]) n.addEventListener(ev, (e) => n._v[a.name] && n._v[a.name](e)); n._v[a.name] = v; continue; }
    if (a.name === 'value') { if (n.value !== String(v ?? '')) n.value = v ?? ''; continue; }
    if (n._v[a.name] === v) continue;
    n._v[a.name] = v;
    if (v == null) n.removeAttribute(a.name); else n.setAttribute(a.name, String(v));
  }
  patchList(n, kidsOf(t).map((c) => [c, sc]));
}
const kidsOf = (t) => t._kids || (t._kids = [...t.childNodes].filter((c) => c.nodeType === 1 || (c.nodeType === 3 && c.data)));

const Pages = { 'learn': Learn, 'lookup': Lookup, 'test': Test, 'check': Check, 'couldnt-say': CouldntSay, 'diary': Diary, 'resources': Resources, 'setup': Setup, 'plan': Plan, 'next': Next, 'lesson': Lesson, 'today': Today, 'practise': Practise, 'options': Options, 'read': Read, 'record': Record };

// Four colour sets: name, accent, background, light, lines, soft accent.
const THEMES = [
  ['Mist', '#2F5D62', '#E9EEEC', '#F5F8F5', '#C5D0CE', '#8FA5A6'],
  ['Sage', '#4B5D40', '#ECEEE6', '#F8F9F3', '#CDD2C3', '#A3AF96'],
  ['Dusk', '#4A5276', '#EBECF1', '#F7F7FA', '#CBCED9', '#9EA3BA'],
  ['Clay', '#7A4A3E', '#F1ECE8', '#FAF7F4', '#D9CEC8', '#BEA096']];

const App = {
  comp: null, today: null, page: '', arg: '',
  SECTION: { learn: 'Learn', lesson: 'Learn', read: 'Learn', check: 'Learn', practise: 'Practise', 'couldnt-say': 'Practise', test: 'Test', diary: 'Diary', resources: 'Resources', today: 'Today' },
  nav() { const at = this.SECTION[this.page]; return ['Today', 'Learn', 'Practise', 'Test', 'Diary', 'Resources'].map((t) => ({ t, h: '#' + t.toLowerCase(), cur: t === at ? 'page' : undefined, w: t === at ? 600 : 400, c: t === at ? '#1F2B2D' : '#56666A' })); },
  route() {
    let p = location.hash.slice(1) || 'today', set = null;
    if (!location.hash && !Store.get('plan')) p = 'setup';
    if (p === 'scores') { p = 'test'; set = { stage: 4, oh: -1 }; }
    const go = p === 'review', talk = p === 'speak'; if (go || talk) p = 'practise';
    this.arg = ''; if (p.startsWith('lesson-')) { this.arg = p.slice(7); p = 'lesson'; } else if (p.startsWith('read-')) { this.arg = p.slice(5); p = 'read'; }
    this.show(Pages[p] ? p : 'today'); if (set) this.comp.setState(set); if (go && this.comp.due.length) { this.comp.setState({ a: -2, way: 0 }); this.comp.begin(); }
    if (talk) { const a = this.comp.B.findIndex((x) => x[0] === 'Your lessons'); this.comp.setState({ a, b: a < 0 ? -1 : 0, way: 2 }); this.comp.begin(); }
  },
  show(p) {
    const s = document.getElementById('screen'), old = this.comp;
    if (old && old !== this.today && old.componentWillUnmount) old.componentWillUnmount();
    this.page = p; s.textContent = ''; s._k = []; s.scrollTop = 0; scrollTo(0, 0);
    const stamp = JSON.stringify(Store.get('plan')) + Store.today();
    if (p === 'today' && this.today && this.stamp === stamp) { this.comp = this.today; this.comp.state.open = false; }  // the timer carries on
    else { if (p === 'today' && this.today) this.today.componentWillUnmount(); this.comp = new Pages[p](); if (p === 'today') { this.today = this.comp; this.stamp = stamp; } }
    this.draw();
  },
  draw() {
    const s = document.getElementById('screen'), c = this.comp, v = c.renderVals();
    patchList(s, kidsOf(document.getElementById('t-' + this.page).content).map((t) => [t, v]));
    const th = THEMES[(c.state.th ?? (Store.get('me') || {}).th) || 0] || THEMES[0];
    ['--a', '--bg', '--li', '--ln', '--md'].forEach((n, i) => document.documentElement.style.setProperty(n, th[i + 1]));
  }
};
addEventListener('hashchange', () => App.route());
// Clicking the page you're already on takes you back to its start.
document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); App.route(); } });
App.route();
