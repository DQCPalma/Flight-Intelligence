(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const pad = value => String(value).padStart(2, "0");
  const today = () => { const value = new Date(); return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`; };
  const monthKey = date => date.slice(0, 7);
  const minutesLabel = value => `${pad(Math.floor((value || 0) / 60))}:${pad((value || 0) % 60)}`;
  const identity = item => [item.date, item.flight, item.dep, item.arr].join("|");
  const sortRosterItems = rows => [...rows].sort((a,b) => {
    const at=a.off||a.on||"99:99", bt=b.off||b.on||"99:99";
    if(at!==bt) return at.localeCompare(bt);
    const ap=(a.rosterCode==="C/I"||a.rosterCode==="DUTY")?0:(itemType(a)==="flight"?1:2);
    const bp=(b.rosterCode==="C/I"||b.rosterCode==="DUTY")?0:(itemType(b)==="flight"?1:2);
    return ap-bp;
  });
  const language = () => window.FI_I18N?.get?.() || "en";
  const locale = () => window.FI_I18N?.locale?.() || "en-GB";
  const copy = {
    en: { calendar:"Operational calendar",duties:"Duty days",sectors:"Flight sectors",sim:"Simulator",time:"Scheduled time",sickDays:"Sick days",dayAgenda:"DAY AGENDA",noDuty:"No duties scheduled.",logged:"Logged",scheduled:"Scheduled",attention:"Past · not logged",session:"Simulator session",flight:"Flight",open:"Open logbook entry",records:"items",oneRecord:"item",today:"Today",monthly:"Monthly",daily:"Daily",rest:"Rest day",standby:"Standby",training:"Training",duty:"Duty",leave:"Leave",allDay:"All day",absence:"Absence",vacation:"Vacation",offDay:"OFF day",flightDuty:"Flight duty",checkIn:"Check-in",reportTime:"Pilot reporting time at the crew room" },
    pt: { calendar:"Calendário operacional",duties:"Dias de serviço",sectors:"Setores de voo",sim:"Simulador",time:"Tempo planeado",sickDays:"Dias de baixa",dayAgenda:"AGENDA DO DIA",noDuty:"Não existem serviços planeados.",logged:"No logbook",scheduled:"Planeado",attention:"Passado · não registado",session:"Sessão de simulador",flight:"Voo",open:"Abrir registo do logbook",records:"itens",oneRecord:"item",today:"Hoje",monthly:"Mensal",daily:"Diário",rest:"Folga",standby:"Reserva",training:"Formação",duty:"Serviço",leave:"Férias",allDay:"Dia inteiro",checkIn:"Check-in",reportTime:"Hora de apresentação do piloto no crew room" },
    es: { calendar:"Calendario operacional",duties:"Días de servicio",sectors:"Sectores de vuelo",sim:"Simulador",time:"Tiempo programado",sickDays:"Días de baja",dayAgenda:"AGENDA DEL DÍA",noDuty:"No hay servicios programados.",logged:"En el logbook",scheduled:"Programado",attention:"Pasado · no registrado",session:"Sesión de simulador",flight:"Vuelo",open:"Abrir registro del logbook",records:"elementos",oneRecord:"elemento",today:"Hoy",monthly:"Mensual",daily:"Diario",rest:"Día libre",standby:"Reserva",training:"Formación",duty:"Servicio",leave:"Vacaciones",allDay:"Todo el día",checkIn:"Check-in",reportTime:"Hora de presentación del piloto en el crew room" }
  };
  const t = key => { const source=(copy.en)[key]||key; return window.FI_I18N?.phrase?.(source)||source; };

  let visibleMonth = today().slice(0, 7);
  let selectedDate = today();
  let viewMode = "monthly";
  let feedFrame = 0;
  let programmaticFeedScroll = false;

  function combinedItems() {
    const logged = (window.FI_STORE?.getState()?.records || []).map(record => ({ ...record, type: record.role === "SIM" ? "simulator" : "flight", origin: "logbook", loggedId: record.id }));
    const loggedKeys = new Set(logged.map(identity));
    const planned = (window.FI_ROSTER_STORE?.getAll?.() || []).filter(item => !loggedKeys.has(identity(item))).map(item => ({ ...item, origin: "roster" }));
    return [...logged, ...planned].sort((a, b) => a.date.localeCompare(b.date) || (a.off || "").localeCompare(b.off || ""));
  }

  function itemType(item) {
    if (item.rosterCode === "C/I" || item.rosterCode === "DUTY") return "duty";
    const value = String(item.type || "").toLowerCase();
    if (["rest", "off", "offday", "dayoff"].includes(value)) return "rest";
    if (["standby", "reserve", "airport-standby", "home-standby"].includes(value)) return "standby";
    if (["training", "course", "ground-training"].includes(value)) return "training";
    if (["leave", "vacation", "holiday"].includes(value)) return "leave";
    if (value === "simulator" || item.role === "SIM") return "simulator";
    if (value === "flight" || item.dep || item.arr) return "flight";
    return "duty";
  }

  function codeInfo(item) {
    return window.FI_ROSTER_CODES?.describe?.(item.rosterCode || item.flight || item.title || "") || null;
  }
  function status(item) {
    const type = itemType(item);
    if (item.origin === "logbook") return { key:"logged", label:t("logged"), category:"flight" };
    const info=codeInfo(item),category=info?.category||item.codeCategory||"";
    const keyMap={sick:"sick",parental:"parental",nursing:"nursing",vacation:"vacation",off:"rest",standby:"standby",simulator:"simulator",training:"training",leave:"leave",office:"office",medical:"medical",logistics:"logistics",duty:"duty"};
    if(info) return {key:keyMap[category]||type,label:info.name||t(type),category,description:info.description||""};
    if (["rest", "standby", "training", "leave", "duty"].includes(type)) return { key:type, label:t(type), category:type };
    if (item.date < today()) return { key:"attention", label:t("attention"), category:"attention" };
    return { key:type === "simulator" ? "simulator" : "scheduled", label:type === "simulator" ? t("session") : t("scheduled"), category:type };
  }

  function displayAirport(code) { return window.FI_APP?.airportLabel?.(code) || code || "—"; }
  function dateLabel(value, options = { weekday:"long", day:"numeric", month:"long", year:"numeric" }) {
    return new Intl.DateTimeFormat(locale(), options).format(new Date(`${value}T12:00:00Z`));
  }
  function daysInMonth() {
    const [year, month] = visibleMonth.split("-").map(Number);
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return Array.from({ length:count }, (_, index) => `${visibleMonth}-${pad(index + 1)}`);
  }
  function chooseDate(items) {
    const inMonth = items.filter(item => monthKey(item.date) === visibleMonth);
    const current = today();
    if (!selectedDate.startsWith(visibleMonth)) selectedDate = monthKey(current) === visibleMonth ? current : (inMonth[0]?.date || `${visibleMonth}-01`);
  }

  function renderWeekdays() {
    $("rosterWeekdays").innerHTML = Array.from({ length:7 }, (_, index) => {
      const date = new Date(Date.UTC(2024, 0, 1 + index));
      return `<span>${esc(new Intl.DateTimeFormat(locale(), { weekday:"short", timeZone:"UTC" }).format(date))}</span>`;
    }).join("");
  }

  function renderMonthStrip(items) {
    const strip = $("rosterMonthStrip");
    if (!strip) return;
    strip.innerHTML = daysInMonth().map(date => {
      const rows = items.filter(item => item.date === date);
      const keys = [...new Set(rows.map(item => status(item).key))];
      const weekday = dateLabel(date, { weekday:"short" });
      return `<button type="button" class="roster-strip-day${date === selectedDate ? " selected" : ""}${date === today() ? " today" : ""}" data-strip-date="${date}"><small>${esc(weekday)}</small><strong>${Number(date.slice(-2))}</strong><span>${keys.map(key => `<i class="${key}"></i>`).join("")}</span></button>`;
    }).join("");
    strip.querySelectorAll("[data-strip-date]").forEach(button => button.addEventListener("click", () => { selectedDate = button.dataset.stripDate; render(); }));
  }

  function renderCalendar(items) {
    const [year, month] = visibleMonth.split("-").map(Number);
    const first = new Date(Date.UTC(year, month - 1, 1));
    const leading = (first.getUTCDay() + 6) % 7;
    const cells = [];
    for (let index = 0; index < leading; index++) cells.push('<span class="roster-day spacer" aria-hidden="true"></span>');
    for (const date of daysInMonth()) {
      const day = Number(date.slice(-2));
      const dayItems = sortRosterItems(items.filter(item => item.date === date));
      const chips = dayItems.slice(0, 4).map(item => {
        const state = status(item), type = itemType(item);
        if (type === "flight") {
          const route = `${item.dep || "—"}–${item.arr || "—"}`;
          const off = item.off || "—", on = item.on || "—";
          return `<span class="roster-chip roster-flight-chip ${state.key}"><b>${esc(item.flight || t("flight"))}</b><time>${esc(off)}</time><span>${esc(route)}</span><small>${esc(on)}</small></span>`;
        }
        const code = item.rosterCode === "DUTY" ? "C/I" : (item.flight || item.title || state.label);
        if (type === "standby") return `<span class="roster-chip roster-standby-chip ${state.key}"><b>${esc(code)}</b><time>${esc(item.off || "—")}</time><small>${esc(item.on || "—")}</small></span>`;
        const time = item.off || item.on ? `${item.off || "—"}–${item.on || "—"}` : "";
        return `<span class="roster-chip ${state.key}"><b>${esc(code)}</b><small>${esc(time || "—")}</small></span>`;
      }).join("");
      const more = dayItems.length > 4 ? `<small class="roster-more">+${dayItems.length - 4}</small>` : "";
      cells.push(`<button class="roster-day${date === selectedDate ? " selected" : ""}${date === today() ? " today" : ""}${dayItems.length ? " has-duty" : ""}" type="button" data-roster-date="${date}" aria-label="${esc(dateLabel(date))}, ${dayItems.length} ${t(dayItems.length === 1 ? "oneRecord" : "records")}"><span class="roster-day-number">${day}</span><div class="roster-day-events">${chips}${more}</div></button>`);
    }
    $("rosterCalendar").innerHTML = cells.join("");
    document.querySelectorAll("[data-roster-date]").forEach(button => button.addEventListener("click", () => { selectedDate = button.dataset.rosterDate; render(); }));
  }

  function activityDetails(item) {
    const type = itemType(item), state = status(item), duration = item.blockMin || item.simMin || item.durationMin || 0, official=codeInfo(item), isCheckIn=item.rosterCode==="C/I"||item.rosterCode==="DUTY";
    const icons = { flight:"✈", simulator:"S", rest:"○", standby:"R", training:"T", leave:"L", duty:"D" };
    const title = type === "flight" ? `${displayAirport(item.dep)} → ${displayAirport(item.arr)}` : (isCheckIn ? t("checkIn") : (item.flight || item.title || state.label));
    const code = type === "flight" ? (item.flight || t("flight")) : (isCheckIn ? "C/I" : (official?.name||state.label));
    const time = item.off || item.on ? `${item.off || "—"} – ${item.on || "—"} UTC${duration ? ` · ${minutesLabel(duration)}` : ""}` : t("allDay");
    const meta = type==="flight" ? [item.airline||"Eurowings",state.label].filter(Boolean).join(" · ") : (isCheckIn ? `${t("reportTime")} · UTC` : [official?.description||item.codeDescription||"",item.airline||""].filter(Boolean).join(" · "));
    return { type, state, icon:icons[type] || "D", title, code, time, meta };
  }

  function activityCard(item, extraClass = "") {
    const detail = activityDetails(item), clickable = item.origin === "logbook", flight = detail.type === "flight";
    const flightBody = flight ? `<div class="agenda-flight-head"><strong>${esc(detail.code)}</strong><span>${esc(item.off || "—")}</span></div><div class="agenda-airports"><div><b>${esc(item.dep || "—")}</b><small>${esc(displayAirport(item.dep).replace(/^.*? · /, ""))}</small></div><i>→</i><div><b>${esc(item.arr || "—")}</b><small>${esc(displayAirport(item.arr).replace(/^.*? · /, ""))}</small></div><time>${esc(item.on || "—")}</time></div><p>${esc(detail.time)}</p><small class="agenda-meta">${esc(detail.meta)}</small>` : `<div><strong>${esc(detail.title)}</strong><span>${esc(detail.code)}</span></div><p>${esc(detail.time)}</p><small>${esc(detail.meta)}</small>`;
    return `<article class="roster-agenda-item ${detail.state.key} ${flight ? "agenda-flight-card " : ""}${extraClass}${clickable ? " clickable" : ""}" ${clickable ? `data-logbook-id="${item.loggedId}" tabindex="0" role="button" aria-label="${esc(t("open"))}"` : ""}><span class="roster-event-icon">${detail.icon}</span><div class="roster-event-main">${flightBody}</div>${clickable ? `<span class="roster-open" title="${esc(t("open"))}">↗</span>` : ""}</article>`;
  }
  function bindFlightCards(root = document) {
    root.querySelectorAll("[data-logbook-id]").forEach(card => {
      const open = () => window.FI_DETAIL?.open(Number(card.dataset.logbookId));
      card.addEventListener("click", open);
      card.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } });
    });
  }

  function renderAgenda(items) {
    const rows = sortRosterItems(items.filter(item => item.date === selectedDate));
    $("rosterAgendaTitle").textContent = selectedDate === today() ? t("today") : dateLabel(selectedDate, { weekday:"long", day:"numeric", month:"long" });
    $("rosterAgendaSummary").textContent = `${rows.length} ${t(rows.length === 1 ? "oneRecord" : "records")}`;
    $("rosterAgenda").innerHTML = rows.length ? rows.map(item => activityCard(item)).join("") : `<div class="roster-empty"><span>○</span><strong>${esc(t("noDuty"))}</strong></div>`;
    bindFlightCards($("rosterAgenda"));
  }

  function renderDailyRail(items) {
    $("rosterDayRail").innerHTML = daysInMonth().map(date => {
      const rows = sortRosterItems(items.filter(item => item.date === date)), weekday = dateLabel(date, { weekday:"short" }), day = Number(date.slice(-2));
      const state = rows[0] ? status(rows[0]).key : "empty";
      return `<button class="roster-rail-day ${state}${date === selectedDate ? " selected" : ""}${date === today() ? " today" : ""}" type="button" role="tab" aria-selected="${date === selectedDate}" data-rail-date="${date}"><span>${esc(weekday)}</span><strong>${day}</strong><small>${rows.length || ""}</small></button>`;
    }).join("");
    $("rosterDayRail").querySelectorAll("[data-rail-date]").forEach(button => button.addEventListener("click", () => selectDailyDate(button.dataset.railDate, true)));
  }

  function renderDailyFeed(items) {
    $("rosterDailyFeed").innerHTML = daysInMonth().map(date => {
      const rows = sortRosterItems(items.filter(item => item.date === date)), heading = date === today() ? t("today") : dateLabel(date, { weekday:"long", day:"numeric", month:"long" });
      const summary = `${rows.length} ${t(rows.length === 1 ? "oneRecord" : "records")}`;
      const body = rows.length ? rows.map(item => activityCard(item, "daily-card")).join("") : `<div class="roster-daily-empty"><span>○</span>${esc(t("noDuty"))}</div>`;
      return `<section class="roster-day-section${date === selectedDate ? " selected" : ""}" id="roster-day-${date}" data-feed-date="${date}"><header><div><span>${esc(date.slice(-2))}</span><div><strong>${esc(heading)}</strong><small>${esc(summary)}</small></div></div>${date === today() ? `<i>${esc(t("today"))}</i>` : ""}</header><div class="roster-day-cards">${body}</div></section>`;
    }).join("");
    bindFlightCards($("rosterDailyFeed"));
  }

  function selectDailyDate(date, scrollFeed) {
    if (!date || (date === selectedDate && !scrollFeed)) return;
    selectedDate = date;
    document.querySelectorAll("[data-rail-date]").forEach(button => {
      const selected = button.dataset.railDate === date;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    document.querySelectorAll("[data-feed-date]").forEach(section => section.classList.toggle("selected", section.dataset.feedDate === date));
    const railButton = document.querySelector(`[data-rail-date="${date}"]`), rail = $("rosterDayRail");
    if (railButton && rail) rail.scrollTo({ left:railButton.offsetLeft - rail.clientWidth / 2 + railButton.offsetWidth / 2, behavior:scrollFeed ? "smooth" : "auto" });
    if (scrollFeed) {
      const section = $(`roster-day-${date}`), feed = $("rosterDailyFeed");
      if (section && feed) {
        programmaticFeedScroll = true;
        feed.scrollTo({ top:section.offsetTop - feed.offsetTop - 8, behavior:"auto" });
        requestAnimationFrame(() => { programmaticFeedScroll = false; });
      }
    }
  }

  function syncDailySelection() {
    if (programmaticFeedScroll || viewMode !== "daily") return;
    cancelAnimationFrame(feedFrame);
    feedFrame = requestAnimationFrame(() => {
      const feed = $("rosterDailyFeed"), sections = [...feed.querySelectorAll("[data-feed-date]")];
      if (!sections.length) return;
      const anchor = feed.scrollTop + 22;
      const top = section => section.offsetTop - feed.offsetTop;
      const visible = sections.reduce((best, section) => Math.abs(top(section) - anchor) < Math.abs(top(best) - anchor) ? section : best, sections[0]);
      selectDailyDate(visible.dataset.feedDate, false);
    });
  }

  function legendInfo(item,index) {
    const type=itemType(item);
    if(type==="flight") return {id:"flight",key:"scheduled",code:"EW####",label:t("flightDuty"),description:"",order:0};
    const rawCode=String(item.flight||item.title||"").toUpperCase().replace(/\s+/g," ").trim()||"DUTY";
    const official=codeInfo(item),state=status(item),isCheckIn=item.rosterCode==="C/I"||item.rosterCode==="DUTY"||rawCode==="C/I"||rawCode==="DUTY";
    if(isCheckIn) return {id:"C/I",key:"duty",code:"C/I",label:t("checkIn"),description:`${t("reportTime")} · UTC`,order:index+1};
    return {id:rawCode,key:state.key,code:rawCode,label:official?.name||state.label,description:official?.description||item.codeDescription||"",order:index+1};
  }
  function renderLegend(items) {
    const host=$("rosterLegend"); if(!host)return;
    const monthItems=items.filter(item=>monthKey(item.date)===visibleMonth);
    const entries=new Map();
    monthItems.forEach((item,index)=>{const info=legendInfo(item,index);if(!entries.has(info.id))entries.set(info.id,info)});
    host.innerHTML=[...entries.values()].sort((a,b)=>a.order-b.order).map(info=>{
      const title=info.description?` title="${esc(info.description)}"`:"";
      return `<span${title}><i class="${esc(info.key)}"></i><b>${esc(info.code)}</b> ${esc(info.label)}${info.description?` <em>· ${esc(info.description)}</em>`:""}</span>`;
    }).join("");
  }

  function renderKpis(items) {
    const rows = items.filter(item => monthKey(item.date) === visibleMonth);
    const flights = rows.filter(item => itemType(item) === "flight");
    const sims = rows.filter(item => itemType(item) === "simulator");
    const sickRows = rows.filter(item => status(item).key === "sick");
    const sickDays = new Set(sickRows.map(item => item.date)).size;
    const dutyDays = new Set(rows.filter(item => !["rest","leave"].includes(itemType(item)) && status(item).key !== "sick").map(item => item.date)).size;
    const total = rows.reduce((sum, item) => sum + (item.blockMin || item.simMin || item.durationMin || 0), 0);
    const cards = [["▦",t("duties"),dutyDays],["✈",t("sectors"),flights.length],["S",t("sim"),sims.length],["✚",t("sickDays"),sickDays],["◷",t("time"),minutesLabel(total)]];
    $("rosterKpis").innerHTML = cards.map(card => `<article><span>${card[0]}</span><div><small>${esc(card[1])}</small><strong>${card[2]}</strong></div></article>`).join("");
    const title = new Intl.DateTimeFormat(locale(), { month:"long", year:"numeric" }).format(new Date(`${visibleMonth}-01T12:00:00Z`));
    $("rosterMonthTitle").textContent = title.charAt(0).toUpperCase() + title.slice(1);
    $("rosterMonthSummary").textContent = `${t("calendar")} · ${rows.length} ${t(rows.length === 1 ? "oneRecord" : "records")}`;
  }

  function renderMode() {
    const daily = viewMode === "daily";
    $("rosterMonthlyView").hidden = daily;
    $("rosterDailyView").hidden = !daily;
    if ($("rosterMonthlyButton")) $("rosterMonthlyButton").classList.toggle("active", !daily);
    if ($("rosterDailyButton")) $("rosterDailyButton").classList.toggle("active", daily);
    if ($("rosterMonthlyButton")) $("rosterMonthlyButton").setAttribute("aria-pressed", String(!daily));
    if ($("rosterDailyButton")) $("rosterDailyButton").setAttribute("aria-pressed", String(daily));
    if ($("rosterMonthlyButton")) $("rosterMonthlyButton").textContent = t("monthly");
    if ($("rosterDailyButton")) $("rosterDailyButton").textContent = t("daily");
  }
  function setViewMode(mode) {
    viewMode = mode === "daily" ? "daily" : "monthly";
    render();
    if (viewMode === "daily") requestAnimationFrame(() => selectDailyDate(selectedDate, true));
  }

  function render() {
    const items = combinedItems();
    chooseDate(items);
    renderWeekdays();
    renderKpis(items);
    renderMonthStrip(items);
    renderCalendar(items);
    renderAgenda(items);
    renderDailyRail(items);
    renderDailyFeed(items);
    renderLegend(items);
    renderMode();
    window.FI_I18N?.apply?.($("rosterView"));
  }

  function setActive(id) { document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.id === id)); }
  function open(month) {
    if (/^\d{4}-\d{2}$/.test(month || "")) visibleMonth = month;
    $("overviewView").hidden = true;
    $("rosterView").hidden = false;
    setActive("rosterNavButton");
    history.replaceState(null, "", "#roster");
    render();
    window.scrollTo({ top:0, behavior:"smooth" });
  }
  function showOverview() { $("rosterView").hidden = true; $("overviewView").hidden = false; }
  function changeMonth(delta) {
    const [year, month] = visibleMonth.split("-").map(Number);
    const next = new Date(Date.UTC(year, month - 1 + delta, 1));
    visibleMonth = `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}`;
    selectedDate = `${visibleMonth}-01`;
    render();
    if (viewMode === "daily") requestAnimationFrame(() => selectDailyDate(selectedDate, true));
  }

  function init() {
    $("rosterNavButton").addEventListener("click", () => open());
    $("rosterButton").onclick = () => open();
    $("overviewNavButton").addEventListener("click", showOverview);
    document.querySelectorAll('.nav-item[href^="#"]:not(#overviewNavButton)').forEach(item => item.addEventListener("click", showOverview));
    $("rosterViewImportButton").addEventListener("click", () => window.FI_ROSTER?.open());
    $("rosterPrevMonth").addEventListener("click", () => changeMonth(-1));
    $("rosterNextMonth").addEventListener("click", () => changeMonth(1));
    $("rosterTodayButton").addEventListener("click", () => { visibleMonth = today().slice(0, 7); selectedDate = today(); render(); if (viewMode === "daily") requestAnimationFrame(() => selectDailyDate(selectedDate, true)); });
    $("rosterMonthlyButton")?.addEventListener("click", () => setViewMode("monthly"));
    $("rosterDailyButton")?.addEventListener("click", () => setViewMode("daily"));
    $("rosterDailyFeed").addEventListener("scroll", syncDailySelection, { passive:true });
    window.FI_ROSTER_STORE?.subscribe(render);
    window.FI_STORE?.subscribe(render);
    window.addEventListener("fi-languagechange", render);
    if (location.hash === "#roster") open(); else render();
  }

  window.FI_ROSTER_VIEW = { init, open, showOverview, render, setViewMode };
})();
