// ---------- learn
class Learn extends Page {
  constructor(props) { super(props); this.state = { plan: this.load(), pick: null, open: false, q: "", i: 0 }; this.E = Content.lookup; }
  norm(t) { return t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 -]/g, (m) => /[\u0300-\u036f]/.test(m) ? '' : ' ').trim(); }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const { q, i } = this.state, words = this.norm(q).split(/ +/).filter(Boolean);
    const hits = this.E.filter((e) => { const h = this.norm(e.slice(0, 4).join(' ')); return words.every((w) => h.includes(w)); }).slice(0, 5);
    const at = hits[Math.min(i, hits.length - 1)];
    const p = this.state.plan, path = this.make(p), now = p.from + p.at, over = p.at > p.weeks, sel = this.state.pick != null ? path[this.state.pick] : path.find((r) => now <= r.b) || path[path.length - 1], live = !over && now >= sel.a && now <= sel.b, end = over && this.state.pick == null;
    const names = Content.aims.filter((a) => p.aims.includes(a[0])).map((a) => a[1]).join(', ');
    return { ...menuVals, reads: Content.topics.map((m) => ({ n: Content.reads[m[0]].title, d: m[1], h: '#read-' + m[0] })), when: end ? 'All ' + p.weeks + ' weeks done' : (live ? 'Week ' + now + ' of ' + (p.from + p.weeks) : this.span(sel)), title: end ? 'You finished your plan' : sel.t, can: end ? 'Pick what comes next, and build on what you know.' : 'By the end: ' + sel.can.charAt(0).toLowerCase() + sel.can.slice(1) + '.', link: end ? '#next' : '#lesson-' + this.lessonFor(sel), openLabel: end ? 'See what’s next' : 'Open the lesson', canDone: live,
      finish: () => { const q2 = { ...p, at: sel.b - p.from + 1 }; this.store(q2); this.setState({ plan: q2, pick: null }); },
      about: names + '. ' + p.weeks + (p.weeks === 1 ? ' week, ' : ' weeks, ') + p.mins + ' minutes a day.' + (p.from ? ' Builds on your first ' + p.from + ' weeks.' : ''),
      path: path.map((r, k) => { const done = r.b < now, cur = now >= r.a && now <= r.b, on = r === sel && !end; return { n: r.a === r.b ? r.a : r.a + ' to ' + r.b, t: r.t, on, go: () => this.setState({ pick: k }), bg: done ? 'var(--a)' : 'transparent', bd: done || cur ? 'var(--a)' : '#7C8C8E', tc: on || cur ? '#1F2B2D' : '#56666A', fw: on ? 600 : 400 }; }), clear: () => this.setState({ q: '' }), q, type: (e) => this.setState({ q: e.target.value, i: 0 }), none: !!words.length && !hits.length, some: !!words.length && !!hits.length, idle: !words.length,
      hits: hits.map((e, k) => ({ t: e[1], s: e[2], on: e === at, bd: e === at ? 'var(--a)' : 'transparent', fw: e === at ? 600 : 400, pick: () => this.setState({ i: k }) })),
      t: at ? at[1] : '', fr: at ? at[3] : '', d: at ? at[4] : '',
      chips: ['past', 'going to', 'pouvoir', 'un or une', '70', 'stuck'].map((c) => ({ c, go: () => this.setState({ q: c === 'un or une' ? 'gender' : c, i: 0 }) })) };
  }
}

// ---------- lookup
class Lookup extends Learn {}

// ---------- test
class Test extends Page {
  constructor(props) { super(props); this.state = { open: false, t: null, b: -1, stage: 0, qs: [], i: 0, ans: '', res: null, score: 0, miss: [], best: {}, hist: this.past(), oh: -1, sec: 60, on: false, ticks: [false, false, false] };
    this.T = [["A bit of everything", "Eight questions from every area", -1], ["Verbs", "The right ending for each person", 0], ["Past, now, future", "Put a verb in the right time", 1], ["Numbers and time", "Numbers, days, months, the clock", 2], ["Un or une", "Masculine or feminine", 3], ["Words, first 150", "Food, plans, family and more", 4], ["Words, next 150", "Little words, verbs, describing", 7], ["Words, last 150", "Home, travel, work, ideas", 8], ["Sentences", "Asking, saying no, describing", 5], ["Rescue phrases", "For when you’re stuck", 6], ["Speaking", "Talk for a minute, then mark yourself", 108]];
    const les = this.lessonArea(); this.B = Content.bank.concat(les ? [les] : []); if (les) this.T.splice(1, 0, ['Your lessons', 'What your plan has covered so far', Content.bank.length]); }
  componentWillUnmount() { clearInterval(this.timer); }
  items(a, b) { const all = a < 0 ? this.B.flatMap((x) => x[1].flatMap((y) => this.mix(y[1]).slice(0, 3))) : b < 0 ? this.B[a][1].flatMap((y) => this.mix(y[1]).slice(0, 12)) : this.B[a][1][b][1]; return this.mix(all); }
  norm(x) { return x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’‘`]/g, "'").replace(/[-.,?!…]/g, ' ').replace(/\s+/g, ' ').trim(); }
  past() { try { return JSON.parse(localStorage.getItem('wordiverse-scores') || '[]'); } catch (e) { return []; } }
  keep(x) { const hist = [x, ...this.past()].slice(0, 300); try { localStorage.setItem('wordiverse-scores', JSON.stringify(hist)); } catch (e) {} return hist; }
  when(d) { const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()), a = new Date(d), n = Math.round((day(new Date()) - day(a)) / 864e5); return n < 1 ? 'Today' : n === 1 ? 'Yesterday' : a.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); }
  begin() {
    const { t, b } = this.state, k = this.T[t][2]; clearInterval(this.timer);
    const pool = k === 108 ? [] : this.items(k, b);
    this.setState({ stage: 2, qs: pool.slice(0, 8), i: 0, ans: '', res: null, score: 0, miss: [], sec: 60, on: false, ticks: [false, false, false] });
  }
  mark(ans) { const s = this.state, q = s.qs[s.i]; if (!q || s.res) return; const ok = q[2].some((x) => this.norm(x) === this.norm(ans)); this.setState({ ans, res: ok ? 'ok' : 'no', score: s.score + (ok ? 1 : 0), miss: ok ? s.miss : s.miss.concat([q]) }); }
  missed(l) { return l.map((x) => ({ en: /, with /.test(x[0]) || /^(In French|Write)/.test(x[1]) ? x[0] : x[1], fr: x[2][0] })); }
  go() {
    const s = this.state; if (!s.res) { if (s.ans.trim()) this.mark(s.ans); return; }
    const i = s.i + 1, over = i >= s.qs.length; if (over) s.qs.forEach((x) => (s.miss.includes(x) ? Review.miss(x) : Review.hit(x))); this.setState({ i, ans: '', res: null, stage: over ? 3 : 2, hist: over ? this.keep({ t: this.T[s.t][0], p: s.b < 0 ? '' : this.B[this.T[s.t][2]][1][s.b][0], s: s.score, of: s.qs.length, d: Date.now(), m: this.missed(s.miss) }) : s.hist, best: over ? { ...s.best, [s.t]: Math.max(s.best[s.t] || 0, s.score) } : s.best });
  }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const s = this.state, T = s.t == null ? null : this.T[s.t], k = T ? T[2] : null, q = s.qs[s.i], n = s.qs.length || 8, un = q && /^une? /.test(q[2][0]) && q[2][0] === 'un ' + q[0] || q && q[2][0] === 'une ' + q[0];
    const live = s.stage === 2 && k !== 108, sp = s.stage === 2 && k === 108;
    return { ...menuVals, pickT: s.stage === 0, setup: s.stage === 1, live: live && !!q, speak: sp, end: s.stage === 3, all: () => { clearInterval(this.timer); this.setState({ stage: 0, on: false }); }, begin: () => this.begin(),
      tests: this.T.map((x, i) => ({ n: x[0], d: ((l) => l.length ? 'Last time ' + l[0].s + ' of ' + l[0].of + (l.length > 1 ? ', best ' + Math.max(...l.map((h) => h.s)) : '') : x[1])(s.hist.filter((h) => h.t === x[0])), go: () => this.setState({ t: i, b: -1, stage: 1, oh: -1 }) })), scores: s.stage === 4, seeAll: () => this.setState({ stage: 4, oh: -1 }), noHist: !s.hist.length, sample: s.hist.some((h) => h.x), ...((l) => ({ hist: l.map((h, i) => ({ n: s.stage === 4 ? h.t + (h.p ? ', ' + h.p.charAt(0).toLowerCase() + h.p.slice(1) : '') : this.when(h.d), d: s.stage === 4 ? this.when(h.d) : h.p || (h.of === 3 ? 'Marked by you' : 'All of it'), s: h.s + ' of ' + h.of, open: s.oh === i, tr: s.oh === i ? 'rotate(180deg)' : 'none', go: () => this.setState({ oh: s.oh === i ? -1 : i }), m: h.m, clean: !h.m.length, note: h.of === 3 ? 'You marked this one yourself.' : 'Nothing missed.', again: () => this.setState({ t: this.T.findIndex((x) => x[0] === h.t), b: -1, stage: 1, oh: -1 }) })), hasHist: l.length > 0 }))(s.stage === 4 ? s.hist : T ? s.hist.filter((h) => h.t === T[0]).slice(0, 5) : []), prev: ((l) => (l.length > 1 ? 'Last time you got ' + l[1].s + ' of ' + l[1].of + '.' : 'Your first score for this one.'))(T ? s.hist.filter((h) => h.t === T[0]) : []), saveTalk: () => { clearInterval(this.timer); this.setState({ on: false, stage: 4, oh: -1, hist: this.keep({ t: 'Speaking', p: '', s: s.ticks.filter(Boolean).length, of: 3, d: Date.now(), m: [] }) }); }, name: T ? T[0] : '', desc: T ? T[1] : '', hasSub: k != null && k >= 0 && k < 100, info: k === 108 ? 'One question, one minute, no notes.' : 'Eight questions, a few minutes. Accents don’t count against you.',
      subs: k == null || k < 0 || k > 100 ? [] : [['All of it', -1]].concat(this.B[k][1].map((x, j) => [x[0], j])).map(([t, j]) => this.pill(t, s.b === j, () => this.setState({ b: j }))),
      count: 'Question ' + Math.min(s.i + 1, n) + ' of ' + n, pw: Math.round(s.i / n * 100) + '%', q: !q ? '' : q[0], tip: !q ? '' : q[1], typed: !un, choice: !!un, qf: un ? "Cardo, 'EB Garamond', Georgia, serif" : "'Instrument Sans', system-ui, sans-serif", qs: un ? 'clamp(44px, 5.6cqw, 76px)' : 'clamp(28px, 3cqw, 40px)', qw: un ? 400 : 500, mc: s.res === 'ok' ? '#2B6149' : '#8A3D45', ans: s.ans, type: (e) => { if (!s.res) this.setState({ ans: e.target.value }); }, key: (e) => { if (e.key === 'Enter') this.go(); },
      picks: ['un', 'une'].map((x) => ({ x, go: () => q && this.mark(x + ' ' + q[0]), bg: q && s.res && q[2][0] === x + ' ' + q[0] ? '#CFE0D6' : s.res && s.ans === x + ' ' + (q ? q[0] : '') ? '#E8D5D5' : 'transparent' })),
      msg: !s.res ? '' : s.res === 'ok' ? 'Right: ' + q[2][0] : 'It’s “' + q[2][0] + '”', wrong: s.res === 'no' && !un, mine: () => this.setState({ res: 'ok', score: s.score + 1, miss: s.miss.slice(0, -1) }), showGo: !un || !!s.res, goLabel: s.res ? (s.i + 1 >= n ? 'See my score' : 'Next') : 'Check', go: () => this.go(), fresh: !s.res && !un, pass: () => this.mark('?'),
      score: s.score, of: n, verdict: s.score === n ? 'All of it. Try a harder part.' : s.score >= n * 0.6 ? 'Good. These are the ones to go over.' : 'Now you know what to work on.', later: s.miss.length ? ' They’ll come back in Practise from tomorrow.' : '', anyMiss: s.miss.length > 0, missed: s.miss.map((x) => ({ en: /, with /.test(x[0]) || /^(In French|Write)/.test(x[1]) ? x[0] : x[1], fr: x[2][0] })),
      clock: Math.floor(s.sec / 60) + ':' + String(s.sec % 60).padStart(2, '0'), tl: s.on ? 'Stop' : 'Start talking', talk: () => { clearInterval(this.timer); if (!s.on) this.timer = setInterval(() => this.setState((z) => ({ sec: Math.max(0, z.sec - 1), on: z.sec > 1 })), 1000); this.setState({ on: !s.on, sec: s.on ? s.sec : 60 }); },
      ticks: ['I kept going for the whole minute', 'I stayed in French', 'I used something I learned this week'].map((x, j) => this.opt(x, s.ticks[j] ? 'Yes' : 'Not this time', s.ticks[j], () => this.setState({ ticks: s.ticks.map((y, m) => (m === j ? !y : y)) }))) };
  }
}

// ---------- check
class Check extends Page {
  constructor(props) { super(props); this.state = { open: false, st: 0, on: false, sec: 0, k: 0, shown: false }; this.p = this.load(); const path = this.make(this.p), now = this.p.from + this.p.at; this.r = path.find((x) => now <= x.b) || path[path.length - 1]; this.nx = path[path.indexOf(this.r) + 1];
    this.C = Content.checks; }
  componentWillUnmount() { clearInterval(this.timer); }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const s = this.state, c = this.C[this.r.id] || [this.r.t, this.r.can + '.', this.C.want[2]], five = c[2].slice(0, 5), x = five[s.k] || five[0], stop = () => clearInterval(this.timer);
    const move = () => { stop(); this.store({ ...this.p, at: this.r.b - this.p.from + 1 }); };
    return { ...menuVals, wk: this.span(this.r) + ', ' + this.r.t, ask: s.st === 0, build: s.st === 1, won: s.st === 2, q: c[0], how: c[1], clock: Math.floor(s.sec / 60) + ':' + String(s.sec % 60).padStart(2, '0'), tl: s.on ? 'Stop' : 'Start talking', talk: () => { stop(); if (!s.on) this.timer = setInterval(() => this.setState((z) => ({ sec: z.sec + 1 })), 1000); this.setState({ on: !s.on, sec: s.on ? s.sec : 0 }); },
      yes: () => { move(); this.setState({ st: 2, on: false }); }, no: () => { stop(); this.setState({ st: 1, k: 0, shown: false, on: false }); }, skip: move,
      num: 'Sentence ' + (s.k + 1) + ' of ' + five.length, pw: Math.round((s.k + (s.shown ? 1 : 0)) / five.length * 100) + '%', en: x[1], fr: s.shown ? x[0] : '', hid: !s.shown, turn: () => { this.setState({ shown: true }); }, more: s.shown && s.k < five.length - 1, nextS: () => this.setState({ k: s.k + 1, shown: false }), fin: s.shown && s.k === five.length - 1, again: () => this.setState({ st: 0, sec: 0 }),
      nx: this.nx ? 'Next up: ' + this.nx.t + '.' : 'That was the last one in your plan.', nl: this.nx ? 'Back to Learn' : 'See what’s next', nu: this.nx ? '#learn' : '#next' };
  }
}

// ---------- couldnt-say
class CouldntSay extends Page {
  constructor(props) { super(props); this.state = { open: false, en: '', fr: '', msg: '', g: this.gaps(), ed: -1, dr: '' }; }
  gaps() { const d = []; try { return JSON.parse(localStorage.getItem('wordiverse-gaps') || 'null') || d; } catch (e) { return d; } }
  storeGaps(g) { try { localStorage.setItem('wordiverse-gaps', JSON.stringify(g)); } catch (e) {} }
  put(g, x) { this.storeGaps(g); this.setState({ g, ...x }); }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const s = this.state, add = () => { const en = s.en.trim(); if (!en) return this.setState({ msg: 'Write what you wanted to say first.' }); this.put([[en, s.fr.trim()]].concat(s.g), { en: '', fr: '', msg: s.fr.trim() ? 'Saved. It’s now in Practise.' : 'Saved. Add the French when you find it.' }); };
    return { ...menuVals, en: s.en, fr: s.fr, msg: s.msg, te: (e) => this.setState({ en: e.target.value, msg: '' }), tf: (e) => this.setState({ fr: e.target.value }), add, any: s.g.length > 0, empty: !s.g.length,
      list: s.g.map((x, k) => ({ en: x[0], fr: x[1], has: !!x[1] && s.ed !== k, need: !x[1] && s.ed !== k, ed: s.ed === k, dr: s.ed === k ? s.dr : '', td: (e) => this.setState({ dr: e.target.value }), open: () => this.setState({ ed: k, dr: '' }), save: () => { if (s.dr.trim()) this.put(s.g.map((y, m) => (m === k ? [y[0], s.dr.trim()] : y)), { ed: -1, msg: 'Saved. It’s now in Practise.' }); }, aria: 'Remove ' + x[0], del: () => this.put(s.g.filter((_, m) => m !== k), { ed: -1, msg: 'Removed.' }) })) };
  }
}

// ---------- diary
class Diary extends Page {
  constructor(props) { super(props); this.state = { open: false, c: 0, p: 0, mins: 10, sec: 600, on: false, done: false };
    this.P = Content.prompts; }
  componentWillUnmount() { clearInterval(this.timer); }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const s = this.state, L = this.P[s.c][1], q = L[s.p], stop = () => clearInterval(this.timer), fresh = !s.on && s.sec === s.mins * 60;
    return { ...menuVals, write: !s.done, done: s.done, cats: this.P.map((x, k) => this.pill(x[0], s.c === k, () => this.setState({ c: k, p: 0 }))), prompt: q[0], words: q[1].map((w) => ({ w })), another: () => this.setState({ p: (s.p + 1) % L.length }),
      fresh, lens: [5, 10, 15].map((m) => this.pill(m + ' minutes', s.mins === m, () => this.setState({ mins: m, sec: m * 60 }))), clock: s.sec ? Math.floor(s.sec / 60) + ':' + String(s.sec % 60).padStart(2, '0') : 'Time’s up', tl: s.on ? 'Pause' : fresh ? 'Start writing' : 'Carry on', canGo: s.sec > 0, begun: !fresh,
      time: () => { stop(); if (!s.on) this.timer = setInterval(() => { if (this.state.sec <= 1) clearInterval(this.timer); this.setState((z) => ({ sec: Math.max(0, z.sec - 1), on: z.sec > 1 })); }, 1000); this.setState({ on: !s.on }); },
      finish: () => { stop(); this.setState({ done: true, on: false }); }, again: () => this.setState({ done: false, sec: s.mins * 60, p: (s.p + 1) % L.length }) };
  }
}

// ---------- resources
class Resources extends Page {
  constructor(props) { super(props); let kept = ['Busuu', 'Easy French'], own = []; try { const x = JSON.parse(localStorage.getItem('wordiverse-links') || 'null'); if (x) { kept = x.kept; own = x.own; } } catch (e) {}
    this.state = { open: false, f: 'All', kept, own, n: '', u: '', msg: '' };
    this.R = Content.resources; }
  keep(x) { this.setState(x); const s = { kept: this.state.kept, own: this.state.own, ...x }; try { localStorage.setItem('wordiverse-links', JSON.stringify({ kept: s.kept, own: s.own })); } catch (e) {} }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const s = this.state, all = s.own.map((x) => [x[0], x[1], 'Added by you', 'Yours', 'Start now', '']).concat(this.R), show = all.filter((x) => s.f === 'All' || (s.f === 'Saved' ? s.kept.includes(x[0]) : x[3] === s.f));
    const row = (x) => { const on = s.kept.includes(x[0]); return { n: x[0], u: x[1], d: x[2], tag: [x[3] === 'Yours' ? '' : x[3], x[5]].filter(Boolean).join('. '), l: on ? 'Saved' : 'Save', on, fw: on ? 600 : 400, aria: (on ? 'Remove ' : 'Save ') + x[0], go: () => this.keep({ kept: on ? s.kept.filter((y) => y !== x[0]) : s.kept.concat([x[0]]) }) }; };
    return { ...menuVals, filters: ['All', 'Listen', 'Speak', 'Words', 'Grammar', 'Saved'].map((f) => this.pill(f, s.f === f, () => this.setState({ f }))), now: show.filter((x) => x[4] === 'Start now').map(row), later: show.filter((x) => x[4] === 'Later').map(row), anyNow: show.some((x) => x[4] === 'Start now'), anyLater: show.some((x) => x[4] === 'Later'), none: !show.length,
      n: s.n, u: s.u, tn: (e) => this.setState({ n: e.target.value, msg: '' }), tu: (e) => this.setState({ u: e.target.value, msg: '' }), msg: s.msg,
      add: () => { const n = s.n.trim(); let u = s.u.trim(); if (u && !/^[a-z]+:/i.test(u)) u = 'https://' + u; if (!n || !/^https?:\/\/[^\s]+\.[^\s]+/i.test(u)) return this.setState({ msg: 'Add a name and a web address, like example.com.' }); this.keep({ own: [[n, u]].concat(s.own), kept: s.kept.concat([n]), n: '', u: '', msg: 'Added and saved.', f: 'All' }); } };
  }
}

// ---------- setup
class Setup extends Page {
  constructor(props) { super(props); let me = {}; try { me = JSON.parse(localStorage.getItem('wordiverse-me') || '{}'); } catch (e) {} this.state = { open: false, i: 0, name: me.name || '', th: me.th || 0 }; }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const s = this.state, n = s.name.trim();
    return { ...menuVals, s0: s.i === 0, s1: s.i === 1, s2: s.i === 2, num: s.i + 1, pw: Math.round((s.i + 1) / 3 * 100) + '%', name: s.name, tn: (e) => this.setState({ name: e.target.value }), hi: n ? 'Bonjour, ' + n + ' !' : 'Bonjour !', bv: s.i ? 'visible' : 'hidden', back: () => this.setState({ i: s.i - 1 }), next: () => this.setState({ i: s.i + 1 }), going: s.i < 2, last: s.i === 2,
      looks: THEMES.map((x, k) => ({ ...this.opt(x[0], '', s.th === k, () => this.setState({ th: k })), g1: x[1], g2: x[5], g3: x[2], ob: s.th === k ? 'var(--a)' : 'transparent' })),
      done: () => { try { localStorage.setItem('wordiverse-me', JSON.stringify({ name: n, th: s.th })); } catch (e) {} } };
  }
}

// ---------- plan
class Plan extends Page {
  constructor(props) { super(props); this.state = { open: false, i: 0, p: null, err: '' };
    const old = this.load(); this.old = old;
    this.state.p = { level: 0, aims: ['talk'], weeks: 12, mins: 60, done: [], from: 0, at: 1, kind: 'start' }; }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const s = this.state, p = s.p, set = (x) => () => this.setState({ p: { ...p, ...x }, err: '' }), NEXT = false;
    const S = NEXT ? ['next', 'time', 'plan'] : ['start', 'aim', 'time', 'plan'], at = S[s.i], rows = this.make(p), hrs = Math.round(p.weeks * 6 * p.mins / 60);
    const wk = (n) => Math.max(1, Math.min(52, n)), left = Content.topics.filter((m) => m[6] === 1 && !m[7] && !p.done.includes(m[0])).length;
    const ends = rows.slice(-3).map((r) => ({ x: r.can }));
    const togg = (id) => () => { const a = p.aims.includes(id) ? p.aims.filter((x) => x !== id) : p.aims.concat([id]); this.setState({ p: { ...p, aims: a }, err: '' }); };
    const fresh = Content.aims.filter((a) => !this.old.aims.includes(a[0]));
    return { ...menuVals, sStart: at === 'start', sAim: at === 'aim', sTime: at === 'time', sPlan: at === 'plan', sNext: at === 'next', num: s.i + 1, of: S.length, pw: Math.round((s.i + 1) / S.length * 100) + '%', err: s.err,
      bv: s.i ? 'visible' : 'hidden', back: () => this.setState({ i: Math.max(0, s.i - 1), err: '' }), going: at !== 'plan', next: () => { if ((at === 'aim' || p.kind === 'aim') && !p.aims.length) return this.setState({ err: 'Pick at least one aim to carry on.' }); this.setState({ i: s.i + 1, err: '' }); }, nl: at === 'time' ? 'Make my plan' : 'Next',
      levels: [['I’m brand new', 'Start with sounds and hello'], ['I know a little', 'Skip the first greetings and numbers'], ['I can hold a simple chat', 'Go straight to past, future and opinions']].map((x, k) => this.opt(x[0], x[1], p.level === k, set({ level: k }))),
      aims: Content.aims.map((a) => this.opt(a[1], a[2], p.aims.includes(a[0]), togg(a[0]))),
      ways: [['deeper', 'Go deeper', 'More tenses, longer sentences, faster speech'], ['aim', 'Add a new aim', 'Same French, pointed somewhere new'], ['warm', 'Keep it warm', 'Lighter weeks that stop you forgetting']].map((x) => this.opt(x[1], x[2], p.kind === x[0], () => this.setState({ err: '', p: { ...p, kind: x[0], aims: x[0] === 'aim' ? fresh.slice(0, 1).map((a) => a[0]) : this.old.aims } }))),
      newAim: p.kind === 'aim', fresh: fresh.map((a) => this.pill(a[1], p.aims.includes(a[0]), togg(a[0]))),
      weeks: p.weeks, wl: p.weeks === 1 ? 'week' : 'weeks', less: set({ weeks: wk(p.weeks - 1) }), more: set({ weeks: wk(p.weeks + 1) }), pre: [[2, '2 weeks'], [4, 'A month'], [8, '2 months'], [12, '3 months'], [26, '6 months'], [52, 'A year']].map(([n, t]) => this.pill(t, p.weeks === n, set({ weeks: n }))),
      mins: [[15, '15 minutes'], [30, 'Half an hour'], [60, 'An hour']].map(([n, t]) => this.pill(t, p.mins === n, set({ mins: n }))),
      sum: 'About ' + hrs + ' hours in all, with one day off a week.', head: (p.weeks === 1 ? 'One week' : p.weeks + ' weeks') + ', ' + p.mins + ' minutes a day', rows: rows.map((r) => ({ w: this.span(r), t: r.t, can: r.can })), ends,
      past: this.old.from + this.old.weeks, learnt: p.done.filter((x) => !/^warm/.test(x)).length, leftover: left > 0 && p.kind !== 'warm', leftText: left + (left === 1 ? ' part' : ' parts') + ' of the basics are still to come. Your next plan picks them up.',
      start: () => this.store({ ...p, at: 1 }) };
  }
}

// ---------- next
class Next extends Page {
  constructor(props) { super(props); this.state = { open: false, i: 0, p: null, err: '' };
    const old = this.load(); this.old = old;
    this.state.p = { ...old, kind: 'deeper', from: old.from + old.weeks, done: old.done.concat(this.make(old).map((r) => r.id)), weeks: 8, at: 1, level: old.level }; }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const s = this.state, p = s.p, set = (x) => () => this.setState({ p: { ...p, ...x }, err: '' }), NEXT = true;
    const S = NEXT ? ['next', 'time', 'plan'] : ['start', 'aim', 'time', 'plan'], at = S[s.i], rows = this.make(p), hrs = Math.round(p.weeks * 6 * p.mins / 60);
    const wk = (n) => Math.max(1, Math.min(52, n)), left = Content.topics.filter((m) => m[6] === 1 && !m[7] && !p.done.includes(m[0])).length;
    const ends = rows.slice(-3).map((r) => ({ x: r.can }));
    const togg = (id) => () => { const a = p.aims.includes(id) ? p.aims.filter((x) => x !== id) : p.aims.concat([id]); this.setState({ p: { ...p, aims: a }, err: '' }); };
    const fresh = Content.aims.filter((a) => !this.old.aims.includes(a[0]));
    return { ...menuVals, sStart: at === 'start', sAim: at === 'aim', sTime: at === 'time', sPlan: at === 'plan', sNext: at === 'next', num: s.i + 1, of: S.length, pw: Math.round((s.i + 1) / S.length * 100) + '%', err: s.err,
      bv: s.i ? 'visible' : 'hidden', back: () => this.setState({ i: Math.max(0, s.i - 1), err: '' }), going: at !== 'plan', next: () => { if ((at === 'aim' || p.kind === 'aim') && !p.aims.length) return this.setState({ err: 'Pick at least one aim to carry on.' }); this.setState({ i: s.i + 1, err: '' }); }, nl: at === 'time' ? 'Make my plan' : 'Next',
      levels: [['I’m brand new', 'Start with sounds and hello'], ['I know a little', 'Skip the first greetings and numbers'], ['I can hold a simple chat', 'Go straight to past, future and opinions']].map((x, k) => this.opt(x[0], x[1], p.level === k, set({ level: k }))),
      aims: Content.aims.map((a) => this.opt(a[1], a[2], p.aims.includes(a[0]), togg(a[0]))),
      ways: [['deeper', 'Go deeper', 'More tenses, longer sentences, faster speech'], ['aim', 'Add a new aim', 'Same French, pointed somewhere new'], ['warm', 'Keep it warm', 'Lighter weeks that stop you forgetting']].map((x) => this.opt(x[1], x[2], p.kind === x[0], () => this.setState({ err: '', p: { ...p, kind: x[0], aims: x[0] === 'aim' ? fresh.slice(0, 1).map((a) => a[0]) : this.old.aims } }))),
      newAim: p.kind === 'aim', fresh: fresh.map((a) => this.pill(a[1], p.aims.includes(a[0]), togg(a[0]))),
      weeks: p.weeks, wl: p.weeks === 1 ? 'week' : 'weeks', less: set({ weeks: wk(p.weeks - 1) }), more: set({ weeks: wk(p.weeks + 1) }), pre: [[2, '2 weeks'], [4, 'A month'], [8, '2 months'], [12, '3 months'], [26, '6 months'], [52, 'A year']].map(([n, t]) => this.pill(t, p.weeks === n, set({ weeks: n }))),
      mins: [[15, '15 minutes'], [30, 'Half an hour'], [60, 'An hour']].map(([n, t]) => this.pill(t, p.mins === n, set({ mins: n }))),
      sum: 'About ' + hrs + ' hours in all, with one day off a week.', head: (p.weeks === 1 ? 'One week' : p.weeks + ' weeks') + ', ' + p.mins + ' minutes a day', rows: rows.map((r) => ({ w: this.span(r), t: r.t, can: r.can })), ends,
      past: this.old.from + this.old.weeks, learnt: p.done.filter((x) => !/^warm/.test(x)).length, leftover: left > 0 && p.kind !== 'warm', leftText: left + (left === 1 ? ' part' : ' parts') + ' of the basics are still to come. Your next plan picks them up.',
      start: () => this.store({ ...p, at: 1 }) };
  }
}

// ---------- lesson
class Lesson extends Page {
  constructor(props) {
    super(props); this.L = Content.lessons[App.arg] || Content.lessons.hello; this.S = this.L.steps; this.V = Content.verbs;
    this.A = [['je veux', 'I want to '], ['je peux', 'I can '], ['je dois', 'I have to '], ['je vais', 'I’m going to ']]; this.B = [['manger', 'eat'], ['partir', 'leave'], ['venir', 'come'], ['apprendre le français', 'learn French']];
    this.state = { open: false, i: 0, v: 0, t: 2, a: 1, b: 0, q: 0, pick: null, right: 0 };
  }
  forms(v, t) {
    const [, now, imp, pp, etre, fut] = this.V[v], who = ['je', 'tu', 'on', 'nous', 'vous', 'ils'];
    const aux = (etre ? 'suis es est sommes êtes sont' : 'ai as a avons avez ont').split(' '), go = 'vais vas va allons allez vont'.split(' ');
    const ag = etre ? ['(e)', '(e)', '(e)s', '(e)s', '(e)(s)', 's'] : ['', '', '', '', '', ''];
    return who.map((w, i) => { const f = t === 0 ? imp + ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'][i] : t === 1 ? aux[i] + ' ' + pp + ag[i] : t === 2 ? now.split(' ')[i] : t === 3 ? go[i] + ' ' + v : t === 5 ? fut + ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'][i] : fut + ['ai', 'as', 'a', 'ons', 'ez', 'ont'][i];
      return w === 'je' && /^[aeiouéêèh]/.test(f) ? 'j’' + f : w + ' ' + f; });
  }
  renderVals() {
    const menuVals = { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })) };
    const s = this.state, S = this.S, c = S[s.i], n = S.length, go = (i) => { this.setState({ i, v: 0, t: 2, q: 0, pick: null, right: 0 }); };
    const pill = (name, on, f) => ({ n: name, on, go: f, fg: on ? 'var(--a)' : '#56666A', bd: on ? 'var(--a)' : 'transparent' });
    const vs = c.vs || [], vn = vs[Math.min(s.v, vs.length - 1)], t = c.tense ?? s.t, Q = c.quiz && c.quiz[s.q], done = s.pick != null;
    const out = { ...menuVals, num: s.i + 1, total: n, title: this.L.title, line: !!c.line, use: this.L.use, know: this.L.know, tex: this.L.credit === 'tex', fi: this.L.credit === 'fi', hear: this.L.hear.map((h, k) => ({ n: h, u: (Content.resources.find((r) => r[0] === h) || [])[1], pre: k ? ' and ' : '' })), t: c.t, n: c.n, nav: S.map((x, i) => ({ t: x.s || x.t, cur: i === s.i ? 'step' : 'false', go: () => go(i), tc: i === s.i ? '#1F2B2D' : '#56666A', w: i === s.i ? 600 : 400, bar: i === s.i ? 'var(--a)' : i < s.i ? 'var(--md)' : 'var(--ln)' })),
      back: () => go(Math.max(0, s.i - 1)), next: () => go(Math.min(n - 1, s.i + 1)), bv: s.i ? 'visible' : 'hidden', notLast: s.i < n - 1, last: s.i === n - 1, nextLabel: s.i < n - 1 ? 'Next: ' + (S[s.i + 1].s || S[s.i + 1].t) : '',
      hasEx: !!c.ex, ex: c.ex ? c.ex[0] : '', exs: c.mix ? 'clamp(42px, 6cqw, 76px)' : 'clamp(36px, 4.6cqw, 58px)', exEn: c.ex ? c.ex[1] : '', hasBuild: !!c.build, build: (c.build || []).map((x, k) => ({ k: k + 1, x })), hasTip: !!c.tip, tip: c.tip || '',
      hasRows: !!c.rows, rw: (c.rows || []).length > 7 ? '270px' : '460px', rows: (c.rows || []).map(([fr, en, sx]) => ({ fs: (c.rows || []).length > 7 ? '34px' : 'clamp(34px, 4cqw, 50px)', fr, en, sx: sx || '', has: !!sx, c: /^(un|le|mon) /.test(fr) ? '#2C5478' : /^(une|la|ma) /.test(fr) ? '#8A3D45' : '#1F2B2D' })),
      hasTiles: !!c.tiles, tw: { '86px': '96px', '118px': '170px', '172px': '230px', '150px': '178px' }[c.tw] || '96px', tiles: (c.tiles || []).map(([a, b, say]) => ({ a, b, fa: /^\d+$/.test(a) ? "'Instrument Sans', system-ui, sans-serif" : "Cardo, 'EB Garamond', Georgia, serif", sa: /^\d+$/.test(a) ? '16px' : '34px', ca: /^\d+$/.test(a) ? '#56666A' : '#1F2B2D', fb: /^\d+$/.test(a) ? "Cardo, 'EB Garamond', Georgia, serif" : "'Instrument Sans', system-ui, sans-serif", sb: /^\d+$/.test(a) ? '30px' : '16px', cb: /^\d+$/.test(a) ? '#1F2B2D' : '#56666A', })),
      hasMix: !!c.mix, mixA: this.A.map((x, k) => pill(x[0], k === s.a, () => this.setState({ a: k }))), mixB: this.B.map((x, k) => pill(x[0], k === s.b, () => this.setState({ b: k }))),
      hasVerb: !!vs.length, vchips: vs.map((x, k) => pill(x, k === s.v, () => this.setState({ v: k }))), hasT: !!vs.length && c.tense == null, tchips: [['Now', 2], ['Past', 1], ['Soon', 3]].map(([x, k]) => pill(x, k === s.t, () => this.setState({ t: k }))),
      vn: vn || '', ve: vn ? this.V[vn][0] : '', forms: vn ? this.forms(vn, t).map((x) => ({ x, })) : [],
      hasQuiz: !!Q, qq: Q ? Q[0] : '', opts: Q ? Q[1].map((x, k) => ({ x, yes: done && k === Q[2], no: done && k === s.pick && k !== Q[2], tc: done && k === Q[2] ? '#2B6149' : done && k === s.pick ? '#8A3D45' : done ? '#56666A' : '#1F2B2D', go: () => { if (!done) { this.setState({ pick: k, right: s.right + (k === Q[2] ? 1 : 0) }); if (k !== Q[2] && !/[?] stand|which/i.test(Q[0])) Review.miss([Q[0], 'In French', [Q[1][Q[2]]]]); } } })) : [],
      fb: Q && done ? (s.pick === Q[2] ? 'Right. ' : 'It’s “' + Q[1][Q[2]] + '”. ') + (s.q === c.quiz.length - 1 ? s.right + ' of ' + c.quiz.length + '. You can finish here.' : '') : '', more: !!Q && done && s.q < c.quiz.length - 1, nq: () => this.setState({ q: s.q + 1, pick: null }) };
    if (c.mix) { out.hasEx = true; out.ex = this.A[s.a][0].replace('je', 'Je') + ' ' + this.B[s.b][0] + '.'; out.exEn = this.A[s.a][1] + this.B[s.b][1] + '.'; }
    [0, 1, 2, 3, 4].forEach((k) => { out['z' + k] = c.tense === k ? '15px' : '9px'; out['y' + k] = c.tense === k ? 'var(--a)' : 'var(--bg)'; out['f' + k] = c.tense === k ? 600 : 400; out['c' + k] = c.tense === k ? '#1F2B2D' : '#56666A'; });
    return out;
  }
}

// ---------- today
class Today extends Page {
  constructor(props) {
    super(props); this.plan = this.load(); this.day = Store.day();
    const p = this.plan, rows = this.make(p), r = rows.find((x) => p.from + p.at <= x.b), old = rows.filter((x) => x.b < p.from + p.at && Content.lessons[x.id]).pop();
    const id = r && Content.lessons[r.id] ? '#lesson-' + r.id : '#learn', text = r && Content.reads[r.id] ? r.id : 'hello', how = r && Content.checks[r.id] ? Content.checks[r.id][1] : 'Your day, from start to finish.', yt = (q) => 'https://www.youtube.com/results?search_query=' + q;
    // name, minutes for a 15, 30 and 60 minute day, then three versions of the step: title, how, link
    this.S = [
      ['Lesson', [4, 7, 15], [r ? r.t : 'Your next lesson', 'One step at a time. Say every line out loud.', id], ['Ten quick cards', 'Pick a topic that’s still shaky.', '#practise'], old ? ['Last time’s lesson again', 'Go back over it before it fades.', '#lesson-' + old.id] : ['Ten core words', 'Pick ten you don’t know yet.', '#lesson-words-1']],
      ['Busuu', [3, 8, 15], ['Two Busuu lessons', 'Repeat every sentence out loud as you go.', 'https://www.busuu.com'], ['Français avec Nelly', 'One video. Pause and repeat every line.', yt('Fran%C3%A7ais+avec+Nelly')], ['LanguageGuide, food words', 'Listen first, then say each one back.', 'https://www.languageguide.org/french/']],
      ['Speak', [2, 4, 5], ['Speak out loud', 'Take this week’s lines and make them about your own life.', '#speak'], ['Answer this out loud', how, ''], ['Describe what’s around you', 'Name what you see, then say one thing about each.', '']],
      ['Read', [2, 3, 5], [Content.reads[text].title, 'Read it twice. Then say what it was about.', '#read-' + text], old ? ['Read an old one again', 'Notice how much easier it feels.', '#read-' + old.id] : ['Pick any short text', 'Read it out loud, slowly.', '#read'], ['The news, made simpler', 'One paragraph is enough. Guess before you look anything up.', 'https://francaisfacile.rfi.fr']],
      ['Video', [2, 4, 12], ['One Easy French video', 'Listen for anything from this week’s lesson.', yt('Easy+French')], ['French Mornings with Elisa', 'Note three phrases you’d really use.', yt('French+Mornings+with+Elisa')], ['Listen back', 'Play yesterday’s video again. Notice what’s clearer.', yt('Easy+French')]],
      ['Diary', [2, 4, 8], ['Two sentences on paper', 'Use something from this week’s lesson.', '#diary'], ['Notebook, by hand', 'Ten words from this week, in blue and red.', ''], ['Rewrite one old sentence', 'Pick one you’ve written before and make it longer.', '#diary']]];
    this.r = r; this.state = { open: false, i: 0, on: false, day: this.day }; this.state.i = this.next(this.day.done);
  }
  // An easy day keeps four of the six steps, ten minutes in all.
  list() { return this.state.day.ten ? [0, 2, 3, 5] : [0, 1, 2, 3, 4, 5]; }
  next(done) { const k = this.list().find((x) => !done.includes(x)); return k === undefined ? -1 : k; }
  componentWillUnmount() { clearInterval(this.timer); }
  keep(x) { const day = { ...this.state.day, ...x }; Store.set('day', day); return day; }
  mins(k) { return this.state.day.ten ? [3, 0, 2, 3, 0, 2][k] : this.S[k][1][{ 15: 0, 30: 1, 60: 2 }[this.plan.mins]]; }
  start() {
    clearInterval(this.timer); const { on, i } = this.state; let last = Date.now();
    // Counts real time, so it stays right while you're in another tab.
    if (!on) this.timer = setInterval(() => { const n = Math.floor((Date.now() - last) / 1000); if (n < 1) return; last += n * 1000; const d = this.state.day, had = d.left[i] ?? this.mins(i) * 60, left = Math.max(0, had - n); Log.add(had - left); this.setState({ day: this.keep({ left: { ...d.left, [i]: left } }) }); if (!left) this.finish(); }, 1000);
    this.setState({ on: !on });
  }
  finish() { clearInterval(this.timer); const { i, day } = this.state; if (day.left[i] == null && !day.done.includes(i)) Log.add(this.mins(i) * 60); const done = day.done.includes(i) ? day.done : day.done.concat([i]); this.setState({ on: false, i: this.next(done), day: this.keep({ done, left: { ...day.left, [i]: undefined } }) }); }
  renderVals() {
    const { i, on, day } = this.state, p = this.plan, r = this.r, all = i < 0, k = all ? 0 : i, s = this.S[k], v = s[2 + (day.alt[k] || 0)], t = day.left[k], due = Review.due().length, me = Store.get('me') || {};
    const clock = t == null ? '' : ' ' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), nm = me.name ? ', ' + me.name : '';
    return { open: this.state.open, menu: () => this.setState((q) => ({ open: !q.open })),
      back: !!day.wb, normal: !day.wb, hi: 'Welcome back' + nm, away: 'It’s been ' + day.wb + ' days. Nothing’s been lost.', where: r ? 'You’re still on week ' + (p.from + p.at) + ', “' + r.t + '”, exactly where you left it.' : 'Everything you’ve learned is still here.',
      easy: () => { this.state.day = this.keep({ wb: 0, ten: true }); this.setState({ i: this.next(day.done) }); }, carry: () => this.setState({ day: this.keep({ wb: 0 }) }),
      wk: r ? 'Week ' + (p.from + p.at) + ' of ' + (p.from + p.weeks) + '. This week’s goal' : 'Plan finished', goal: r ? r.can : 'Choose what comes next', pr: (r ? Math.round((p.at - 1) / p.weeks * 100) : 100) + '%',
      going: !all && !!r, allDone: all && !!r, over: !r, total: Log.say(Log.on(Store.today())) + ' today. Rest is part of it, so see you tomorrow.', status: (day.done.includes(k) ? 'Done already. Go again?' : k === this.next(day.done) ? 'Next up, ' + this.mins(k) + ' minutes' : 'Later today, ' + this.mins(k) + ' minutes') + (day.ten ? '. An easy ten minutes today' : ''),
      name: v[0], how: v[1], link: v[2], hasLink: !!v[2], linkL: v[2][0] === '#' ? 'Open it' : 'Open it in a new tab', tgt: v[2][0] === '#' ? undefined : '_blank',
      go: () => this.start(), goLabel: (on ? 'Pause' : 'Start') + clock, tick: () => this.finish(), swap: () => this.setState({ day: this.keep({ alt: this.S.map((x, m) => (m === k ? ((day.alt[m] || 0) + 1) % 3 : day.alt[m] || 0)) }) }),
      due: due > 0, dueL: due === 1 ? '1 to go over from before' : due + ' to go over from before',
      steps: this.list().map((m) => ({ n: this.S[m][0], m: this.mins(m) + ' min', on: m === i, go: () => { clearInterval(this.timer); this.setState({ i: m, on: false }); }, done: day.done.includes(m), todo: !day.done.includes(m), fw: m === i ? 600 : 400, tc: m === i ? '#1F2B2D' : '#56666A', rc: m === i ? 'var(--a)' : '#7C8C8E' })) };
  }
}

// ---------- practise
class Practise extends Page {
  constructor(props) {
    super(props); this.due = Review.due(); this.state = { open: false, a: this.due.length ? -2 : -1, b: -1, way: 0, live: false, deck: [], n: 0, got: 0, shown: false, rec: false, sec: 0 };
    const g = (Store.get('gaps') || []).filter((x) => x[1]), les = this.lessonArea();
    this.B = [...Content.bank, ...(les ? [les] : []), ...(g.length ? [['What I couldn’t say', [['My list', g.map((x) => [x[0], 'In French', [x[1]]])]]]] : [])];
  }
  componentWillUnmount() { clearInterval(this.timer); }
  items(a, b) { const all = a < 0 ? this.B.flatMap((x) => x[1].flatMap((y) => this.mix(y[1]).slice(0, 3))) : b < 0 ? this.B[a][1].flatMap((y) => this.mix(y[1]).slice(0, 12)) : this.B[a][1][b][1]; return this.mix(all); }
  begin() { const s = this.state, sen = s.way === 1, pool = s.a === -2 ? this.mix(Review.due()) : this.items(s.a, s.b); this.setState({ live: true, deck: pool.filter((x, k, l) => !sen || !x[3] || l.findIndex((y) => y[3] === x[3]) === k).slice(0, s.a === -2 ? 20 : s.way === 2 ? 9 : 10), n: 0, got: 0, shown: false, rec: false, sec: 0 }); }
  renderVals() {
    const s = this.state, speak = s.way === 2, sen = s.way === 1, c = s.deck[0], stop = () => clearInterval(this.timer), due = Review.due().length;
    const area = s.a === -2 ? 'To go over' : s.a < 0 ? 'A bit of everything' : this.B[s.a][0] + (s.b < 0 ? '' : ', ' + this.B[s.a][1][s.b][0]);
    const step = (ok) => () => { if (ok) { if (!s.miss || !s.miss.includes(c)) Review.hit(c); } else Review.miss(c); this.setState({ miss: ok ? s.miss : (s.miss || []).concat([c]), deck: ok ? s.deck.slice(1) : s.deck.slice(1).concat([c]), got: s.got + (ok ? 1 : 0), shown: false }); };
    const sc = sen && c && c[3], plain = this.B[s.a] && !this.B[s.a][1].some((x) => x[1].some((y) => y[3]));
    return { open: s.open, menu: () => this.setState((q) => ({ open: !q.open })), needs: sen && plain, setup: !s.live, live: s.live && !!c, done: s.live && !c, area,
      areas: (due || s.a === -2 ? [['To go over, ' + due, -2]] : []).concat([['A bit of everything', -1]], this.B.map((x, k) => [x[0], k])).map(([n, k]) => ({ ...this.pill(n, s.a === k, () => this.setState({ a: k, b: -1 })), sub: s.a === k && k >= 0, w: s.a === k ? 600 : 400, tc: s.a === k ? '#1F2B2D' : '#56666A', tr: s.a === k && k >= 0 ? 'rotate(180deg)' : 'none', arr: k >= 0 })),
      subs: s.a < 0 ? [] : [['All of it', -1]].concat(this.B[s.a][1].map((x, k) => [x[0], k])).map(([n, k]) => this.pill(n, s.b === k, () => this.setState({ b: k }))),
      ways: [['Quick cards', 'One word at a time'], ['Sentence cards', 'The same word, in a real sentence'], ['Speak', 'Use three at a time in your own sentences']].map((x, k) => this.opt(x[0], x[1], s.way === k, () => this.setState({ way: k }))),
      begin: () => this.begin(), change: () => { stop(); this.setState({ live: false, rec: false, a: s.a === -2 && !due ? -1 : s.a }); }, cards: s.live && !!c && !speak, speak: s.live && !!c && speak, count: s.got + ' of ' + (s.got + s.deck.length) + ' done', pw: Math.round(s.got / Math.max(1, s.got + s.deck.length) * 100) + '%',
      en: c ? (sc ? c[4] : c[0]) : '', hint: c ? (sc ? 'Say it in French, using “' + (/, with /.test(c[0]) ? c[0].split(',')[0] : c[2][0]) + '”' : c[1]) : '', fr: c && s.shown ? (sc ? c[3] : c[2][0]) : '', also: !!(c && s.shown && c[3] && !sc), ex: c && c[3] ? c[3] : '',
      hid: !s.shown, shown: s.shown, reveal: () => this.setState({ shown: true }), knew: step(true), notyet: step(false),
      three: s.deck.slice(0, 3).map((x) => ({ fr: x[2][0], en: /^(In French|Write)/.test(x[1]) ? x[0] : x[1] })), three2: () => { stop(); this.setState({ deck: s.deck.slice(3), got: s.got + Math.min(3, s.deck.length), rec: false, sec: 0 }); },
      clock: Math.floor(s.sec / 60) + ':' + String(s.sec % 60).padStart(2, '0'), recLabel: s.rec ? 'Stop' : 'Start the timer', rec: () => { stop(); if (!s.rec) this.timer = setInterval(() => this.setState((z) => ({ sec: z.sec + 1 })), 1000); this.setState({ rec: !s.rec, sec: s.rec ? s.sec : 0 }); } };
  }
}

// ---------- options
class Options extends Page {
  constructor(props) { super(props); const me = Store.get('me') || {}; this.state = { open: false, name: me.name || '', th: me.th || 0, msg: '', sure: false }; }
  keep(x) { this.setState(x); const s = { ...this.state, ...x }; Store.set('me', { name: s.name.trim(), th: s.th }); }
  save() {
    if (window.PREVIEW) return this.setState({ msg: 'This works on your own copy of the site, not in the preview.' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(Store.all())], { type: 'application/json' })); a.download = 'wordiverse-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); this.setState({ msg: 'Saved to your downloads as wordiverse-backup.json.' });
  }
  load2(e) { const f = e.target.files[0]; e.target.value = ''; if (!f) return; f.text().then((t) => { const n = Store.restore(JSON.parse(t)); App.today = null; const me = Store.get('me') || {}; this.setState({ name: me.name || '', th: me.th || 0, msg: n ? 'Your progress is back.' : 'That isn’t a Wordiverse backup.' }); }).catch(() => this.setState({ msg: 'That isn’t a Wordiverse backup.' })); }
  renderVals() {
    const s = this.state;
    return { open: s.open, menu: () => this.setState((q) => ({ open: !q.open })), name: s.name, tn: (e) => this.keep({ name: e.target.value }), msg: s.msg, save: () => this.save(), pick: (e) => this.load2(e), ask: !s.sure, sure: s.sure, wipe: () => this.setState({ sure: true }), keepIt: () => this.setState({ sure: false }), gone: () => { Store.clear(); App.today = null; location.hash = 'setup'; },
      looks: THEMES.map((x, k) => ({ ...this.opt(x[0], '', s.th === k, () => this.keep({ th: k })), g1: x[1], g2: x[5], g3: x[2], ob: s.th === k ? 'var(--a)' : 'transparent' })) };
  }
}

// ---------- read
class Read extends Page {
  constructor(props) { super(props); this.id = Content.reads[App.arg] ? App.arg : ''; this.state = { open: false, all: false, shown: [] }; }
  renderVals() {
    const s = this.state, t = this.id && Content.reads[this.id], past = Content.topics.findIndex((m) => m[0] === this.id) >= Content.topics.findIndex((m) => m[0] === 'did');
    return { open: s.open, menu: () => this.setState((q) => ({ open: !q.open })), one: !!t, many: !t, title: t ? t.title : '', from: t ? 'Goes with “' + Content.lessons[this.id].title + '”' : '', lesson: '#lesson-' + this.id, news: !!t && past, label: s.all ? 'Hide the English' : 'Show the English', flip: () => this.setState({ all: !s.all, shown: [] }),
      lines: t ? t.lines.map((l, k) => ({ fr: l[0], en: l[1], on: s.all || s.shown.includes(k), go: () => this.setState({ shown: s.shown.includes(k) ? s.shown.filter((x) => x !== k) : s.shown.concat([k]) }) })) : [],
      reads: Content.topics.map((m) => ({ n: Content.reads[m[0]].title, d: m[1], h: '#read-' + m[0] })) };
  }
}

// ---------- record
class Record extends Page {
  constructor(props) { super(props); this.state = { open: false, undo: 0 }; }
  renderVals() {
    const s = this.state, t = Store.today(), monday = t - (t + 3) % 7, l = Log.all(), days = Object.keys(l).map(Number).filter((d) => l[d] >= 30), sum = (a) => a.reduce((n, d) => n + l[d], 0), week = days.filter((d) => d >= monday), date = (d, o) => new Date(d * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
    const add = (m) => () => { Log.add(m * 60); this.setState({ undo: s.undo + m }); }, n = (a) => a.length + (a.length === 1 ? ' day' : ' days');
    return { open: s.open, menu: () => this.setState((q) => ({ open: !q.open })), week: n(week) + ', ' + Log.say(sum(week)), all: n(days) + ', ' + Log.say(sum(days)), none: !days.length, some: days.length > 0,
      heads: ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => ({ x })),
      cells: Array.from({ length: 28 }, (_, k) => { const d = monday - 21 + k, on = days.includes(d); return { n: date(d, { day: 'numeric' }), aria: date(d, { weekday: 'long', day: 'numeric', month: 'long' }) + (d > t ? '' : on ? ', ' + Log.say(l[d]) : ', no study'), bg: on ? 'var(--a)' : 'transparent', fg: on ? '#FFFFFF' : '#56666A', bd: d === t ? 'var(--a)' : 'transparent', w: d === t || on ? 600 : 400 }; }),
      recent: days.sort((a, b) => b - a).slice(0, 7).map((d) => ({ d: d === t ? 'Today' : d === t - 1 ? 'Yesterday' : date(d, { weekday: 'long', day: 'numeric', month: 'long' }), m: Log.say(l[d]) })),
      add10: add(10), add30: add(30), canUndo: s.undo > 0, undo: () => { Log.add(-s.undo * 60); this.setState({ undo: 0 }); }, msg: s.undo ? s.undo + ' minutes added to today.' : '' };
  }
}

