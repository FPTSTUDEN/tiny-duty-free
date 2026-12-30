/* Limits only. No rule below names a service: the crowd meets these numbers and the result is whatever happens.
   does: the job · many: how many at once · speed: how much of a full processor it gets · shared: a place is only taken while it computes, so people who wait can share it
   budget: seconds of computing one reply may use · start: seconds to start · doze: seconds without visitors before it has to start again
   stays: how long one program, shared by everyone, stays up between two messages · inside: only works together with that service
   hop: seconds before a line hands work on · room: how much work can wait in it · reads: orders it can go through per second to work out a total */
const DAY = 28800;
const SVC = {
  workers:    { name: 'Workers',    does: 'code',  many: 1000, speed: 1,  budget: .01,      start: 0,  doze: 0,   stays: 0 },
  lambda:     { name: 'Lambda',     does: 'code',  many: 50,   speed: 1,  budget: 1800,     start: 1,  doze: 0,   stays: 0, card: 1 },
  render:     { name: 'Render',     does: 'code',  many: 1,    speed: .1, budget: Infinity, start: 60, doze: 900, stays: 900, shared: 1 },
  cloudrun:   { name: 'Cloud Run',  does: 'code',  many: 100,  speed: 1,  budget: 3600,     start: 2,  doze: 900, stays: 900, shared: 1, card: 1 }, // up to 100 copies, one processor each. A copy takes 80 people while they wait, more than any crowd here. start is a guess
  durable:    { name: 'Durable Objects', does: 'room', many: 1, speed: 1, budget: 30,       start: 0,  doze: 0,   stays: Infinity, shared: 1, inside: 'workers', reads: 100000 },
  queues:     { name: 'Queues',     does: 'line',  room: 1000, hop: 5 },
  cloudfront: { name: 'CloudFront', does: 'copy',  many: 1000, speed: 1,  start: 0, doze: 0, card: 1 },
  d1:         { name: 'D1',         does: 'keep',  many: 1,    speed: 1,  start: 0, doze: 0, reads: 100000 },
  neon:       { name: 'Neon',       does: 'keep',  many: 20,   speed: 1,  start: 1, doze: 300, reads: 100000 },
  dynamo:     { name: 'DynamoDB',   does: 'keep',  many: 100,  speed: 1,  start: 0, doze: 0, reads: 10, card: 1 },
};
/* a piece of work is { cpu: seconds of computing on a full processor, wait: seconds spent waiting for something else } */
const takes = (s, j) => j.wait + j.cpu / SVC[s].speed; // from start to finish, for one
const holds = (s, j) => SVC[s].shared ? j.cpu / SVC[s].speed : takes(s, j); // how long it keeps a place busy: a shared program can do other things while one job waits
const cap = (s, j, secs) => SVC[s].many * secs / holds(s, j); // how many get through in that time
const wakes = (s, o) => o.quiet > SVC[s].doze ? SVC[s].start : 0; // only asleep if nobody came for long enough
const msg = (n, o) => ({ cpu: o.talk.cpu + n * o.talk.send, wait: 0 }); // one message has to be sent on to everybody in the room
const crowd = (s, o) => { const { cpu, send, every } = o.talk; return (Math.sqrt(cpu * cpu + 4 * send * every * SVC[s].speed) - cpu) / (2 * send); }; // the most people whose messages it can keep up with
const kind = (o) => o.talk ? 'stay' : o.job.cpu > .01 ? 'big' : 'quick';
const later = (o) => kind(o) === 'big' && !o.now; // long work, and nobody has to stand there for it

/* where a number sits on its bar, from 0 to 1. Longer is always better. A card, the order and the tray all use the same bars */
const unit = (x) => Math.min(1, Math.max(0, x));
const AXIS = {
  many: (n) => unit(Math.log10(Math.max(1, n)) / 4), work: (n) => unit((Math.log10(Math.max(1e-9, n)) + 2.5) / 4), start: (n) => unit(1 - Math.log10(1 + n) / Math.log10(61)),
  stay: (n) => unit(Math.log10(1 + n) / 3.6), reads: (n) => unit(Math.log10(Math.max(1, n)) / 5),
};
/* what each step asks for. ok: from here on it can't be the problem. no: short of this it always is. In between, it depends on the rest of the tray */
function needs(people, o) {
  const b = Math.ceil(people / o.buyers), k = kind(o), enough = (n, secs) => ({ no: n * secs / (secs + o.arrive), ok: n * 2.5 }), left = k === 'stay' ? 0 : o.prompt - o.job.cpu - o.job.wait;
  return [
    { many: enough(people, o.prompt), start: { no: o.prompt, ok: 1 } },
    k === 'stay' ? { stay: { no: o.talk.every, ok: o.talk.every * 2 }, many: { no: people / 1.25, ok: people * 1.2 } }
      : { ...(k === 'big' ? { work: { no: o.job.cpu, ok: o.job.cpu * (o.now ? 2 : 1.25) } } : {}), many: enough(b, o.prompt), start: later(o) ? { any: 1 } : { no: left, ok: 1 }, ...(later(o) ? { after: 1 } : {}) },
    later(o) || k === 'stay' ? { many: { any: 1 } } : { many: enough(b, left), start: { no: left, ok: .5 } },
    ...(o.total ? [{ reads: { no: b * .8 / 2, ok: b / 2 } }] : []),
  ];
}
/* 2 = fine, 1 = maybe, 0 = no. has is null when nothing on the tray does it */
const state = (k, need, has) => { if (has === null || has === undefined) return 0; if (need === 1) return has ? 2 : 0; if (need.any) return 2; const w = k === 'start' ? -1 : 1; return has * w >= need.ok * w - 1e-9 ? 2 : has * w < need.no * w - 1e-9 ? 0 : 1; };
/* what the whole tray manages at each step, in the same units. Helpers change these numbers: a line gives the work time, page copies answer for the code */
/* people who load the page from the code use it up, so orders only get the time that is left before the last one is late */
const spare = (s, j, o, people) => Math.min(cap(s, j, o.prompt), Math.max(0, SVC[s].many * (o.arrive + 2 * o.prompt) - people * holds(s, o.page)) / holds(s, j));
function points(tray, o, people) {
  const { front, maker, copy, line, keep, host } = wire(tray, o), S = SVC, run = maker || front, by = [[copy, front], o.talk ? [host || front] : [front && run, front && line], [front && line, keep], [keep]], h = o.now ? o.prompt : line ? DAY : o.patience, stood = !(line && !o.now), left = (s, j) => copy || s !== front ? cap(s, j, o.prompt) : spare(s, j, o, people), queue = (n) => Math.ceil(people / o.buyers) > S[line].room ? Math.min(S[line].room, n) : n; // a line only limits anything once it is full
  const p = [
    { many: front ? cap(copy || front, o.page, o.prompt) : null, start: front ? Math.max(wakes(front, o), copy ? wakes(copy, o) : 0) : null },
    !front ? {} : o.talk ? { stay: host ? S[host].stays : 0, many: host ? crowd(host, o) : null }
      : { work: Math.min(S[run].budget, S[run].speed * h), many: stood ? left(run, o.job) : queue(left(front, o.take)), start: stood ? wakes(run, o) + (line ? S[line].hop + (run === front ? 0 : wakes(front, o)) : 0) : 0, after: line ? 1 : 0 },
    { many: !keep ? null : !stood ? queue(Infinity) : cap(keep, o.save, o.talk ? o.prompt : o.prompt - o.job.cpu - o.job.wait), start: !keep ? null : stood ? wakes(keep, o) : 0 },
    { reads: keep ? S[keep].reads : null },
  ];
  p.forEach((x, i) => x.by = by[i].filter((s, k, a) => s && a.indexOf(s) === k)); // who does each step
  return p;
}
const shelf = (o) => Object.keys(SVC).filter((s) => !o.off?.includes(s)); // what this customer can choose from
/* An order is people and work, nothing else. quiet: seconds since the last visitor */
const PAGE = { cpu: .0022, wait: .2 }, SAVE = { cpu: 0, wait: .1 };
const ORDERS = {
  shirts: { crowds: [10, 200, 1000], page: PAGE, take: PAGE, job: { cpu: 6, wait: 0 }, save: SAVE, buyers: 4, arrive: 1, patience: 10, prompt: 2, quiet: DAY, total: 1, care: 'guests', off: ['durable', 'cloudrun'] },
  booth: { crowds: [5, 40, 100], page: PAGE, take: PAGE, job: { cpu: 2, wait: 0 }, save: SAVE, buyers: 1, arrive: 1, patience: 10, prompt: 5, now: 1, quiet: DAY, total: 1, off: ['neon', 'durable'], care: 'closing' },
  chat: { crowds: [10, 50, 250], page: PAGE, take: PAGE, talk: { every: 5, times: 4, cpu: .001, send: .00003 }, save: SAVE, buyers: 1, arrive: 1, patience: 10, prompt: 2, quiet: 60, total: 1, off: ['neon', 'cloudrun'], care: 'quick' },
};
ORDERS.first = { ...ORDERS.shirts, crowds: [10], off: Object.keys(SVC).filter((s) => !['workers', 'lambda', 'queues', 'd1'].includes(s)) }; // the first day: the art club's morning with four cards
/* who does what: the quickest one for each job. Anything left over has nothing to do */
function wire(tray, o) {
  const has = (d) => tray.filter((s) => SVC[s].does === d), rate = (s, j) => Math.min(1000, cap(s, j, 1)), quick = (l, j) => l.sort((a, b) => rate(b, j) - rate(a, j) || wakes(a, o) - wakes(b, o)) /* past 1000 a second, being awake matters more */, codes = quick(has('code'), o.page), here = tray.filter((s) => !SVC[s].inside || tray.includes(SVC[s].inside));
  const front = codes[0], maker = o.talk ? undefined : codes.find((s) => SVC[s].budget >= o.job.cpu), copy = has('copy')[0], line = o.talk ? undefined : has('line')[0], keep = quick(here.filter((s) => SVC[s].reads), o.save)[0], host = o.talk ? here.filter((s) => SVC[s].stays > o.talk.every).sort((a, b) => crowd(b, o) - crowd(a, o))[0] : undefined;
  return { front, maker, copy, line, keep, host };
}
function simulate(tray, people, o) {
  const { front, maker, copy, line, keep, host } = wire(tray, o);
  const q = [], log = [], P = Array.from({ length: people }, (_, i) => ({ i, buys: i % o.buyers === 0, end: null })), N = {};
  let seq = 0, kept = 0, inLine = 0, ready = 0;
  const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const at = (t, f) => { let k = q.push([t, seq++, f]) - 1; while (k && before(q[k], q[k - 1 >> 1])) { const u = k - 1 >> 1; [q[k], q[u]] = [q[u], q[k]]; k = u; } };
  const pop = () => { const top = q[0], end = q.pop(); if (q.length) { q[0] = end; for (let k = 0; ;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < q.length && before(q[c], q[m])) m = c; if (m === k) break; [q[k], q[m]] = [q[m], q[k]]; k = m; } } return top; };
  const say = (t, i, where, how, why) => log.push({ t, i, where, how, why });
  tray.forEach((s) => N[s] = { free: SVC[s].many, up: null, first: [], later: [], peak: 0, crowd: 0 });
  /* which limits really kept somebody waiting, as step + limit. Only a visit that was late or given up counts, and only what took a fair part of it */
  const sore = new Set(), lag = (p, k, secs) => { const i = (p.paged ? 1 : 0) + k; p.lag[i] = (p.lag[i] || 0) + secs; };
  const hurt = (t, p) => {
    const j = p.now; if (j && !j.began) { const up = Math.min(t, Math.max(j.asked, N[j.s].up ?? t)), i = j.job === o.save ? 2 : p.paged ? 1 : 0, add = (k, n) => { if (n > 0) p.lag[i + k] = (p.lag[i + k] || 0) + n; }; add('start', up - j.asked); add('many', t - up); }
    const top = Math.max(0, ...Object.values(p.lag)); Object.entries(p.lag).forEach(([k, n]) => { if (n > .05 && n >= top / 3) sore.add(k); });
  };
  const finish = (t, p, how, where, why) => { if (p.end) return; if (how === 'left' && ['full', 'asleep', 'slowwork', 'slow', 'talk'].includes(why)) hurt(t, p); p.end = { how, where, why, t }; say(t, p.i, where, how, why); };
  const spend = (p, s, on, secs) => { if (!p.end && secs > 0) { p.part[s + '|' + on] = (p.part[s + '|' + on] || 0) + secs; const k = { asleep: 'start', full: 'many', hop: 'start', work: 'work' }[on]; if (p.saving) { if (k !== 'work') p.lag[2 + k] = (p.lag[2 + k] || 0) + secs; } else lag(p, k, secs); } }; // what this person's time went on
  const done = (j, t) => { j.done = 1; if (j.back || j.room || !j.p.end) j.then(t); }; // finished too late for someone who already left
  function next(t, s) {
    const n = N[s];
    if (n.up === null) { n.up = t + wakes(s, o); if (n.up > t) at(n.up, (u) => next(u, s)); }
    if (t < n.up) return;
    while (n.free && (n.first.length || n.later.length)) {
      const l = n.first.length ? n.first : n.later, k = n.talking ? l.findIndex((x) => !x.room) : 0; // a live room is one program, so its messages go one by one
      if (k < 0) break; const j = l.splice(k, 1)[0];
      if (j.gone) { if (j.back && s === maker) inLine--; continue; }
      j.began = 1; n.free--; if (j.room) n.talking = 1; j.p.saving = j.job === o.save; const up = Math.max(j.asked, n.up); spend(j.p, s, 'asleep', up - j.asked); spend(j.p, s, 'full', t - up); /* only the time until it was awake is sleep, the rest is the line */ if (j.job === o.job) spend(j.p, s, 'work', takes(s, j.job));
      n.peak = Math.max(n.peak, SVC[s].many - n.free);
      if (j.back && s === maker) inLine--;
      if (!j.room) say(t, j.p.i, s, j.back ? 'making' : 'in');
      at(t + holds(s, j.job), (u) => { n.free++; if (j.room) n.talking = 0; if (!SVC[s].shared || !j.job.wait) { done(j, u); } else at(u + j.job.wait, (v) => { done(j, v); }); next(u, s); });
    }
  }
  /* someone, or a piece of work, asks a service to do a job. A person who waits longer than their patience leaves, even if the job has begun. */
  function ask(t, s, p, job, then, back) {
    const n = N[s], j = { p, job, then, back, asked: t, s }; if (!p.end) p.now = j; (back ? n.later : n.first).push(j);
    say(t, p.i, s, back ? 'queued' : 'wait'); next(t, s);
    n.crowd = Math.max(n.crowd, n.first.filter((x) => !x.gone).length);
    if (!back) at(Math.max(t, p.since + o.patience), (u) => { if (!j.done && !p.end) { if (!j.began) j.gone = 1; finish(u, p, 'left', s, n.up > u ? 'asleep' : j.began && takes(s, j.job) > o.patience ? 'slowwork' : 'full'); } });
  }
  const seen = (t, p) => { if (t - p.since > o.prompt) hurt(t, p); if (t - p.since >= (p.wait || 0)) { p.wait = t - p.since; p.on = Object.entries(p.part).sort((a, b) => b[1] - a[1])[0]?.[0]; } };
  const happy = (t, p, s) => { seen(t, p); finish(t, p, p.wait > o.prompt ? 'waited' : 'served', s); };
  function save(t, p, back) { // the finished work has to be kept somewhere
    if (!keep && !p.end && t - p.since > o.prompt) hurt(t, p);
    if (!keep) return p.end = null, finish(t, p, 'left', maker, 'unkept');
    ask(t, keep, p, o.save, (u) => { kept++; ready = u; if (back) say(u, p.i, keep, 'kept'); if (!back || o.now) happy(u, p, keep); }, back);
  }
  function buy(t, p) {
    p.since = t; p.part = {}; p.lag = {}; p.paged = 1;
    if (line) return ask(t, front, p, o.take, (u) => { // the code only takes the order; the work waits in line
      if (inLine >= SVC[line].room) return finish(u, p, 'left', line, 'noroom');
      inLine++; say(u, p.i, line, o.now ? 'stands' : 'lined'); if (!o.now) happy(u, p, line);
      if (!maker) { inLine--; p.end = null; return finish(u + 1, p, 'left', front, 'toolong'); }
      if (o.now) at(p.since + o.patience, (v) => { if (!p.end) finish(v, p, 'left', line, 'slow'); });
      spend(p, line, 'hop', SVC[line].hop); at(u + SVC[line].hop, (h) => ask(h, maker, p, o.job, (v) => save(v, p, 1), 1));
    });
    if (!maker) return ask(t, front, p, { cpu: 0, wait: .3 }, (u) => finish(u, p, 'left', front, 'toolong'));
    ask(t, maker, p, o.job, (u) => save(u, p));
  }
  /* a live room: everybody stays, says something now and then, and each message goes to everyone. A person is as happy as their slowest message */
  function join(t, p) {
    p.since = t; p.part = {}; p.lag = {}; p.paged = 1;
    if (!host) return finish(t + o.talk.every, p, 'left', front, 'alone');
    say(t, p.i, host, 'joined'); let open = o.talk.times, slow = 0;
    for (let k = 0; k < o.talk.times; k++) at(t + o.talk.every * (k + p.i * .618034 % 1), (u) => {
      if (p.end) return; const n = N[host], j = { p, job: msg(people, o), asked: u, room: 1 }; n.first.push(j);
      const over = (v) => { if (v - u > o.prompt) sore.add('1many'); p.wait = Math.max(p.wait || 0, v - u); if (p.wait > slow) { slow = p.wait; p.on = host + '|talk'; } };
      j.then = (v) => { over(v); if (!--open && !p.end) { finish(v, p, p.wait > o.prompt ? 'waited' : 'served', host); if (keep) ask(v, keep, p, o.save, (x) => { kept++; ready = x; say(x, p.i, keep, 'kept'); }, 1); else { p.end = null; finish(v, p, 'left', host, 'unkept'); } } };
      next(u, host); n.crowd = Math.max(n.crowd, n.first.length); at(u + o.patience, (v) => { if (!j.done && !p.end) { if (!j.began) j.gone = 1; sore.add('1many'); finish(v, p, 'left', host, 'talk'); } });
    });
  }
  P.forEach((p) => at(p.i * o.arrive / people, (t) => {
    p.since = t; p.part = {}; p.lag = {}; say(t, p.i, 'door', 'come');
    if (!front) return finish(t + 1, p, 'left', 'door', 'nocode');
    ask(t, copy || front, p, o.page, (u) => { seen(u, p); o.talk ? join(u, p) : p.buys ? buy(u, p) : happy(u, p, copy || front); });
  }));
  let t = 0;
  while (q.length) { const [u, , f] = pop(); t = u; f(u); }
  const club = { secs: kept ? kept / SVC[keep].reads : 0, kept }; // closing time: the club asks for one total over everything that was kept
  club.how = !kept ? 'none' : club.secs > o.patience ? 'left' : club.secs > 2 ? 'waited' : 'served';
  if (!o.total) club.how = 'skip';
  if (kept && o.total) { say(t + 1, 'club', keep, 'ask'); t += 1 + Math.min(club.secs, o.patience); say(t, 'club', keep, 'told'); }
  log.sort((a, b) => a.t - b.t);
  const count = (h) => P.filter((p) => p.end?.how === h).length, why = {};
  P.forEach((p) => { if (p.end.how === 'left') { const k = p.end.where + '|' + p.end.why; why[k] = (why[k] || 0) + 1; } });
  return { served: count('served'), waited: count('waited'), left: count('left'), club, why, sore, log, N, end: t, P, ready, wiring: { front, maker, copy, line, keep, host } };
}
/* ---- the dealer: a kind of shop only limits what its numbers can be ---- */
const big = (cpu) => ({ cpu, wait: 0 }), quickly = (wait) => ({ cpu: .003, wait }); // quick work is mostly waiting for something else to answer
const SHOPS = {
  shirts: { job: [4, 6].map(big), buyers: [2, 4, 10] }, books: { job: [5, 6].map(big), buyers: [2, 4, 10] }, cakes: { job: [.3, .5].map(quickly), buyers: [1, 2, 4] }, lost: { job: [.3, .5].map(quickly), buyers: [4, 10] },
  booth: { job: [2, 3].map(big), buyers: [1, 2], now: 1 }, tickets: { job: [.3, .5].map(quickly), buyers: [1, 2], now: 1 }, songs: { job: [2, 3].map(big), buyers: [2, 4], now: 1 }, fortune: { job: [.3, .5].map(quickly), buyers: [1, 2], now: 1 },
  chat: { talk: 1, buyers: [1] },
};
const CROWDS = [[5, 8, 10, 15, 20], [30, 40, 50, 60, 80, 100, 120, 150, 200], [100, 150, 200, 250, 300, 400, 600, 800, 1000]];
const trays = (o, max = 4) => { const K = shelf(o), out = []; for (let m = 1; m < 1 << K.length; m++) { const t = K.filter((_, i) => m >> i & 1); if (t.length <= max) out.push(t); } return out; };
const states = (tray, people, o) => { const has = points(tray, o, people), out = []; needs(people, o).forEach((r, i) => Object.entries(r).forEach(([k, n]) => out.push([i + k, state(k, n, has[i][k])]))); return out; };
/* trays that only differ in something nobody uses give the same day, so each day is only run once */
const days = new WeakMap(), day = (tray, people, o) => { let m = days.get(o); if (!m) days.set(o, m = new Map()); const k = people + '|' + Object.values(wire(tray, o)); if (!m.has(k)) { const { served, waited, left, club, sore } = simulate(tray, people, o); m.set(k, { served, waited, left, club, sore }); } return m.get(k); };
/* what a tray falls short of. The bars settle most of it, and a "maybe" is settled by running it: it only counts if it really kept somebody waiting */
function unmet(tray, people, o) {
  const st = states(tray, people, o), no = st.filter((x) => !x[1]).map((x) => x[0]), maybe = st.filter((x) => x[1] === 1).map((x) => x[0]);
  if (!maybe.length) return no;
  const x = day(tray, people, o), late = x.left || x.waited, slow = x.club.how !== 'served';
  const real = maybe.filter((k) => k[0] === '3' ? slow : late && x.sore.has(k)), found = [...no, ...real].some((k) => k[0] !== '3');
  return [...no, ...(late && !found ? maybe.filter((k) => k[0] !== '3' || slow) : real)]; // somebody was late, so something has to answer for it
}
const possible = (people, o) => { const s = trays(o).map((t) => [t, states(t, people, o)]).filter(([, x]) => x.every((y) => y[1])); return s.some(([, x]) => x.every((y) => y[1] === 2)) || s.some(([t]) => !unmet(t, people, o).length); };
/* does a list of shortfalls leave what the customer cares about alone? The total is the last step, everything before it is about the guests. But there is only something to add up if the work gets done at all */
const cared = (gaps, o) => o.care === 'closing' ? !gaps.some((g) => g[0] === '3' || ['1work', '1stay'].includes(g)) : !gaps.some((g) => g[0] !== '3');
/* the trays nobody can beat: they do what the customer cares about, and no other tray does the same and more */
const BEAR = .2; // whatever they care about, nobody is happy when more than this share of their guests is lost
const pleased = (x, people, o) => x.left <= people * (o.care === 'closing' ? BEAR : 0) && (o.care !== 'quick' || !x.waited) && (o.care !== 'closing' || x.club.how === 'served');
function best(people, o) { // fewest certain shortfalls first, so a day only has to be run for trays that nothing beats yet
  const won = [], beats = (h, g) => h.length < g.length && h.every((x) => g.includes(x));
  trays(o).map((t) => [t, states(t, people, o).filter((x) => !x[1]).map((x) => x[0])]).filter(([, g]) => cared(g, o)).sort((a, b) => a[1].length - b[1].length).forEach(([t, no]) => {
    if (won.some(([, h]) => beats(h, no))) return;
    const g = unmet(t, people, o); if (cared(g, o) && !won.some(([, h]) => beats(h, g)) && (!g.length || pleased(day(t, people, o), people, o))) won.push([t, g]);
  });
  /* and on the day itself: nobody else lost, the owner no worse off, and clearly more guests served in time */
  const DAYS = new Map(won.map(([t]) => [t, day(t, people, o)])), ask = { served: 2, skip: 2, waited: 1 }, tops = (a, b) => a.left <= b.left && (ask[a.club.how] || 0) >= (ask[b.club.how] || 0) && a.served >= b.served + people * .1;
  return won.filter(([t, g]) => !won.some(([u, h]) => beats(h, g) || tops(DAYS.get(u), DAYS.get(t))));
}
const lean = (list) => list.filter(([t]) => !list.some(([u]) => u.length < t.length && u.every((s) => t.includes(s))));
function deal(seed) {
  let a = seed >>> 0; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, pick = (l) => l[Math.floor(rnd() * l.length)];
  const hard = rnd() < .3; // about one in three has no perfect tray
  for (let tries = 1; ; tries++) {
    const shop = pick(Object.keys(SHOPS)), k = SHOPS[shop], job = k.job && pick(k.job), K = Object.keys(SVC).filter((s) => s !== 'cloudrun'), off = ['cloudrun', ...(k.talk ? [] : ['durable'])]; // Cloud Run waits until its start time is settled
    for (let n = 1 + Math.floor(rnd() * 3) + (k.talk ? 1 : 0); n; n--) { const s = pick(K); if (!off.includes(s)) off.push(s); }
    const o = { shop, page: PAGE, take: PAGE, ...(k.talk ? { talk: { ...ORDERS.chat.talk } } : { job }), save: SAVE, quiet: k.talk ? 60 : DAY, buyers: pick(k.buyers), arrive: 1, patience: 10, prompt: k.talk ? 2 : k.now ? Math.max(3, 2 * job.cpu + 1) : 3, ...(k.now ? { now: 1 } : {}), ...(rnd() < .7 ? { total: 1 } : {}), off };
    o.care = o.total && rnd() < .5 ? 'closing' : rnd() < .5 ? 'guests' : 'quick';
    o.crowds = []; for (const c of CROWDS) { const l = c.filter((n) => n >= 2 * (o.crowds.at(-1) || 0)); if (l.length) o.crowds.push(pick(l)); }
    if (o.crowds.length < 3) continue;
    const end = o.crowds[2]; if (possible(end, o) === hard) continue; // the quick question first
    const win = best(end, o); if (!win.length || !best(o.crowds[1], o).length) continue;
    const few = lean(win), early = lean(best(o.crowds[0], o)); // the crowd has to matter: some tray that was right in the morning is wrong by evening
    if (few.some(([t]) => t.length < 2) || few.length > 5 || !early.some(([t]) => !win.some(([u]) => u.join() === t.join()))) continue;
    return { ...o, seed, tries };
  }
}
if (typeof module !== 'undefined') module.exports = { day, wire, AXIS, cap, kind, later, state, states, pleased, BEAR, deal, best, lean, trays, unmet, cared, shelf, possible, needs, points, SVC, ORDERS, simulate };
