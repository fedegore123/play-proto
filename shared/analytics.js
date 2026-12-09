// Local-only analytics for studio prototypes. No network calls.
// Storage: localStorage key "studio_analytics_v1" -> array of events.
(function (global) {
  const KEY = 'studio_analytics_v1';
  const sessionId = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let gameId = 'unknown';
  let source = 'founder'; // founder | qa_auto | player | preview
  let tester = null;      // anonymous tester code, e.g. T01 (never a name)
  let playtest = null;    // playtest run id (?pt=...), groups one test session
  let seq = 0;            // per-session event counter -> unique event id
  const t0 = Date.now();
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('src')) source = q.get('src');
    if (q.get('tester')) tester = q.get('tester').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 12);
    if (q.get('pt')) playtest = q.get('pt').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
  } catch (e) {}

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }
  function save(arr) {
    try { localStorage.setItem(KEY, JSON.stringify(arr.slice(-20000))); } catch (e) {}
  }
  function track(name, data) {
    if (source === 'preview') return null; // portal thumbnails must not pollute analytics
    const d = Object.assign({}, data || {}); if (d.id != null) { d.uid = d.id; delete d.id; } // 'id' is reserved for the event id
    const ev = Object.assign({ id: sessionId + '-' + (seq++), game: gameId, event: name, t: Date.now(), session: sessionId, source, tester, playtest }, d);
    const arr = load();
    if (arr.length && arr[arr.length - 1].id === ev.id) return ev; // dedupe
    arr.push(ev); save(arr);
    return ev;
  }
  function init(id) {
    gameId = id;
    track('game_start');
    let ended = false;
    const end = () => { if (!ended) { ended = true; track('session_end', { durMs: Date.now() - t0 }); } };
    addEventListener('pagehide', end);
    addEventListener('beforeunload', end);
  }
  function all(filterGame) {
    const seen = new Set();
    const a = load().filter(e => { if (!e.id) return true; if (seen.has(e.id)) return false; seen.add(e.id); return true; });
    return filterGame ? a.filter(e => e.game === filterGame) : a;
  }
  function summary(id) {
    const ev = all(id);
    const s = { events: ev.length, sessions: new Set(ev.map(e => e.session)).size, levels: {} };
    ev.forEach(e => {
      if (e.level == null) return;
      const L = s.levels[e.level] || (s.levels[e.level] = { starts: 0, completes: 0, fails: 0, restarts: 0, mistakes: 0, actions: 0, bestTimeMs: null });
      if (e.event === 'level_start') L.starts++;
      if (e.event === 'level_complete') { L.completes++; if (e.timeMs != null) L.bestTimeMs = L.bestTimeMs == null ? e.timeMs : Math.min(L.bestTimeMs, e.timeMs); }
      if (e.event === 'level_fail') L.fails++;
      if (e.event === 'restart') L.restarts++;
      if (e.event === 'mistake') L.mistakes++;
      if (e.event === 'action') L.actions++;
    });
    s.maxLevel = Math.max(0, ...ev.filter(e => e.event === 'level_complete').map(e => e.level + 1));
    return s;
  }
  function toCSV(rows) {
    const cols = Array.from(rows.reduce((set, r) => { Object.keys(r).forEach(k => set.add(k)); return set; }, new Set()));
    const esc = v => v == null ? '' : '"' + String(typeof v === 'object' ? JSON.stringify(v) : v).replace(/"/g, '""') + '"';
    return [cols.join(','), ...rows.map(r => cols.map(c => esc(r[c])).join(','))].join('\n');
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function exportJSON(id) { download((id || 'all') + '_analytics.json', JSON.stringify(all(id), null, 1), 'application/json'); }
  function exportCSV(id) { download((id || 'all') + '_analytics.csv', toCSV(all(id)), 'text/csv'); }
  function clear(id) { save(id ? load().filter(e => e.game !== id) : []); }

  global.StudioAnalytics = { init, track, all, summary, exportJSON, exportCSV, clear, toCSV, get source() { return source; }, get tester() { return tester; } };
})(window);
