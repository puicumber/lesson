// Progress tracking for exercise pages.
// Saves every answer (not only finished exercises), keeps a local copy,
// retries failed saves, flushes when the page is closed, and restores answers on return.
(function () {
  const C = window.PORTAL_CONFIG || {};
  const P = window.Portal;
  const explicitOnly = document.currentScript?.hasAttribute("data-explicit-portal-code");
  const explicitCode = explicitOnly && new URLSearchParams(location.search).get("c")?.trim();
  const code = (!explicitOnly || explicitCode) && P && P.code ? P.code() : null;
  const online = !!(C.url && C.key && code);
  let SET = "";
  const ex = {};          // ex name -> {answers:{}, score, total, final, extra}
  const timers = {};
  const status = [];      // listeners
  let state = "idle";

  const lsKey = k => "trk:" + (code || "anon") + ":" + k;
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(lsKey(k)) || "null"); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(lsKey(k), JSON.stringify(v)); } catch (e) {} };
  const QKEY = "trk-queue:" + (code || "anon");
  const qGet = () => { try { return JSON.parse(localStorage.getItem(QKEY) || "[]"); } catch (e) { return []; } };
  const qSet = q => { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(-50))); } catch (e) {} };

  function setState(s) { state = s; status.forEach(f => { try { f(s); } catch (e) {} }); }

  async function send(body, keepalive) {
    const r = await fetch(C.url + "/rest/v1/rpc/log_result", {
      method: "POST", keepalive: !!keepalive,
      headers: { "Content-Type": "application/json", apikey: C.key },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error("save failed " + r.status);
  }
  // Keep the latest unsent snapshot per activity, including while a request is in flight.
  const pending = new Map();
  let draining = false;
  const pendingPrefix = QKEY + ':';
  function stage(body) {
    const key = pendingPrefix + body.p_activity;
    pending.set(key, body);
    try { localStorage.setItem(key, JSON.stringify(body)); } catch (e) {}
  }
  async function drainQueue(keepalive = false) {
    if (!online || draining) return;
    draining = true;
    try {
      const queued = new Map();
      for (const body of qGet()) queued.set(pendingPrefix + body.p_activity, body);
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key?.startsWith(pendingPrefix)) queued.set(key, JSON.parse(localStorage.getItem(key)));
        }
      } catch (e) {}
      for (const [key, body] of pending) {
        if ((queued.get(key)?.p_details?.ts || 0) <= body.p_details.ts) queued.set(key, body);
      }
      if (!queued.size) return;
      setState("saving");
      let failed = false;
      for (const [key, body] of queued) {
        if (!body) continue;
        try {
          await send(body, keepalive);
          if (pending.get(key) === body) pending.delete(key);
          qSet(qGet().filter(row => row.p_activity !== body.p_activity || (row.p_details?.ts || 0) > body.p_details.ts));
          try {
            const latest = JSON.parse(localStorage.getItem(key));
            if (latest?.p_details?.ts === body.p_details.ts) localStorage.removeItem(key);
          } catch (e) {}
        } catch (e) { failed = true; }
      }
      setState(failed ? "offline" : "saved");
    } finally { draining = false; }
  }

  let lastSnapshot = 0;
  function body(name, timestamp) {
    const e = ex[name];
    const answers = Object.values(e.answers);
    const wrong = answers.filter(a => a.ok === false || a.fok === false).map(a => a.c ? `${a.q} → ${a.c}` : a.q);
    const details = Object.assign({}, e.extra || {}, { answers: e.answers, wrong, partial: !e.final, ts: timestamp });
    return { p_code: code, p_activity: SET + "/" + name, p_score: e.score || 0, p_total: e.total || 0, p_details: details };
  }
  function persist(name, now) {
    const e = ex[name];
    lastSnapshot = Math.max(Date.now(), lastSnapshot + 1);
    lsSet(name, { answers: e.answers, score: e.score, total: e.total, final: e.final, extra: e.extra, ts: lastSnapshot });
    if (!online) return;
    stage(JSON.parse(JSON.stringify(body(name, lastSnapshot))));
    clearTimeout(timers[name]);
    if (now) { delete timers[name]; drainQueue(); }
    else timers[name] = setTimeout(() => { delete timers[name]; drainQueue(); }, 3000);
  }
  function flush() { drainQueue(true); }
  addEventListener("pagehide", flush);
  addEventListener("online", () => drainQueue());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
    else drainQueue();
  });
  if (online) setInterval(() => drainQueue(), 15000);

  function get(name) {
    if (!ex[name]) ex[name] = { answers: {}, score: 0, total: 0, final: false, extra: {} };
    return ex[name];
  }

  window.Track = {
    online,
    // Load saved answers (server + local, newest wins). Resolves to {exName: {answers, score, total, final, extra}}
    async init(set) {
      SET = set;
      let server = {}, cutoff=0;
      if (online) {
        try {
          const r = await fetch(C.url + "/rest/v1/rpc/get_portal", { method: "POST", headers: { "Content-Type": "application/json", apikey: C.key }, body: JSON.stringify({ p_code: code }) });
          if (r.ok) { const d = await r.json(); server = (d && d.state) || {}; }
          const reset=await fetch(C.url+"/rest/v1/rpc/desk_reset_time",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.key},body:JSON.stringify({p_code:code,p_set:set})});
          if(reset.ok)cutoff=Number(await reset.json())||0;
        } catch (e) {}
      }
      drainQueue();
      const out = {};
      const names = new Set();
      Object.keys(server).forEach(k => { if (k.startsWith(set + "/")) names.add(k.slice(set.length + 1)); });
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || ""; const pre = "trk:" + (code || "anon") + ":";
        if (k.startsWith(pre)) names.add(k.slice(pre.length));
      }
      names.forEach(n => {
        const s = server[set + "/" + n];
        let l = lsGet(n);
        if(cutoff && l && (l.ts||0)<=cutoff) l=null;
        let pick = null;
        if (s && l) pick = (l.ts || 0) > (s.ts || 0) ? l : { answers: s.answers || {}, score: null, total: null, final: !s.partial, extra: s };
        else if (s) pick = { answers: s.answers || {}, score: null, total: null, final: !s.partial, extra: s };
        else pick = l;
        if (pick) { out[n] = pick; const e = get(n); e.answers = pick.answers || {}; e.final = !!pick.final; e.extra = pick.extra || {}; if (pick.score != null) e.score = pick.score; if (pick.total != null) e.total = pick.total; }
      });
      return out;
    },
    // Record one answer. q = question text, a = what the student gave, c = correct answer.
    answer(name, idx, q, a, c, ok, score, total) {
      const e = get(name);
      // Keep the student's first answer when they change it later (f = first answer, fok = was it right).
      const prev = e.answers[idx], rec = { q, a, c, ok };
      if (prev) {
        if (prev.f !== undefined) { rec.f = prev.f; rec.fok = prev.fok; }
        else if (prev.a !== a) { rec.f = prev.a; rec.fok = prev.ok; }
      }
      e.answers[idx] = rec;
      e.score = score; e.total = total;
      persist(name, false);
    },
    // Mark an exercise as finished and save immediately.
    finish(name, score, total) { const e = get(name); e.score = score; e.total = total; e.final = true; persist(name, true); },
    // Save extra data (e.g. learned flashcards).
    extra(name, data, score, total) { const e = get(name); e.extra = Object.assign({}, e.extra, data); e.score = score; e.total = total; persist(name, false); },
    reset(name) {
      clearTimeout(timers[name]);
      delete timers[name];
      const key = pendingPrefix + SET + "/" + name;
      pending.delete(key);
      try { localStorage.removeItem(key); } catch (e) {}
      qSet(qGet().filter(row => row.p_activity !== SET + "/" + name));
      ex[name] = { answers: {}, score: 0, total: 0, final: false, extra: {} }; lsSet(name, null); },
    onStatus(f) { status.push(f); f(state); }
  };
})();
