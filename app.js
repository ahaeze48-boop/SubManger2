var DEFAULT_PREFS = { primary: "#dc2626", darkMode: "light", fontSize: "100%", pitchColor: "green", order: ["clockBox", "pitchDetails", "subCard", "goalCard", "cardCard", "analysisDetails"], hidden: ["analysisDetails"] };
function getUserPrefs() { try { return Object.assign({}, DEFAULT_PREFS, JSON.parse(localStorage.getItem("ksvo_user_layout") || "{}")); } catch (e) { return Object.assign({}, DEFAULT_PREFS); } }
function saveUserPrefs(p) { localStorage.setItem("ksvo_user_layout", JSON.stringify(p)); }

function showHomeDashboard() {
  currentRoute = "home";
  document.getElementById("hamburgerDropdown").style.display = "none";
  document.getElementById("layoutModal").style.display = "none";
  document.getElementById("liveQuickToggleBar").style.display = "none";
  ALL_APP_SECTIONS.forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = "none"; });
  var prof = state.teamProfiles[state.activeTeamId];
  document.getElementById("dashActiveInfo").innerHTML = "<b>" + ((prof && prof.name) || state.settings.ourTeam || "Geen ploeg") + "</b> vs <b>" + (state.settings.oppTeam || "Tegenstander") + "</b> · " + state.squad.length + " spelers";
  document.getElementById("homeDashboard").style.display = "block";
  render(); window.scrollTo({ top: 0, behavior: "smooth" });
}

function openDashboardRoute(route) {
  currentRoute = route;
  document.getElementById("hamburgerDropdown").style.display = "none";
  document.getElementById("homeDashboard").style.display = "none";
  document.getElementById("layoutModal").style.display = "none";
  if (route === "live") {
    var prefs = getUserPrefs(), volgorde = prefs.order || ["clockBox", "pitchDetails", "subCard", "goalCard", "cardCard"], verborgen = prefs.hidden || [];
    ALL_APP_SECTIONS.forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = "none"; });
    var zichtbaar = 0;
    volgorde.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && verborgen.indexOf(id) === -1) { el.style.display = ""; if (el.tagName === "DETAILS") el.open = true; document.body.appendChild(el); zichtbaar++; }
    });
    if (zichtbaar === 0) ["clockBox", "pitchDetails"].forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = ""; });
    buildLiveFilterBar();
  } else {
    document.getElementById("liveQuickToggleBar").style.display = "none";
    var targets = { match: ["matchDetails"], club: ["clubDetails"], agenda: ["agendaCard"], lineup: ["pitchDetails"], stats: ["analysisDetails"] }[route] || [];
    ALL_APP_SECTIONS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.style.display = targets.indexOf(id) > -1 ? "" : "none"; if (targets.indexOf(id) > -1 && el.tagName === "DETAILS") el.open = true; }
    });
  }
  render(); window.scrollTo({ top: 0, behavior: "smooth" });
}

function buildLiveFilterBar() {
  var bar = document.getElementById("liveQuickToggleBar");
  if (!bar) return;
  var opties = [{ id: "clockBox", label: "⏱️ Klok" }, { id: "pitchDetails", label: "⚽ Veld" }, { id: "subCard", label: "🔄 Wissels" }, { id: "goalCard", label: "🥅 Doelpunten" }, { id: "cardCard", label: "🟨 Kaarten" }, { id: "analysisDetails", label: "📊 Speeltijd" }];
  bar.style.display = "flex";
  bar.innerHTML = '<span style="font-size:0.78rem; font-weight:800; color:#d1fae5; margin-right:2px;">Toon:</span>' + opties.map(function (o) {
    var el = document.getElementById(o.id), aan = el && el.style.display !== "none";
    return '<button type="button" onclick="toggleLiveBlock(\'' + o.id + '\')" style="padding:5px 9px; border-radius:20px; font-size:0.78rem; font-weight:800; min-height:30px; ' +
      (aan ? 'background:#22c55e; color:#fff; border:1px solid #fff;' : 'background:rgba(255,255,255,0.12); color:#cbd5e1; border:1px solid rgba(255,255,255,0.25); text-decoration:line-through;') + '">' + (aan ? '✓ ' : '') + o.label + '</button>';
  }).join("");
}

function toggleLiveBlock(id) {
  var el = document.getElementById(id); if (!el) return;
  var nuAan = el.style.display !== "none";
  el.style.display = nuAan ? "none" : "";
  if (!nuAan && el.tagName === "DETAILS") el.open = true;
  var prefs = getUserPrefs(); prefs.hidden = prefs.hidden || [];
  if (nuAan) { if (prefs.hidden.indexOf(id) === -1) prefs.hidden.push(id); } else prefs.hidden = prefs.hidden.filter(function (x) { return x !== id; });
  saveUserPrefs(prefs); buildLiveFilterBar();
}
function pasMenuRechtenToe() {
  var rol = getHuidigeRol();
  var badge = document.getElementById("menuRoleBadge");
  if (badge) {
    if (rol === "admin") { badge.style.background = "#fef3c7"; badge.style.color = "#92400e"; badge.textContent = "👑 Ingelogd als Administrator"; }
    else if (rol === "trainer") { badge.style.background = "#dbeafe"; badge.style.color = "#1e40af"; badge.textContent = "📋 Ingelogd als Trainer"; }
    else { badge.style.background = "#dcfce7"; badge.style.color = "#166534"; badge.textContent = "⏱️ Ingelogd als Afgevaardigde"; }
  }
  document.querySelectorAll(".admin-only-btn").forEach(function (el) { el.style.setProperty("display", rol === "admin" ? "" : "none", "important"); });
  document.querySelectorAll(".trainer-only-btn").forEach(function (el) { el.style.setProperty("display", (rol === "admin" || rol === "trainer") ? "" : "none", "important"); });
}

function toggleHamburgerMenu() {
  var menu = document.getElementById("hamburgerDropdown");
  if (!menu) return;
  menu.style.display = menu.style.display === "block" ? "none" : "block";
  if (menu.style.display === "block") pasMenuRechtenToe();
}

function toggleLayoutModal() {
  var m = document.getElementById("layoutModal");
  if (m.style.display === "block") { m.style.display = "none"; if (currentRoute === "home") showHomeDashboard(); }
  else {
    document.getElementById("homeDashboard").style.display = "none";
    ALL_APP_SECTIONS.forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = "none"; });
    m.style.display = "block"; renderOrderList();
  }
}

function setPresetColor(hex) { document.getElementById("prefPrimaryColor").value = hex; updateUserTheme(); }
function updateUserTheme() {
  var prefs = getUserPrefs();
  prefs.primary = document.getElementById("prefPrimaryColor").value; prefs.darkMode = document.getElementById("prefDarkMode").value;
  prefs.fontSize = document.getElementById("prefFontSize").value; prefs.pitchColor = document.getElementById("prefPitchColor").value;
  saveUserPrefs(prefs); applyUserTheme();
}
function resetUserTheme() { localStorage.removeItem("ksvo_user_layout"); applyUserTheme(); renderOrderList(); }

function applyUserTheme() {
  var prefs = getUserPrefs(), root = document.documentElement.style;
  root.setProperty("--primary", prefs.primary); root.setProperty("--primary-dark", prefs.primary); root.setProperty("--primary-ink", prefs.primary);
  document.documentElement.style.fontSize = prefs.fontSize;
  document.body.setAttribute("data-theme", prefs.darkMode || "light");
  var pitch = document.getElementById("footballPitch");
  if (pitch) pitch.style.background = prefs.pitchColor === "dark" ? "linear-gradient(180deg, #14532d 0%, #166534 50%, #14532d 100%)" : "linear-gradient(180deg, #2e7d32 0%, #388e3c 50%, #2e7d32 100%)";
  var overlay = document.getElementById("pinOverlay");
  if (overlay) {
    overlay.style.background = "linear-gradient(135deg, " + prefs.primary + " 0%, #111827 100%)";
    var h1 = overlay.querySelector("h1"), btn = overlay.querySelector("button");
    if (h1) h1.style.color = prefs.primary; if (btn) btn.style.background = prefs.primary;
  }
}

function renderOrderList() {
  var prefs = getUserPrefs(), box = document.getElementById("sectionOrderList");
  if (!box) return;
  var labels = { clockBox: "⏱ Scorebord & Klok", pitchDetails: "👥 Veldopstelling", subCard: "🔄 Wisselen", goalCard: "⚽ Doelpunt registreren", cardCard: "🟨🟥 Kaarten registreren", analysisDetails: "📊 Speeltijd & Analyse" };
  box.innerHTML = prefs.order.map(function (id, idx) {
    var isHidden = (prefs.hidden || []).indexOf(id) > -1;
    return '<div style="display:flex; justify-content:space-between; align-items:center; padding:6px 8px; border-bottom:1px solid var(--border); ' + (isHidden ? 'opacity:0.55;' : '') + '">' +
      '<span style="font-weight:700; font-size:0.9rem;">' + (labels[id] || id) + '</span><div class="flex-row" style="gap:4px;">' +
      '<button type="button" class="btn-outline btn-sm" style="min-height:30px; padding:2px 8px;" onclick="togglePrefSection(\'' + id + '\')">' + (isHidden ? '🙈 Uit' : '👁️ Aan') + '</button>' +
      '<button type="button" class="btn-outline btn-sm" style="min-height:30px; padding:2px 8px;" onclick="movePrefSection(' + idx + ', -1)">▲</button>' +
      '<button type="button" class="btn-outline btn-sm" style="min-height:30px; padding:2px 8px;" onclick="movePrefSection(' + idx + ', 1)">▼</button></div></div>';
  }).join("");
}

function togglePrefSection(id) { var p = getUserPrefs(); p.hidden = p.hidden || []; var i = p.hidden.indexOf(id); if (i > -1) p.hidden.splice(i, 1); else p.hidden.push(id); saveUserPrefs(p); renderOrderList(); }
function movePrefSection(idx, dir) { var p = getUserPrefs(), t = idx + dir; if (t < 0 || t >= p.order.length) return; var tmp = p.order[idx]; p.order[idx] = p.order[target]; p.order[t] = tmp; saveUserPrefs(p); renderOrderList(); }
function toggleCollapsibleBox(boxId, btn, showTxt, hideTxt) {
  var box = document.getElementById(boxId);
  if (!box) return;
  var hidden = box.style.display === "none";
  box.style.display = hidden ? "block" : "none";
  if (btn) btn.textContent = hidden ? hideTxt : showTxt;
}

function snelleStafToevoegen(rolVeldId, rolLabel) {
  var naam = prompt("Naam van nieuwe " + rolLabel + ":");
  if (!naam || !naam.trim()) return;
  naam = naam.trim();
  if (state.trainers.indexOf(naam) === -1) { state.trainers.push(naam); state.trainers.sort(); }
  var sel = document.getElementById(rolVeldId);
  if (sel) { sel.value = naam; }
  saveSettings();
}

function selectOpponentFromDropdown() {
  var val = document.getElementById("oppSelectDropdown").value;
  if (val) { document.getElementById("oppTeam").value = val; saveSettings(); }
}

function saveSettings() {
  state.settings.ourTeam = document.getElementById("ourTeam").value || "";
  state.settings.oppTeam = document.getElementById("oppTeam").value || "Tegenstander";
  state.settings.oppColor = document.getElementById("oppColor").value || "#2563eb";
  state.settings.coach = document.getElementById("coachSelect").value || "";
  state.settings.t2 = document.getElementById("t2Select").value || "";
  state.settings.delegate = document.getElementById("delegateSelect").value || "";
  state.settings.homeAway = document.getElementById("homeAway").value || "Thuis";
  state.settings.format = document.getElementById("gameFormat").value || "8v8";
  var fVal = document.getElementById("formationSelect").value;
  if (fVal && fVal !== "__NEW_CUSTOM__") state.settings.formation = fVal;
  state.settings.fieldCount = parseInt(document.getElementById("playersOnFieldCount").value, 10) || 8;
  state.settings.periods = parseInt(document.getElementById("totalPeriods").value, 10) || 4;
  state.settings.minsPerPeriod = parseInt(document.getElementById("minsPerPeriod").value, 10) || 15;
  save(); render();
}

function openHelpModal() {
  var isTrainer = isTrainerDevice(), prof = state.teamProfiles[state.activeTeamId];
  var ploegNaam = (prof && prof.name) || state.settings.ourTeam || "Geen ploeg";
  var sync = prof && prof.cloudSync ? prof.cloudSync : null;
  document.getElementById("helpModalBody").innerHTML =
    '<div style="background:var(--primary-soft); color:var(--primary-ink); padding:10px 12px; border-radius:10px; border:1px solid var(--primary); font-size:0.86rem;">' +
      '<b>👤 Jouw status:</b> ' + (isAdminDevice() ? '👑 Administrator' : (isTrainer ? '📋 Trainer' : '⏱️ Afgevaardigde')) + '<br>' +
      '<b>🏆 Actieve ploeg:</b> ' + ploegNaam +
      (isAdminDevice() ? (sync ? '<br><b>☁️ Codes:</b> Trainer <code>' + sync.trainerCode + '</code> · Afgevaardigde <code>' + sync.delegateCode + '</code>' : '<br><b>🔑 Clubcode:</b> <code>' + getClubCode() + '</code>') : '') +
      '<br><b>📱 App-versie:</b> <code>' + getHuidigeAppVersie() + '</code>' +
    '</div>' +
    '<div style="background:var(--bg); padding:10px 12px; border-radius:10px; border-left:4px solid #0284c7;"><b>📱 1. Installeren & Live Sync</b><br>Zet op je startscherm via Chrome (<b>⋮ ➔ App installeren</b>) of Safari (<b>Deel ➔ Zet op beginscherm</b>). Gedeelde ploegen syncen automatisch om de 10 sec.</div>' +
    '<div style="background:var(--bg); padding:10px 12px; border-radius:10px; border-left:4px solid #16a34a;"><b>📋 2. Spelerslijst & Agenda</b><br>Scan spelers/staf via <b>foto, PDF of CSV</b> en importeer wedstrijden uit <b>ProSoccerData (.ics)</b>.</div>' +
    '<div style="background:var(--bg); padding:10px 12px; border-radius:10px; border-left:4px solid #9333ea;"><b>🔄 3. Opstelling & Eerlijk Wisselplan</b><br>Gebruik de tijdlijn links naast het veld en de <b>🪑 Wisselbank</b> bovenaan, of klik op <b>⚖️ Automatisch voorstellen</b>.</div>' +
    '<div style="background:var(--bg); padding:10px 12px; border-radius:10px; border-left:4px solid #dc2626;"><b>⏱️ 4. Live Wedstrijd</b><br>Tik op een speler op het veld voor een snelle wissel of versleep blokken met <b>⇅</b> naar jouw ideale volgorde.</div>';
  document.getElementById("helpModal").style.display = "flex";
}
function closeHelpModal() { document.getElementById("helpModal").style.display = "none"; }
function renderPlannedSubsUI() {
  var plan = state.plannedSubs || [], simEinde = simulateMatchPlan();
  var totalMins = (state.settings.periods || 4) * (state.settings.minsPerPeriod || 15);
  var rows = document.querySelectorAll("#matchPlayersList .player-row");

  (state.matchPlayers || []).forEach(function (p, idx) {
    if (!rows[idx]) return;
    var info = simEinde[p.name] || { startsOnField: p.onField, isKeeper: false, mins: 0, subOut: 0, subIn: 0 };
    var leftBox = rows[idx].firstElementChild;
    if (!leftBox) return;
    var badge = leftBox.querySelector(".plan-sub-badge");
    if (!badge) { badge = document.createElement("span"); badge.className = "plan-sub-badge"; badge.style.cssText = "font-size:0.74rem; padding:2px 7px; border-radius:10px; font-weight:700; white-space:nowrap;"; leftBox.appendChild(badge); }
    if (plan.length === 0) {
      badge.textContent = info.isKeeper ? ("🧤 Keeper · " + formatKommaMinuut(totalMins) + "m") : (p.onField ? "Basis" : "Bank");
      badge.style.background = info.isKeeper ? "#e0f2fe" : (p.onField ? "#dcfce7" : "#f3f4f6"); badge.style.color = info.isKeeper ? "#0369a1" : (p.onField ? "#166534" : "#4b5563");
    } else if (info.isKeeper && info.subOut === 0) {
      badge.textContent = "🧤 Keeper · " + formatKommaMinuut(info.mins) + "m"; badge.style.background = "#e0f2fe"; badge.style.color = "#0369a1";
    } else if (info.startsOnField) {
      badge.textContent = "🔄 " + info.subOut + "× uit · " + formatKommaMinuut(info.mins) + "m"; badge.style.background = info.subOut === 0 ? "#dbeafe" : "#fef3c7"; badge.style.color = info.subOut === 0 ? "#1e40af" : "#92400e";
    } else {
      badge.textContent = "🪑 " + info.subIn + "× in · " + formatKommaMinuut(info.mins) + "m"; badge.style.background = "#f3e8ff"; badge.style.color = "#6b21a8";
    }
  });

  var minVal = parseKommaMinuut((document.getElementById("planSubMinute") || {}).value) || 1;
  var simOpMin = simulateMatchPlan(minVal - 0.01);
  var outSel = document.getElementById("planSubOut"), inSel = document.getElementById("planSubIn");
  if (outSel && inSel) {
    var prevOut = outSel.value, prevIn = inSel.value, outVeld = "", outKeeper = "", inHtml = '<option value="">-- Kies invaller --</option>';
    (state.matchPlayers || []).forEach(function (p) {
      var stNu = simOpMin[p.name], stTot = simEinde[p.name] || { mins: 0, isKeeper: false };
      var lbl = (p.num ? "#" + p.num + " " : "") + p.name + " (" + formatKommaMinuut(stTot.mins) + "m)";
      if (stNu && stNu.onField) {
        if (stTot.isKeeper) outKeeper += '<option value="' + p.name + '">🧤 ' + lbl + ' [Keeper]</option>';
        else outVeld += '<option value="' + p.name + '">' + lbl + '</option>';
      } else inHtml += '<option value="' + p.name + '">' + lbl + '</option>';
    });
    outSel.innerHTML = '<option value="">-- Kies veldspeler --</option>' + outVeld + outKeeper;
    inSel.innerHTML = inHtml;
    if (prevOut) outSel.value = prevOut; if (prevIn) inSel.value = prevIn;
  }

  var assistBox = document.getElementById("fairPlayAssistBox");
  if (assistBox) {
    var spelers = state.matchPlayers || [];
    if (spelers.length === 0) assistBox.style.display = "none";
    else {
      assistBox.style.display = "block";
      var veldAantal = Number(state.settings.fieldCount) || 8;
      var veldSp = spelers.filter(function (p) { var inf = simEinde[p.name]; return !(inf && inf.isKeeper && inf.subOut === 0); });
      var doelMin = veldSp.length > 0 ? Math.round(((Math.max(1, veldAantal - (spelers.length - veldSp.length)) * totalMins) / veldSp.length) * 10) / 10 : totalMins;
      assistBox.innerHTML = '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">' +
        '<div style="font-size:0.84rem; font-weight:800; color:var(--ink);">⚖️ Eerlijke speeltijd · Doel: <span style="color:#16a34a;">~' + formatKommaMinuut(doelMin) + ' min</span></div>' +
        '<button type="button" class="btn-outline btn-sm" style="border-color:#16a34a; color:#15803d; font-weight:800;" onclick="genereerEerlijkWisselplan()">⚖️ Automatisch voorstellen</button></div>' +
        '<div style="display:flex; flex-wrap:wrap; gap:5px;">' + veldSp.map(function (p) {
          var mins = (simEinde[p.name] && typeof simEinde[p.name].mins === "number") ? simEinde[p.name].mins : 0, diff = Math.abs(mins - doelMin);
          var bg = diff > 7.5 ? "#fee2e2" : (diff > 2.5 ? "#fef3c7" : "#dcfce7"), col = diff > 7.5 ? "#991b1b" : (diff > 2.5 ? "#92400e" : "#166534");
          return '<span style="background:' + bg + '; color:' + col + '; padding:3px 8px; border-radius:12px; font-size:0.78rem; font-weight:800;">' + p.name + ': ' + formatKommaMinuut(mins) + 'm</span>';
        }).join(" ") + '</div>';
    }
  }

  var listEl = document.getElementById("plannedSubsList");
  if (listEl) {
    listEl.innerHTML = plan.length === 0 ? '<div style="font-size:0.8rem; color:var(--muted);">Nog geen wissels op voorhand ingepland.</div>' :
      plan.map(function (s, idx) {
        var outOpts = (state.matchPlayers || []).map(function (p) { return '<option value="' + p.name.replace(/"/g, "&quot;") + '"' + (p.name === s.out ? " selected" : "") + '>' + p.name + '</option>'; }).join("");
        var inOpts = (state.matchPlayers || []).map(function (p) { return '<option value="' + p.name.replace(/"/g, "&quot;") + '"' + (p.name === s.in ? " selected" : "") + '>' + p.name + '</option>'; }).join("");
        return '<div class="player-row" style="flex-wrap:wrap; gap:6px; ' + (s.done ? "opacity:0.55;" : "") + '"><div style="display:flex; align-items:center; gap:5px; flex:1; flex-wrap:wrap;">' +
          '<input type="text" inputmode="decimal" value="' + formatKommaMinuut(s.minute) + '" onchange="wijzigGeplandeWissel(' + idx + ', \'minute\', this.value)" style="width:52px; padding:4px 6px; text-align:center; font-weight:800;"><span>\'</span>' +
          '<select onchange="wijzigGeplandeWissel(' + idx + ', \'out\', this.value)" style="width:auto; flex:1; padding:5px; font-weight:700; color:#dc2626;">' + outOpts + '</select><span>➔</span>' +
          '<select onchange="wijzigGeplandeWissel(' + idx + ', \'in\', this.value)" style="width:auto; flex:1; padding:5px; font-weight:700; color:#16a34a;">' + inOpts + '</select></div>' +
          '<button type="button" class="btn-outline btn-sm" style="color:var(--danger); min-height:32px; padding:2px 8px;" onclick="removePlannedSub(' + idx + ')">✕</button></div>';
      }).join("");
  }
}function renderLiveWisselBlok() {
  var box = document.getElementById("livePlannedSubsOverview"), freeBox = document.getElementById("freeSubContainer");
  if (!box) return;
  var plan = (state.plannedSubs || []).slice().sort(function (a, b) { return Number(a.minute) - Number(b.minute); });
  var open = plan.filter(function (s) { return !s.done; });
  var volgend = open.length > 0 ? Number(open[0].minute) : null, html = "";

  if (plan.length > 0) {
    if (volgend !== null) {
      var regels = open.filter(function (s) { return Number(s.minute) === volgend; }).map(function (s) {
        return '<div style="padding:6px 10px;background:#fff;color:#111827;border-radius:8px;margin-top:6px;font-weight:800;border:1px solid #bbf7d0;"><span style="color:#dc2626;">⬇️ ' + s.out + '</span> &nbsp;➔&nbsp; <span style="color:#16a34a;">⬆️ ' + s.in + '</span></div>';
      }).join("");
      html += '<div style="background:#f0fdf4;border:2px solid #16a34a;border-radius:12px;padding:12px;margin-bottom:10px;"><div style="display:flex;justify-content:space-between;align-items:center;font-size:0.88rem;font-weight:900;color:#166534;"><span>⏱️ Volgende wisselronde</span><span style="background:#16a34a;color:#fff;padding:2px 10px;border-radius:20px;">Minuut ' + formatKommaMinuut(volgend) + '\'</span></div>' +
        regels + '<button type="button" class="btn-primary" style="width:100%;margin-top:10px;background:#16a34a !important;color:#fff !important;min-height:48px;" onclick="voerGeplandeWisselRondeUit(' + volgend + ')">✓ Wissel(s) van minuut ' + formatKommaMinuut(volgend) + '\' nu uitvoeren</button></div>';
    } else html += '<div style="background:#f3f4f6;color:#374151;padding:8px 12px;border-radius:8px;font-size:0.85rem;font-weight:700;margin-bottom:10px;">✅ Alle geplande wissels zijn uitgevoerd!</div>';

    var rijen = plan.map(function (s) {
      var b = s.done ? '<span style="color:#16a34a;font-weight:800;">✅ Gedaan</span>' : (Number(s.minute) === volgend ? '<span style="color:#d97706;font-weight:800;">👉 Nu</span>' : '<span style="color:#6b7280;">⏳ Gepland</span>');
      return '<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border);font-size:0.83rem;' + (s.done ? 'opacity:0.55;' : '') + '"><span><b>' + formatKommaMinuut(s.minute) + '\'</b> · ' + s.out + ' ➔ ' + s.in + '</span>' + b + '</div>';
    }).join("");
    html += '<div style="margin-bottom:10px;padding:8px 10px;border:1px solid var(--border);border-radius:10px;background:var(--bg);"><button type="button" onclick="window._subSchemaOpen=!window._subSchemaOpen;renderLiveWisselBlok();" style="width:100%;display:flex;justify-content:space-between;align-items:center;background:none;padding:0;min-height:32px;font-size:0.88rem;font-weight:800;color:var(--ink);"><span>📋 Volledig wisselschema (' + plan.length + ')</span><span>' + (window._subSchemaOpen ? '▲' : '▼') + '</span></button><div style="display:' + (window._subSchemaOpen ? 'block' : 'none') + ';margin-top:8px;border-top:1px solid var(--border);padding-top:6px;">' + rijen + '</div></div>' +
      '<button type="button" onclick="window._freeSubOpen=!window._freeSubOpen;renderLiveWisselBlok();" class="btn-outline btn-sm" style="width:100%;font-weight:700;margin-bottom:8px;">' + (window._freeSubOpen ? '🔼 Vrije wissel verbergen' : '➕ Extra / vrije wissel tussendoor') + '</button>';
  }
  box.innerHTML = html;
  if (freeBox) freeBox.style.display = (plan.length === 0 || window._freeSubOpen || state.queuedSubs.length > 0) ? "block" : "none";
}

function renderStatsTableOnly() {
  var slots = getActiveSlots(), tbody = document.getElementById("statsTableBody");
  if (!tbody) return;
  tbody.innerHTML = state.matchPlayers.map(function (sp) {
    var pm = Math.floor(sp.playSeconds / 60) + ":" + String(sp.playSeconds % 60).padStart(2, "0");
    var pos = (sp.onField && sp.slotIdx >= 0 && slots[sp.slotIdx]) ? slots[sp.slotIdx].pos : "Bank";
    var gast = sp.guestFrom ? ' <span class="badge" style="background:#e0f2fe;color:#0369a1;font-size:0.7rem;">Gast · ' + sp.guestFrom + '</span>' : '';
    return "<tr><td>" + (sp.num || "-") + "</td><td><b>" + sp.name + "</b>" + gast + "</td><td><span class='badge " + (sp.onField ? "badge-field" : "badge-bench") + "'>" + pos + "</span></td><td>" + pm + "</td><td>" + sp.benchCount + "</td><td>" + sp.goals + "/" + sp.assists + "</td><td>" + sp.plusMinus + "</td></tr>";
  }).join("");
}

function renderScheduleUI() {
  var sel = document.getElementById("schedOppSelect");
  if (sel) { var cur = sel.value; sel.innerHTML = '<option value="">-- Lijst --</option>' + (state.opponents || []).map(function (o) { return '<option value="' + o + '">' + o + '</option>'; }).join(""); if (cur) sel.value = cur; }
  var targetSel = document.getElementById("schedTargetTeamSelect");
  if (targetSel) {
    targetSel.innerHTML = Object.keys(state.teamProfiles || {}).map(function (k) { return '<option value="' + k + '"' + (k === state.activeTeamId ? ' selected' : '') + '>🏆 ' + state.teamProfiles[k].name + '</option>'; }).join("");
    targetSel.onchange = function () { if (this.value && this.value !== state.activeTeamId) switchTeamProfile(this.value); };
  }
  var box = document.getElementById("scheduledMatchesList"), nextBox = document.getElementById("nextMatchHighlight");
  var list = state.schedule || [], todayIso = new Date().toISOString().slice(0, 10);
  var prof = state.teamProfiles && state.teamProfiles[state.activeTeamId], ploegNaam = (prof && prof.name) || state.settings.ourTeam || "Onze ploeg";
  var ploegBadge = '<span class="badge" style="background:var(--primary-soft);color:var(--primary-ink);border:1px solid var(--primary);margin-right:4px;">🏆 ' + ploegNaam + '</span>';
  var hasMulti = Object.keys(state.teamProfiles || {}).length > 1;
  var nextIdx = list.findIndex(function (m) { return m.date >= todayIso; });
  if (nextIdx === -1 && list.length > 0) nextIdx = 0;

  if (nextBox) {
    if (nextIdx > -1 && list[nextIdx]) {
      var nm = list[nextIdx], navHtml = nm.homeAway === "Uit" ? '<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--primary);display:flex;justify-content:space-between;align-items:center;font-size:0.82rem;"><span>📍 ' + (nm.location || ("Terrein " + nm.opponent)) + '</span><div class="flex-row" style="gap:5px;"><button type="button" class="btn-outline btn-sm" style="min-height:32px;padding:3px 9px;border-color:#2563eb;color:#1d4ed8;" onclick="openNavigatieNaarMatch(' + nextIdx + ',\'maps\')">🗺️ Maps</button><button type="button" class="btn-outline btn-sm" style="min-height:32px;padding:3px 9px;border-color:#0284c7;color:#0369a1;" onclick="openNavigatieNaarMatch(' + nextIdx + ',\'waze\')">🚗 Waze</button></div></div>' : '';
      nextBox.innerHTML = '<div style="font-weight:900;font-size:0.95rem;color:var(--primary-ink);margin-bottom:6px;">⚽ Eerstvolgende wedstrijd</div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><div><b>' + formatBelgianDate(nm.date) + (nm.time ? ' · ' + nm.time : '') + '</b><br>' + ploegBadge + '<span class="badge ' + (nm.homeAway === "Thuis" ? "badge-field" : "badge-bench") + '">' + (nm.homeAway === "Uit" ? "🚌 Uit" : "🏠 Thuis") + '</span> <b>vs ' + nm.opponent + '</b></div><div class="flex-row" style="gap:6px;"><button type="button" class="btn-outline btn-sm" style="font-weight:800;border-color:var(--primary);color:var(--primary);" onclick="loadScheduledMatch(' + nextIdx + ',\'lineup\')">👥 Opstelling</button><button type="button" class="btn-primary btn-sm" onclick="loadScheduledMatch(' + nextIdx + ',\'live\')">▶ Starten</button>' + (hasMulti ? '<button type="button" class="btn-outline btn-sm" onclick="verplaatsMatchNaarAnderePloeg(' + nextIdx + ')">🔄 Ploeg</button>' : '') + '<button type="button" class="btn-outline btn-sm" style="color:var(--danger);" onclick="removeScheduledMatch(' + nextIdx + ')">✕</button></div></div>' + navHtml;
    } else nextBox.innerHTML = '<div style="font-weight:800;color:var(--primary-ink);">📅 Geen geplande wedstrijden</div>';
  }
  if (box) {
    box.innerHTML = list.length === 0 ? '<div style="font-size:0.8rem;color:var(--muted);">Nog geen wedstrijden.</div>' : list.map(function (m, idx) {
      var navBtns = m.homeAway === "Uit" ? '<button type="button" class="btn-outline btn-sm" onclick="openNavigatieNaarMatch(' + idx + ',\'maps\')">🗺️</button><button type="button" class="btn-outline btn-sm" onclick="openNavigatieNaarMatch(' + idx + ',\'waze\')">🚗</button>' : '';
      return '<div class="player-row" style="' + (m.date < todayIso ? "opacity:0.6;" : "") + '"><div><b>' + formatBelgianDate(m.date) + (m.time ? ' · ' + m.time : '') + '</b><br>' + ploegBadge + '<span class="badge ' + (m.homeAway === "Thuis" ? "badge-field" : "badge-bench") + '">' + (m.homeAway === "Uit" ? "🚌 Uit" : "🏠 Thuis") + '</span> <b>vs ' + m.opponent + '</b></div><div class="flex-row" style="gap:4px;">' + navBtns + '<button type="button" class="btn-outline btn-sm" onclick="loadScheduledMatch(' + idx + ',\'lineup\')">👥 Opstelling</button><button type="button" class="btn-primary btn-sm" onclick="loadScheduledMatch(' + idx + ',\'live\')">▶ Starten</button>' + (hasMulti ? '<button type="button" class="btn-outline btn-sm" onclick="verplaatsMatchNaarAnderePloeg(' + idx + ')">🔄 Ploeg</button>' : '') + '<button type="button" class="btn-outline btn-sm" style="color:var(--danger)" onclick="removeScheduledMatch(' + idx + ')">✕</button></div></div>';
    }).join("");
  }
}
function synchroniseerZwarteBalkMetAgenda() {
  var todayIso = new Date().toISOString().slice(0, 10);
  var lijst = (state.schedule || []).slice().sort(function (a, b) { return (a.date + " " + (a.time || "00:00")).localeCompare(b.date + " " + (b.time || "00:00")); });
  if (lijst.length === 0) return;
  var curOpp = (state.settings.oppTeam || "").trim().toLowerCase();
  if (!curOpp || curOpp === "tegenstander" || !lijst.some(function (m) { return m.opponent.trim().toLowerCase() === curOpp; })) {
    var v = lijst.find(function (m) { return m.date >= todayIso; }) || lijst[0];
    state.settings.oppTeam = v.opponent; state.settings.homeAway = v.homeAway || "Thuis";
    state.settings.matchDate = v.date || ""; state.settings.matchTime = v.time || "";
  }
}

function render() {
  synchroniseerZwarteBalkMetAgenda();
  applyClubLogo();
  var profKeys = Object.keys(state.teamProfiles || {}), isTrainer = isTrainerDevice(), demo = isDemoSessie();
  var optsHtml = profKeys.map(function (k) { return '<option value="' + k + '"' + (k === state.activeTeamId ? ' selected' : '') + '>' + state.teamProfiles[k].name + '</option>'; }).join("");
  document.getElementById("headerTeamSelect").innerHTML = optsHtml;
  document.getElementById("teamProfileSelect").innerHTML = optsHtml;

  var plusBtn = document.getElementById("addTeamProfileBtn");
  if (plusBtn) plusBtn.style.display = demo ? "none" : "";

  // Actieve wedstrijdbalk bovenaan
  var banner = document.getElementById("activeMatchContextBar");
  var actief = state.teamProfiles[state.activeTeamId] || {}, ploegNaam = actief.name || state.settings.ourTeam || "Onze ploeg";
  var opp = (state.settings.oppTeam || "").trim(), isLiveNu = currentRoute === "live";
  if (banner) {
    if (!opp || opp === "Tegenstander") {
      banner.style.cursor = "pointer";
      banner.onclick = function () { openDashboardRoute("agenda"); };
      banner.innerHTML = '<div><b>🏆 ' + ploegNaam + '</b> · <span style="opacity:0.85;">Geen wedstrijd gepland</span></div><span style="font-size:0.8rem;font-weight:900;background:#f97316;color:#fff;padding:4px 10px;border-radius:8px;">📅 Naar agenda ➔</span>';
    } else {
      var datumStr = state.settings.matchDate ? " · 📅 " + formatBelgianDate(state.settings.matchDate) + (state.settings.matchTime ? " (" + state.settings.matchTime + ")" : "") : "";
      var navBtns = state.settings.homeAway === "Uit" ? '<span style="display:inline-flex;gap:5px;margin-left:4px;"><button type="button" onclick="openNavigatieActieveMatch(\'maps\',event)" style="min-height:28px;padding:2px 8px;font-size:0.82rem;border-radius:7px;background:#2563eb;color:#fff;">🗺️</button><button type="button" onclick="openNavigatieActieveMatch(\'waze\',event)" style="min-height:28px;padding:2px 8px;font-size:0.82rem;border-radius:7px;background:#0284c7;color:#fff;">🚗</button></span>' : '';
      banner.style.cursor = isLiveNu ? "default" : "pointer";
      banner.onclick = function () { if (!isLiveNu) openDashboardRoute("live"); };
      banner.innerHTML = '<div><b>🏆 ' + ploegNaam + '</b> vs <b>' + opp + '</b> <span style="opacity:0.85;">(' + (state.settings.homeAway === "Uit" ? "🚌 Uit" : "🏠 Thuis") + datumStr + ')</span></div>' +
        '<div style="display:flex;align-items:center;gap:6px;margin-left:auto;">' + (!isLiveNu ? '<span style="font-size:0.8rem;font-weight:900;background:var(--primary);color:#fff;padding:4px 10px;border-radius:8px;">⏱️ Live ➔</span>' : '') + navBtns + '</div>';
    }
  }

  // Gekoppelde ploegen & Cloud-sync paneel
  var gekoppeld = actief.linkedTeams || [], andereIds = profKeys.filter(function (id) { return id !== state.activeTeamId; });
  var shareBox = document.getElementById("shareRosterBox");
  if (shareBox) {
    shareBox.style.display = (isTrainer && !demo) ? "block" : "none";
    shareBox.innerHTML = andereIds.length === 0 ? '<span style="font-size:0.8rem;color:var(--primary-ink);">💡 Maak een 2e ploeg (+ Ploeg) om spelerslijsten te koppelen.</span>' :
      '<div style="font-size:0.82rem;font-weight:800;color:var(--primary-ink);margin-bottom:4px;">🔗 Spelerslijst &amp; staf ook delen met:</div><div class="flex-row">' +
      andereIds.map(function (id) { var ck = gekoppeld.indexOf(id) > -1; return '<label style="display:inline-flex;align-items:center;gap:5px;margin:0;padding:4px 8px;border-radius:8px;background:' + (ck ? '#dcfce7' : '#fff') + ';color:#111827;border:1px solid var(--border);"><input type="checkbox" style="width:16px;height:16px;" ' + (ck ? 'checked ' : '') + 'onchange="toggleLinkedTeam(\'' + id + '\',this.checked)">' + state.teamProfiles[id].name + '</label>'; }).join("") + '</div>';
  }
  var syncBox = document.getElementById("cloudSyncBox"), sync = actief.cloudSync;
  if (syncBox) {
    if (!isTrainer) {
      syncBox.innerHTML = '<div style="font-weight:800;font-size:0.86rem;color:#1e3a8a;">☁️ Live gekoppeld met trainer · ⏱️ Afgevaardigde-modus</div>';
    } else if (!sync) {
      syncBox.innerHTML = '<div style="font-weight:800;font-size:0.88rem;margin-bottom:6px;">☁️ Ploeg delen met mede-trainers &amp; afgevaardigde</div><div class="flex-row"><button type="button" class="btn-primary btn-sm" style="background:#2563eb;" onclick="startPloegCloudSync()">🚀 Deze ploeg delen</button><button type="button" class="btn-outline btn-sm" style="color:#1d4ed8;" onclick="koppelBestaandePloegMetCode()">🔗 Koppelcode invoeren</button></div>';
    } else {
      var rolLbl = sync.role === "admin" ? "👑 Administrator" : "📋 Mede-trainer";
      syncBox.innerHTML = '<div style="font-weight:800;font-size:0.88rem;">☁️ Gesyncte ploeg · ' + rolLbl + '</div>' +
        (sync.role === "admin" ? '<div style="background:#fff;color:#111827;padding:6px 8px;border-radius:6px;font-size:0.8rem;margin:6px 0;"><b>Trainer:</b> <code>' + sync.trainerCode + '</code> · <b>Afgevaardigde:</b> <code>' + sync.delegateCode + '</code></div>' : '') +
        '<div class="flex-row mt-2"><button type="button" class="btn-primary btn-sm" style="background:#16a34a;" onclick="pushPloegNaarCloud(true)">⬆️ Doorsturen</button><button type="button" class="btn-outline btn-sm" style="color:#1d4ed8;" onclick="pullPloegUitCloud(true)">⬇️ Ophalen</button>' +
        (sync.role === "admin" ? '<button type="button" class="btn-outline btn-sm" style="border-color:#2563eb;color:#1d4ed8;" onclick="deelEnkelTrainerLink()">👑 Link Trainer</button><button type="button" class="btn-outline btn-sm" style="border-color:#16a34a;color:#15803d;" onclick="deelEnkelAfgevaardigdeLink()">⏱️ Link Afgevaardigde</button><button type="button" class="btn-outline btn-sm" style="border-color:#d97706;color:#b45309;" onclick="geefTijdelijkeOvernameAanAfgevaardigde()">⏳ Overname (12u)</button><button type="button" class="btn-outline btn-sm" style="border-color:#dc2626;color:#dc2626;" onclick="trekTijdelijkeOvernameIn()">🛑 Stop overname</button>' : '') +
        '<button type="button" class="btn-outline btn-sm" style="color:#dc2626;" onclick="ontkoppelPloegCloud()">✕ Ontkoppelen</button></div>';
    }
  }

  document.getElementById("squadCount").textContent = state.squad.length;
  document.getElementById("squadListContainer").innerHTML = state.squad.map(function (p, i) {
    return '<span class="tag">' + (p.photo ? '<img src="' + p.photo + '" style="width:24px;height:24px;border-radius:50%;object-fit:cover;">' : '') + (p.num ? '<b>' + p.num + '</b> ' : '') + p.name +
      '<button type="button" data-player="' + p.name.replace(/"/g, "&quot;") + '" onclick="triggerPlayerPhoto(this.dataset.player)">📷</button><button type="button" onclick="removeSquadPlayer(' + i + ')">×</button></span>';
  }).join("") || "<small style='color:var(--muted)'>Nog geen spelers toegevoegd.</small>";

  document.getElementById("trainerListContainer").innerHTML = state.trainers.map(function (t, i) { return '<span class="tag">' + t + '<button type="button" onclick="removeTrainer(' + i + ')">×</button></span>'; }).join("");
  document.getElementById("oppListContainer").innerHTML = state.opponents.map(function (o, i) { return '<span class="tag">' + o + '<button type="button" onclick="removeOpponent(' + i + ')">×</button></span>'; }).join("");

  var tOpts = '<option value="">-- Kies uit staf --</option>' + state.trainers.map(function (t) { return '<option value="' + t + '">' + t + '</option>'; }).join("");
  document.getElementById("coachSelect").innerHTML = tOpts; document.getElementById("coachSelect").value = state.settings.coach || "";
  document.getElementById("t2Select").innerHTML = tOpts; document.getElementById("t2Select").value = state.settings.t2 || "";
  document.getElementById("delegateSelect").innerHTML = tOpts; document.getElementById("delegateSelect").value = state.settings.delegate || "";
  document.getElementById("oppSelectDropdown").innerHTML = '<option value="">-- Lijst --</option>' + state.opponents.map(function (o) { return '<option value="' + o + '">' + o + '</option>'; }).join("");
  document.getElementById("ourTeam").value = state.settings.ourTeam || "";
  document.getElementById("oppTeam").value = state.settings.oppTeam || "Tegenstander";
  document.getElementById("oppColor").value = state.settings.oppColor || "#2563eb";
  document.getElementById("homeAway").value = state.settings.homeAway || "Thuis";
  document.getElementById("gameFormat").value = state.settings.format || "8v8";
  populateFormationDropdown();
  document.getElementById("formationSelect").value = state.settings.formation;
  document.getElementById("playersOnFieldCount").value = state.settings.fieldCount;
  document.getElementById("totalPeriods").value = state.settings.periods;
  document.getElementById("minsPerPeriod").value = state.settings.minsPerPeriod;
  document.getElementById("formatSummaryLabel").textContent = state.settings.format + " · " + state.settings.formation;
  if (state.settings.icalUrl) document.getElementById("icalFeedUrl").value = state.settings.icalUrl;
  var isCustomForm = (state.settings.formation || "").indexOf("⭐") === 0;
  document.getElementById("delCustomFormBtn").style.display = isCustomForm ? "inline-block" : "none";
  document.getElementById("matchDelCustomFormBtn").style.display = isCustomForm ? "inline-block" : "none";

  var slots = getActiveSlots();
  document.getElementById("matchSquadCount").textContent = state.matchPlayers.length;
  var vrijHtml = "", bezetHtml = "";
  state.squad.forEach(function (s) {
    if (state.matchPlayers.some(function (m) { return m.name === s.name; })) return;
    var anderePl = getPloegWaarSpelerAlSpeelt(s.name), lbl = (s.num ? "#" + s.num + " " : "") + s.name;
    if (anderePl) bezetHtml += '<option value="" disabled style="color:#9ca3af;">🚫 ' + lbl + ' (al bij ' + anderePl + ')</option>';
    else vrijHtml += '<option value="' + s.name.replace(/"/g, "&quot;") + '">' + lbl + '</option>';
  });
  document.getElementById("squadDropdown").innerHTML = '<option value="">-- Selecteer speler --</option>' + vrijHtml + bezetHtml;

  var guestBox = document.getElementById("clubWidePlayerSearchBox");
  if (guestBox) guestBox.style.display = profKeys.length > 1 ? "block" : "none";

  document.getElementById("matchPlayersList").innerHTML = state.matchPlayers.map(function (p, idx) {
    var posOpts = '<option value="bench"' + (!p.onField ? ' selected' : '') + '>Bank</option>' + slots.map(function (sl, sIdx) {
      var occ = state.matchPlayers.find(function (o, oi) { return oi !== idx && o.onField && o.slotIdx === sIdx; });
      return '<option value="' + sIdx + '"' + (p.onField && p.slotIdx === sIdx ? ' selected' : '') + '>' + sl.pos + (occ ? ' (' + occ.name + ')' : '') + '</option>';
    }).join("");
    var gastBadge = p.guestFrom ? '<span class="badge" style="background:#e0f2fe;color:#0369a1;font-size:0.72rem;">Gast · ' + p.guestFrom + '</span>' : '';
    return '<div class="player-row"><div class="flex-row" style="gap:8px;flex-wrap:nowrap;">' +
      '<input type="number" min="1" max="99" placeholder="Nr" value="' + (p.num || '') + '" onchange="changeMatchPlayerNum(' + idx + ',this.value)" style="width:54px;padding:5px;text-align:center;font-weight:800;">' +
      (p.photo ? '<img src="' + p.photo + '" style="width:30px;height:30px;border-radius:50%;object-fit:cover;border:2px solid var(--primary);">' : '') +
      '<b>' + p.name + '</b>' + gastBadge + '</div><div class="flex-row">' +
      '<select style="width:auto;padding:5px 8px;font-size:0.85rem;" onchange="assignPlayerToSlot(' + idx + ',this.value)">' + posOpts + '</select>' +
      '<button type="button" class="btn-outline btn-sm" style="color:var(--danger);" onclick="removeMatchPlayer(' + idx + ')">✕</button></div></div>';
  }).join("");

  document.getElementById("labelOurTeam").textContent = state.settings.ourTeam || "Wij";
  var oppLbl = document.getElementById("labelOppTeam"), oppBtn = document.getElementById("oppScorePlusBtn");
  oppLbl.textContent = state.settings.oppTeam || "Zij"; oppLbl.style.background = state.settings.oppColor || "#2563eb"; oppLbl.style.padding = "3px 8px"; oppLbl.style.borderRadius = "8px";
  if (oppBtn) oppBtn.style.background = state.settings.oppColor || "#2563eb";
  document.getElementById("ourScore").textContent = state.score.our; document.getElementById("oppScore").textContent = state.score.opp;
  document.getElementById("currentPeriodDisplay").textContent = state.clock.period; document.getElementById("totalPeriodsDisplay").textContent = state.settings.periods;
  updateStadiumLedClock();

  var outOpts = "", inOpts = "", allOpts = '<option value="">-- Kies --</option>';
  state.matchPlayers.forEach(function (pl) {
    var lbl = (pl.num ? pl.num + ' ' : '') + pl.name;
    allOpts += '<option value="' + pl.name + '">' + lbl + '</option>';
    if (pl.onField) outOpts += '<option value="' + pl.name + '">' + ((pl.slotIdx >= 0 && slots[pl.slotIdx]) ? slots[pl.slotIdx].pos + ' · ' : '') + lbl + '</option>';
    else inOpts += '<option value="' + pl.name + '">' + lbl + '</option>';
  });
  document.getElementById("subOutSelect").innerHTML = outOpts; document.getElementById("subInSelect").innerHTML = inOpts;
  document.getElementById("goalScorerSelect").innerHTML = allOpts; document.getElementById("goalAssistSelect").innerHTML = allOpts;
  document.getElementById("cardPlayerSelect").innerHTML = allOpts;

  document.getElementById("queuedSubsList").innerHTML = state.queuedSubs.map(function (s, i) { return '<div class="player-row"><span><b>' + s.out + '</b> ➔ <b>' + s.in + '</b></span><button type="button" class="btn-outline btn-sm" onclick="state.queuedSubs.splice(' + i + ',1);render();">✕</button></div>'; }).join("");
  document.getElementById("confirmSubsBtn").style.display = state.queuedSubs.length > 0 ? "block" : "none";

  renderStatsTableOnly();
  document.getElementById("goalLogContainer").innerHTML = state.goalLog.length ? "<b>⚽ Doelpunten:</b><ul>" + state.goalLog.map(function (g) { return "<li><b>" + g.score + "</b> · Min " + g.minute + " – <b>" + g.scorer + "</b>" + (g.assist ? " (assist: " + g.assist + ")" : "") + "</li>"; }).join("") + "</ul>" : "";
  document.getElementById("cardLogContainer").innerHTML = state.cardLog.length ? "<b>🟨🟥 Kaarten:</b><ul>" + state.cardLog.map(function (c, i) { return "<li>" + (c.type === "Geel" ? "🟨" : "🟥") + " Min " + c.minute + " – <b>" + c.player + "</b> <button type='button' class='btn-outline btn-sm no-print' style='padding:1px 6px;min-height:22px;' onclick='removeCardLog(" + i + ")'>✕</button></li>"; }).join("") + "</ul>" : "";
  document.getElementById("matchNotes").value = state.matchNotes || "";
  document.getElementById("printMatchHeader").innerHTML = "<h2 style='margin:0 0 4px;color:#dc2626;'>⚽ " + (state.settings.ourTeam || "Wij") + " vs " + state.settings.oppTeam + " (" + state.settings.homeAway + ")</h2><div><b>Eindstand:</b> " + state.score.our + " - " + state.score.opp + " | <b>Formatie:</b> " + state.settings.format + " (" + state.settings.formation + ")</div>";

  renderPitch(); renderPlannedSubsUI(); renderLiveWisselBlok(); renderScheduleUI(); pasMenuRechtenToe();

  document.querySelectorAll("#clubDetails input, #clubDetails button, #matchDetails input, #matchDetails select:not(#teamProfileSelect):not(#coachSelect):not(#t2Select):not(#delegateSelect), #matchDetails button:not(.delegate-add-staff), #scanLineupPhotoBtn, #loadPrevLineupBtn").forEach(function (el) {
    if (el.closest("#cloudSyncBox")) return;
    el.disabled = !isTrainer; el.style.opacity = isTrainer ? "" : "0.45"; el.style.pointerEvents = isTrainer ? "" : "none";
  });
  if (typeof applyTranslations === "function") applyTranslations();
}
var DICT = {
  fr: { "🏠 Startmenu": "🏠 Menu principal", "1. Ploeg & Wedstrijdgegevens": "1. Équipe & Infos Match", "2. Spelerslijst & Staf beheren": "2. Effectif & Staff", "2b. Wedstrijdkalender / Agenda": "2b. Calendrier des matchs", "3. Opstelling & Wisselplan": "3. Composition & Changements", "4. Live Wedstrijd starten": "4. Démarrer le match en direct", "5. Speeltijd & Verslag (PDF)": "5. Temps de jeu & Rapport (PDF)", "🔄 Wisselen": "🔄 Remplacements", "⚽ Doelpunt registreren": "⚽ Enregistrer un but", "🟨🟥 Kaart registreren": "🟨🟥 Enregistrer un carton", "▶ Start": "▶ Démarrer", "⏸ Pauze": "⏸ Pause", "Volgende periode": "Période suivante", "Opnieuw": "Réinitialiser", "✓ Beginopstelling bevestigen": "✓ Confirmer la composition", "+ Wissel klaarzetten": "+ Préparer le changement", "✓ Doelpunt bevestigen": "✓ Confirmer le but", "🟨 Gele kaart": "🟨 Carton jaune", "🟥 Rode kaart": "🟥 Carton rouge", "📄 Opslaan als PDF": "📄 Enregistrer en PDF", "📋 CSV exporteren": "📋 Exporter CSV", "Bank": "Banc" },
  en: { "🏠 Startmenu": "🏠 Home Menu", "1. Ploeg & Wedstrijdgegevens": "1. Team & Match Details", "2. Spelerslijst & Staf beheren": "2. Squad & Staff", "2b. Wedstrijdkalender / Agenda": "2b. Match Calendar", "3. Opstelling & Wisselplan": "3. Lineup & Sub Plan", "4. Live Wedstrijd starten": "4. Start Live Match", "5. Speeltijd & Verslag (PDF)": "5. Playing Time & Report (PDF)", "🔄 Wisselen": "🔄 Substitutions", "⚽ Doelpunt registreren": "⚽ Record Goal", "🟨🟥 Kaart registreren": "🟨🟥 Record Card", "▶ Start": "▶ Start", "⏸ Pauze": "⏸ Pause", "Volgende periode": "Next period", "Opnieuw": "Reset", "✓ Beginopstelling bevestigen": "✓ Confirm starting lineup", "+ Wissel klaarzetten": "+ Queue substitution", "✓ Doelpunt bevestigen": "✓ Confirm goal", "🟨 Gele kaart": "🟨 Yellow card", "🟥 Rode kaart": "🟥 Red card", "📄 Opslaan als PDF": "📄 Save as PDF", "📋 CSV exporteren": "📋 Export CSV", "Bank": "Bench" },
  de: { "🏠 Startmenu": "🏠 Hauptmenü", "1. Ploeg & Wedstrijdgegevens": "1. Team & Spieldaten", "2. Spelerslijst & Staf beheren": "2. Kader & Trainer", "2b. Wedstrijdkalender / Agenda": "2b. Spielkalender", "3. Opstelling & Wisselplan": "3. Aufstellung & Wechselplan", "4. Live Wedstrijd starten": "4. Live-Spiel starten", "5. Speeltijd & Verslag (PDF)": "5. Spielzeit & Bericht (PDF)", "🔄 Wisselen": "🔄 Auswechslungen", "⚽ Doelpunt registreren": "⚽ Tor eintragen", "🟨🟥 Kaart registreren": "🟨🟥 Karte eintragen", "▶ Start": "▶ Start", "⏸ Pauze": "⏸ Pause", "Volgende periode": "Nächste Halbzeit", "Opnieuw": "Zurücksetzen", "✓ Beginopstelling bevestigen": "✓ Startaufstellung bestätigen", "+ Wissel klaarzetten": "+ Wechsel vorbereiten", "✓ Doelpunt bevestigen": "✓ Tor bestätigen", "🟨 Gele kaart": "🟨 Gelbe Karte", "🟥 Rode kaart": "🟥 Rote Karte", "📄 Opslaan als PDF": "📄 Als PDF speichern", "📋 CSV exporteren": "📋 CSV exportieren", "Bank": "Bank" }
};

function changeAppLanguage(val) { localStorage.setItem("ksvo_app_lang", val); applyTranslations(); }
function applyTranslations() {
  var pref = localStorage.getItem("ksvo_app_lang") || "auto";
  var prefSel = document.getElementById("prefLanguage"); if (prefSel) prefSel.value = pref;
  var lang = (pref !== "auto" && DICT[pref]) ? pref : (navigator.language || "nl").slice(0, 2).toLowerCase();
  if (!DICT[lang]) lang = "nl";
  document.documentElement.lang = lang;
  if (lang === "nl") return;
  var map = DICT[lang], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false), node;
  while ((node = walker.nextNode())) {
    if (!node.parentElement || node.parentElement.tagName === "SCRIPT" || node.parentElement.tagName === "STYLE") continue;
    var tr = node.nodeValue.trim();
    if (tr && map[tr]) node.nodeValue = node.nodeValue.replace(tr, map[tr]);
  }
}

function voegSleepHandvattenToe() {
  var blokken = ["clockBox", "pitchDetails", "subCard", "goalCard", "cardCard", "analysisDetails"];
  blokken.forEach(function (id) {
    var el = document.getElementById(id);
    if (!el || el.querySelector(".drag-corner-handle")) return;
    var handle = document.createElement("div");
    handle.className = "drag-corner-handle"; handle.innerHTML = "⇅";
    handle.style.cssText = "position:absolute; top:8px; right:8px; z-index:30; width:38px; height:38px; border-radius:10px; display:flex; align-items:center; justify-content:center; background:" + (id === "clockBox" ? "rgba(255,255,255,0.18); color:#fff;" : "rgba(15,23,42,0.12); color:var(--text);") + " font-size:1.25rem; font-weight:900; cursor:grab; touch-action:none; border:1px solid rgba(128,128,128,0.25);";
    handle.onclick = function (e) { e.preventDefault(); e.stopPropagation(); };
    var actief = false, scrollInt = null;
    function start() { actief = true; handle.style.background = "var(--primary)"; handle.style.color = "#fff"; el.style.outline = "3px solid var(--primary)"; }
    function move(y) {
      if (!actief) return;
      clearInterval(scrollInt);
      if (y < 90) scrollInt = setInterval(function () { window.scrollBy(0, -12); }, 20);
      else if (y > window.innerHeight - 90) scrollInt = setInterval(function () { window.scrollBy(0, 12); }, 20);
      Array.from(el.parentNode.children).filter(function (c) { return blokken.indexOf(c.id) > -1 && c.style.display !== "none"; }).forEach(function (ander) {
        if (ander === el) return;
        var rect = ander.getBoundingClientRect();
        if ((el.compareDocumentPosition(ander) & Node.DOCUMENT_POSITION_PRECEDING) && y < rect.bottom - 35) el.parentNode.insertBefore(el, ander);
        else if ((el.compareDocumentPosition(ander) & Node.DOCUMENT_POSITION_FOLLOWING) && y > rect.top + 35) el.parentNode.insertBefore(el, ander.nextSibling);
      });
    }
    function stop() {
      if (!actief) return;
      actief = false; clearInterval(scrollInt); el.style.outline = "";
      handle.style.background = id === "clockBox" ? "rgba(255,255,255,0.18)" : "rgba(15,23,42,0.12)";
      handle.style.color = id === "clockBox" ? "#fff" : "var(--text)";
      var p = getUserPrefs(), volg = Array.from(document.body.children).map(function (c) { return c.id; }).filter(function (x) { return blokken.indexOf(x) > -1; });
      (p.order || []).forEach(function (x) { if (volg.indexOf(x) === -1) volg.push(x); });
      p.order = volg; saveUserPrefs(p);
    }
    handle.addEventListener("touchstart", function (e) { e.stopPropagation(); start(); }, { passive: true });
    handle.addEventListener("touchmove", function (e) { if (actief) { e.preventDefault(); move(e.touches[0].clientY); } }, { passive: false });
    handle.addEventListener("touchend", stop);
    handle.addEventListener("mousedown", function (e) { e.preventDefault(); start(); function mv(ev) { move(ev.clientY); } function up() { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); stop(); } window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up); });
    el.appendChild(handle);
  });
}

var huidigeVersieTijd = "";
function maakVersieCodeVanDatum(str) {
  if (!str) return "Lokaal";
  var d = new Date(str);
  return isNaN(d.getTime()) ? str : d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0") + "-" + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}
function getHuidigeAppVersie() { return maakVersieCodeVanDatum(huidigeVersieTijd || localStorage.getItem("submanager_last_modified") || document.lastModified); }
function closeUpdateModal() {
  var p = localStorage.getItem("submanager_pending_time"); if (p) localStorage.setItem("submanager_last_modified", p);
  localStorage.removeItem("submanager_pending_time"); localStorage.removeItem("submanager_just_updated");
  var m = document.getElementById("updateModal"); if (m) m.style.display = "none";
}

function checkVoorNieuweUpdate() {
  if (window.location.protocol.indexOf("http") !== 0 || document.hidden) return;
  fetch(window.location.href.split("#")[0].split("?")[0] + "?t=" + Date.now(), { method: "HEAD", cache: "no-store" }).then(function (res) {
    var lastMod = res.headers.get("Last-Modified"); if (!lastMod) return;
    huidigeVersieTijd = lastMod;
    var vFooter = document.getElementById("menuVersionFooter"); if (vFooter) vFooter.textContent = "📱 App-versie: " + getHuidigeAppVersie();
    var vorige = localStorage.getItem("submanager_last_modified");
    if (vorige && vorige !== lastMod && !(state.clock && state.clock.running)) {
      localStorage.setItem("submanager_last_modified", lastMod); localStorage.setItem("submanager_pending_time", lastMod); localStorage.setItem("submanager_just_updated", "true");
      window.location.reload();
    } else if (!vorige) localStorage.setItem("submanager_last_modified", lastMod);
  }).catch(function () {});
}

(function initApp() {
  setTimeout(function () { var s = document.getElementById("splashScreen"); if (s) s.classList.add("hidden"); }, 1200);
  if (localStorage.getItem("ksvo_submanager_unlocked") === "true") unlockScreen();

  var ocr = document.createElement("script"); ocr.src = ["https://", "cdn.jsdelivr", ".net/npm/tesseract.js@5/dist/tesseract.min.js"].join(""); document.head.appendChild(ocr);
  var pdfBase = ["https://", "cdnjs.cloudflare", ".com/ajax/libs/pdf.js/3.11.174/"].join(""), pdf = document.createElement("script");
  pdf.src = pdfBase + "pdf.min.js"; pdf.onload = function () { if (window.pdfjsLib) window.pdfjsLib.GlobalWorkerOptions.workerSrc = pdfBase + "pdf.worker.min.js"; }; document.head.appendChild(pdf);

  window.addEventListener("blur", function () { document.body.classList.add("privacy-blur"); });
  window.addEventListener("focus", function () { document.body.classList.remove("privacy-blur"); });
  document.addEventListener("visibilitychange", function () {
    document.body.classList.toggle("privacy-blur", document.hidden);
    if (!document.hidden) { registerDeviceActivity(); checkSessionValidity(); pullPloegUitCloud(false); if (isAdminDevice()) pullAdminVault(false, false); checkVoorNieuweUpdate(); }
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(function () {});
  document.addEventListener("pointerdown", function () { if ("wakeLock" in navigator && document.visibilityState === "visible") navigator.wakeLock.request("screen").catch(function () {}); });

  load(); applyUserTheme(); voegSleepHandvattenToe(); showHomeDashboard(); checkSessionValidity();
  setTimeout(controleerAutoLoginLinks, 150);
  setTimeout(function () { pullPloegUitCloud(false); if (isAdminDevice()) pullAdminVault(false, false); checkVoorNieuweUpdate(); }, 600);
  if (localStorage.getItem("submanager_just_updated") === "true") {
    setTimeout(function () {
      var b = document.getElementById("updateVersionBadge"), m = document.getElementById("updateModal");
      if (b) b.textContent = "Versie " + getHuidigeAppVersie(); if (m) m.style.display = "flex";
    }, 1500);
  }
})();
