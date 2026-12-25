// Everything you save lives in this browser, under names that start with "wordiverse-".
const Store = {
  get(k) { try { return JSON.parse(localStorage.getItem('wordiverse-' + k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('wordiverse-' + k, JSON.stringify(v)); } catch (e) {} },
  KEYS: ['me', 'plan', 'day', 'gaps', 'links', 'scores', 'review', 'log'],
  all() { const o = { wordiverse: 1 }; this.KEYS.forEach((k) => { o[k] = this.get(k); }); return o; },
  restore(o) { if (!o || o.wordiverse !== 1) return 0; this.KEYS.forEach((k) => { if (o[k] != null) this.set(k, o[k]); }); return 1; },
  clear() { try { this.KEYS.forEach((k) => localStorage.removeItem('wordiverse-' + k)); } catch (e) {} },
  today() { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); },
  // One record per day. After a gap it notes how many days, so Today can say welcome back.
  day() { const x = this.get('day'), t = this.today(); if (x && x.d === t && x.v === 2) return x; const gap = x ? t - x.d : 0, n = { v: 2, d: t, done: [], left: {}, alt: [0, 0, 0, 0, 0, 0], ten: false, wb: gap > 1 ? gap : 0 }; this.set('day', n); return n; }
};

// Anything you get wrong comes back tomorrow, then after 3, 7, 16 and 35 days, until it sticks.
const Review = {
  GAPS: [1, 3, 7, 16, 35],
  key: (x) => x[0] + '|' + x[2][0],
  all() { return Store.get('review') || {}; },
  miss(x) { const r = this.all(); r[this.key(x)] = { x: x.slice(0, 5), n: 0, d: Store.today() + 1 }; Store.set('review', r); },
  hit(x) { const r = this.all(), k = this.key(x), e = r[k]; if (!e || e.d > Store.today()) return; e.n += 1; if (e.n >= this.GAPS.length) delete r[k]; else e.d = Store.today() + this.GAPS[e.n]; Store.set('review', r); },
  due() { const t = Store.today(); return Object.values(this.all()).filter((e) => e.d <= t).map((e) => e.x); }
};

// Seconds studied, one number per day. No streaks: a missed day is just a gap.
const Log = {
  all() { return Store.get('log') || {}; },
  add(n) { const l = this.all(), t = Store.today(); l[t] = Math.max(0, (l[t] || 0) + n); Store.set('log', l); },
  on(d) { return this.all()[d] || 0; },
  say(n) { const m = Math.round(n / 60), h = Math.floor(m / 60), r = m % 60, u = (x, w) => x + ' ' + w + (x === 1 ? '' : 's'); return h ? u(h, 'hour') + (r ? ' ' + u(r, 'minute') : '') : u(m, 'minute'); }
};

class DCLogic {
  constructor(props) { this.props = props || {}; this.state = {}; }
  setState(x) { this.state = { ...this.state, ...(typeof x === 'function' ? x(this.state) : x) }; if (App.comp === this) App.draw(); }
}

// What every page shares: the plan maker, and the two kinds of option button.
class Page extends DCLogic {
  pill(n, on, go) { return { n, on, go, fg: on ? 'var(--a)' : '#56666A', bd: on ? 'var(--a)' : 'transparent' }; }
  opt(n, d, on, go) { return { n, d, on, go, w: on ? 600 : 500, bd: on ? 'var(--a)' : '#7C8C8E', dot: on ? 'var(--a)' : 'transparent' }; }
  mix(l) { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
  load() { return { level: 0, aims: ['talk'], weeks: 12, mins: 60, done: [], from: 0, at: 1, kind: 'start', ...(Store.get('plan') || {}) }; }
  store(p) { Store.set('plan', p); }
  // The lessons you've reached so far, as something to practise and test.
  lessonArea() { const p = this.load(), now = p.from + p.at, ids = p.done.concat(this.make(p).filter((r) => r.a <= now).map((r) => r.id)).filter((id, k, l) => Content.lessons[id] && l.indexOf(id) === k).reverse();
    const subs = ids.map((id) => [Content.lessons[id].title, Content.lessons[id].steps.flatMap((s) => (s.rows || []).filter((r) => !/\.\.\./.test(r[0]) && !/^[éèêçë],/.test(r[0])).map((r) => (r[2] ? [r[1], 'In French', [r[0]], r[2]].slice(0, 3) : [r[1], 'In French', [r[0]]])))]).filter((x) => x[1].length); return subs.length ? ['Your lessons', subs] : null; }
  make(p) {
    if (p.kind === 'warm') { const w = [['Verbs and tenses, mixed', 'Keep your past, present and future quick', 'Tenses'], ['Words from every topic', 'Bring back the ones you’re losing', 'LWords'], ['Talk for five minutes', 'Pick a story and tell it again, better', 'LRescue'], ['Listen and read', 'One video and one page, no translating', 'LWords']];
      return Array.from({ length: Math.min(4, p.weeks) }, (_, k) => { const n = Math.min(4, p.weeks), size = Math.floor(p.weeks / n), more = p.weeks % n, a = k * size + Math.min(k, more) + 1; return { id: 'warm' + k, t: w[k][0], can: w[k][1], link: w[k][2], a: p.from + a, b: p.from + a + size - 1 + (k < more ? 1 : 0) }; }); }
    const skip = p.level === 1 ? ['hello', 'numbers'] : p.level === 2 ? ['hello', 'numbers', 'er', 'want', 'ask', 'no', 'way', 'my'] : [];
    const rate = { 15: 0.5, 30: 0.75, 60: 1 }[p.mins] || 1, room = Math.max(1, Math.floor(p.weeks * rate));
    const pool = Content.topics.filter((m) => !p.done.includes(m[0]) && !skip.includes(m[0]) && (!m[7] || p.aims.includes(m[7])));
    const rank = (m) => m[5] - (p.kind === 'aim' && m[7] ? 100 : 0);
    const pick = pool.sort((a, b) => rank(a) - rank(b)).slice(0, Math.min(room, p.weeks)).sort((a, b) => a[4] - b[4]);
    const n = pick.length, size = Math.floor(p.weeks / n), more = p.weeks % n; let w = p.from;
    return pick.map((m, k) => { const a = w + 1; w += size + (k < more ? 1 : 0); return { id: m[0], t: m[1], can: m[2], link: m[3], a, b: w }; });
  }
  span(r) { return r.a === r.b ? 'Week ' + r.a : 'Weeks ' + r.a + ' to ' + r.b; }
  // Which lesson a week of the plan opens. The lighter weeks open a library lesson.
  lessonFor(r) { return Content.lessons[r.id] ? r.id : { Tenses: 'tenses', LWords: 'words-1', LRescue: 'rescue' }[r.link] || 'verbs'; }
}
