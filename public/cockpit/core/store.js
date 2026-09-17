(function () {
  "use strict";
  const KEY = "flight-intelligence.logbook.v2";
  const listeners = new Set();
  const original = window.LOGBOOK_DATA || { meta: {}, records: [] };
  const clone = value => JSON.parse(JSON.stringify(value));
  const text = (value, max = 160) => String(value ?? "").replace(/[<>]/g, "").trim().slice(0, max);
  const min = value => Math.max(0, Math.round(Number(value) || 0));
  const count = value => Math.max(0, Math.round(Number(value) || 0));
  const clock = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || "")) ? String(value) : "";
  const isoDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) ? String(value) : new Date().toISOString().slice(0, 10);
  const normalize = (raw, fallbackId) => {
    const role = ["PF", "PM", "SIM"].includes(raw.role) ? raw.role : "PM";
    const record = {
      id: Number(raw.id) || fallbackId,
      date: isoDate(raw.date), dep: text(raw.dep, 4).toUpperCase(), arr: text(raw.arr, 4).toUpperCase(),
      off: clock(raw.off), takeoff: clock(raw.takeoff), landing: clock(raw.landing), on: clock(raw.on),
      model: text(raw.model, 24).toUpperCase(), registration: text(raw.registration, 24).toUpperCase(),
      captain: text(raw.captain, 100) || null, flight: text(raw.flight, 24).toUpperCase(),
      airline: text(raw.airline || (role === "SIM" ? "Training" : "Eurowings"), 80),
      route: "", blockMin: min(raw.blockMin), flightMin: min(raw.flightMin), simMin: min(raw.simMin),
      nightMin: min(raw.nightMin), ifrMin: min(raw.ifrMin), picMin: min(raw.picMin), sicMin: min(raw.sicMin), dualMin: min(raw.dualMin), instructorMin: min(raw.instructorMin), role,
      toDay: count(raw.toDay), toNight: count(raw.toNight), ldgDay: count(raw.ldgDay), ldgNight: count(raw.ldgNight),
      notes: text(raw.notes, 4000), verified: text(raw.verified, 160)
    };
    record.route = `${record.dep}–${record.arr}`;
    if (!record.blockMin && role !== "SIM" && record.off && record.on) record.blockMin = duration(record.off, record.on);
    if (!record.flightMin && role !== "SIM") record.flightMin = record.blockMin || (record.takeoff && record.landing ? duration(record.takeoff, record.landing) : 0);
    return record;
  };
  function duration(start, end) {
    if (!clock(start) || !clock(end)) return 0;
    const [sh, sm] = start.split(":").map(Number), [eh, em] = end.split(":").map(Number);
    let value = eh * 60 + em - sh * 60 - sm;
    if (value < 0) value += 1440;
    return value;
  }
  function derived(records) {
    const dates = records.map(r => r.date).sort();
    return {
      records,
      uniqueAirports: [...new Set(records.flatMap(r => [r.dep, r.arr]).filter(Boolean))].sort(),
      meta: { ...original.meta, startDate: dates[0] || "", endDate: dates.at(-1) || "", recordCount: records.length }
    };
  }
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved?.version === 2 && Array.isArray(saved.records)) return derived(saved.records.map((r, i) => normalize(r, i + 1)));
    } catch (_) {}
    return derived((original.records || []).map((r, i) => normalize(r, i + 1)));
  }
  let state = load();
  function persist() {
    localStorage.setItem(KEY, JSON.stringify({ version: 2, records: state.records }));
    window.LOGBOOK_DATA = state;
    listeners.forEach(fn => fn(state));
  }
  function nextId() { return Math.max(0, ...state.records.map(r => Number(r.id) || 0)) + 1; }
  function update(id, changes) {
    const index = state.records.findIndex(r => String(r.id) === String(id));
    if (index < 0) throw new Error("Record not found");
    const updated = normalize({ ...state.records[index], ...changes, id: state.records[index].id }, state.records[index].id);
    state = derived(state.records.map((r, i) => i === index ? updated : r)); persist(); return updated;
  }
  function remove(id) { state = derived(state.records.filter(r => String(r.id) !== String(id))); persist(); }
  function duplicate(id) {
    const source = state.records.find(r => String(r.id) === String(id));
    if (!source) throw new Error("Record not found");
    const copy = normalize({ ...source, id: nextId(), flight: source.flight, notes: source.notes ? `${source.notes} (copy)` : "Copied record" }, nextId());
    state = derived([...state.records, copy]); persist(); return copy;
  }
  function add(raw) { const record=normalize({...raw,id:nextId()},nextId()); state=derived([...state.records,record]); persist(); return record; }
  function replaceAll(rawRecords){const records=rawRecords.map((raw,i)=>normalize({...raw,id:i+1},i+1));state=derived(records);persist();return{created:records.length,skipped:0,total:rawRecords.length};}
  function clear(){state=derived([]);persist();return{cleared:true,total:0};}
  function importMany(rawRecords) {
    const keys=new Set(state.records.map(r=>[r.date,r.flight,r.dep,r.arr].join("|")));
    let created=0,skipped=0; const appended=[];
    rawRecords.forEach(raw=>{const normalized=normalize(raw,nextId()+appended.length),key=[normalized.date,normalized.flight,normalized.dep,normalized.arr].join("|");if(keys.has(key)){skipped++;return;}keys.add(key);appended.push(normalized);created++;});
    if(appended.length){state=derived([...state.records,...appended]);persist();}
    return{created,skipped,total:rawRecords.length};
  }
  window.FI_STORE = { getState: () => state, getBaselineRecords: () => clone(original.records || []), get: id => state.records.find(r => String(r.id) === String(id)), update, remove, duplicate, add, importMany, replaceAll, clear, subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }, reset() { localStorage.removeItem(KEY); state = load(); persist(); }, duration };
  window.LOGBOOK_DATA = state;
})();
