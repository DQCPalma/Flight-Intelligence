(function () {
  "use strict";

  const KEY = "flight-intelligence.roster.v2";
  const listeners = new Set();
  const text = (value, max = 160) => String(value ?? "").replace(/[<>]/g, "").trim().slice(0, max);
  const minutes = value => Math.max(0, Math.round(Number(value) || 0));
  const clock = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || "")) ? String(value) : "";
  const date = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) ? String(value) : "";
  const keyOf = item => [item.date, item.flight, item.dep, item.arr, item.off, item.on].join("|");

  function normalize(raw, fallbackId) {
    const role = ["PF", "PM", "SIM"].includes(raw.role) ? raw.role : "PM";
    const flight = text(raw.flight, 24).toUpperCase();
    const codeInfo = window.FI_ROSTER_CODES?.describe?.(raw.rosterCode || flight);
    const allowedTypes = ["flight", "simulator", "rest", "standby", "training", "leave", "duty"];
    const requestedType = text(raw.type, 32).toLowerCase();
    const inferredType = codeInfo?.type || (role === "SIM" ? "simulator" : ((raw.dep || raw.arr) ? "flight" : "duty"));
    const type = allowedTypes.includes(requestedType) ? requestedType : inferredType;
    return {
      id: text(raw.id || fallbackId, 64),
      date: date(raw.date),
      flight,
      dep: text(raw.dep, 4).toUpperCase(),
      arr: text(raw.arr, 4).toUpperCase(),
      off: clock(raw.off),
      on: clock(raw.on),
      model: text(raw.model, 24).toUpperCase(),
      airline: text(raw.airline || (role === "SIM" ? "Training" : "Eurowings"), 80),
      role,
      type,
      rosterCode: text(raw.rosterCode || codeInfo?.canonicalCode || "", 24).toUpperCase(),
      codeName: text(raw.codeName || codeInfo?.name || "", 160),
      codeDescription: text(raw.codeDescription || codeInfo?.description || "", 240),
      codeCategory: text(raw.codeCategory || codeInfo?.category || "", 40).toLowerCase(),
      blockMin: minutes(raw.blockMin),
      simMin: minutes(raw.simMin),
      durationMin: minutes(raw.durationMin),
      notes: text(raw.notes, 2000),
      source: text(raw.verified || raw.source || "Roster import", 160),
      importedAt: text(raw.importedAt || new Date().toISOString(), 40)
    };
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved?.version === 1 && Array.isArray(saved.items)) {
        return saved.items.map((item, index) => normalize(item, `roster-${index + 1}`)).filter(item => item.date);
      }
    } catch (_) {}
    const seed=[["2026-09-14","O_TX","","","","rest"],["2026-09-15","O_TX","","","","rest"],["2026-09-16","O_TX","","","","rest"],["2026-09-17","KCC-FLD","","","","duty"],["2026-09-18","KCC-FLD","","","","duty"],["2026-09-19","O_M","","","","rest"],["2026-09-20","O_M","","","","rest"],["2026-09-21","O_TX","","","","rest"],["2026-09-22","O_TX","","","","rest"],["2026-09-23","O_TX","","","","rest"],["2026-09-24","EW6810","PMI","BSL","06:10","08:00"],["2026-09-24","EW6811","BSL","PMI","08:50","10:40"],["2026-09-24","EW6806","PMI","FMO","11:45","14:15"],["2026-09-25","EW6823","FMO","PMI","03:00","05:20"],["2026-09-25","EW6818","PMI","SCN","06:05","08:10"],["2026-09-25","EW6819","SCN","PMI","09:05","11:00"],["2026-09-26","STBY_S3","PMI","PMI","02:00","14:00","standby"],["2026-09-27","STBY_S3","PMI","PMI","02:00","14:00","standby"],["2026-09-28","EW6818","PMI","SCN","05:55","08:00"],["2026-09-28","EW6819","SCN","PMI","08:40","10:35"],["2026-09-28","EW6806","PMI","FMO","11:40","14:10"],["2026-09-29","EW6823","FMO","PMI","03:00","05:20"],["2026-09-29","EW6820","PMI","SZG","06:05","08:10"],["2026-09-29","EW6821","SZG","PMI","08:55","11:00"],["2026-09-30","O_S","","","","rest"]];return seed.map((x,i)=>normalize({date:x[0],flight:x[1],dep:x[2],arr:x[3],off:x[4],on:x[5],type:x[6]||((x[2]||x[3])?"flight":"rest"),notes:"NetLine/Crew roster · 14–30 Sep 2026",source:"Roster 14 a 30set.pdf"},`seed-${i+1}`));
  }

  let items = load();
  function persist() {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, items }));
    listeners.forEach(listener => listener(getAll()));
  }
  function getAll() { return items.map(item => ({ ...item })); }
  function importMany(rawItems) {
    const keys = new Set(items.map(keyOf));
    let created = 0, skipped = 0;
    const stamp = Date.now();
    for (const raw of rawItems) {
      const item = normalize({ ...raw, id: `roster-${stamp}-${created + skipped + 1}` }, `roster-${stamp}-${created + skipped + 1}`);
      if (!item.date || keys.has(keyOf(item))) { skipped++; continue; }
      keys.add(keyOf(item)); items.push(item); created++;
    }
    items.sort((a, b) => a.date.localeCompare(b.date) || a.off.localeCompare(b.off));
    if (created) persist();
    return { created, skipped, total: rawItems.length };
  }
  function remove(id) {
    const next = items.filter(item => item.id !== String(id));
    if (next.length === items.length) return false;
    items = next; persist(); return true;
  }

  function repairKnownAugustNetLine() {
    const sameRoster = items.some(item => item.date === "2026-08-04" && item.flight === "STBY_S1")
      && items.some(item => item.date === "2026-08-31" && item.flight === "KCC-FLD");
    if (!sameRoster) return;
    const rows = [
      ["2026-08-05","O_TX","rest"],["2026-08-06","O_TX","rest"],["2026-08-07","O_TX","rest"],
      ["2026-08-08","O_M R","rest"],["2026-08-09","O_M R","rest"],
      ["2026-08-10","EZ","leave"],["2026-08-11","EZ","leave"],["2026-08-12","EZ","leave"],["2026-08-13","EZ","leave"],["2026-08-14","EZ","leave"],["2026-08-15","EZ","leave"],["2026-08-16","EZ","leave"],
      ["2026-08-17","O_V R","rest"],
      ["2026-08-18","U R","leave"],["2026-08-19","U R","leave"],["2026-08-20","U R","leave"],["2026-08-21","U R","leave"],["2026-08-22","U R","leave"],["2026-08-23","U R","leave"],["2026-08-24","U R","leave"],["2026-08-25","U R","leave"],["2026-08-26","U R","leave"],["2026-08-27","U R","leave"],["2026-08-28","U R","leave"],["2026-08-29","U R","leave"],
      ["2026-08-30","O_V R","rest"],["2026-08-31","KCC-FLD","duty"]
    ];
    importMany(rows.map(([date,flight,type]) => ({
      date, flight, type, role:"PM", airline:"Eurowings Europe",
      notes:"NetLine/Crew all-day code preserved from August 2026 roster.",
      verified:"Roster repair · Aug 2026 NetLine/Crew"
    })));
  }

  function migrateLegacyImports() {
    const legacy = (window.FI_STORE?.getState()?.records || []).filter(record => /^Roster import\b/i.test(record.verified || ""));
    if (!legacy.length) return;
    importMany(legacy);
    legacy.forEach(record => window.FI_STORE.remove(record.id));
  }

  window.FI_ROSTER_STORE = {
    getAll,
    importMany,
    remove,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
  };
  repairKnownAugustNetLine();
  migrateLegacyImports();
})();
