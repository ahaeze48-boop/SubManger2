var actiefTijdstip = "START";
var bankBalkOpen = false;
var geselecteerdeBankSpeler = null;
var veldRuilEersteSlot = null;

function getBaseFormat() {
  var fmt = state.settings.format;
  if (fmt === "8v8_u12" || fmt === "custom") return "8v8";
  if (fmt === "11v11_4x20") return "11v11";
  return FORMATIONS[fmt] ? fmt : "8v8";
}

function getActiveSlots() {
  var fMap = FORMATIONS[getBaseFormat()] || FORMATIONS["8v8"];
  var slots = fMap[state.settings.formation];
  if (!slots) {
    var firstKey = Object.keys(fMap)[0];
    state.settings.formation = firstKey;
    slots = fMap[firstKey];
  }
  return slots;
}

function populateFormationDropdown() {
  var fmt = document.getElementById("gameFormat").value, sel = document.getElementById("formationSelect");
  var current = state.settings.formation;
  sel.innerHTML = "";
  var baseFmt = (fmt === "8v8_u12") ? "8v8" : (fmt === "11v11_4x20" ? "11v11" : fmt);
  var groups = baseFmt === "custom" ? ["5v5", "8v8", "11v11"] : [baseFmt];
  groups.forEach(function (g) {
    Object.keys(FORMATIONS[g]).forEach(function (fName) {
      var opt = document.createElement("option");
      opt.value = fName; opt.textContent = baseFmt === "custom" ? g + " · " + fName : fName;
      if (fName === current) opt.selected = true;
      sel.appendChild(opt);
    });
  });
  var newOpt = document.createElement("option");
  newOpt.value = "__NEW_CUSTOM__"; newOpt.textContent = "➕ Eigen formatie maken..."; newOpt.style.fontWeight = "bold";
  sel.appendChild(newOpt);
  if (!sel.value && sel.options.length > 0) sel.selectedIndex = 0;
}

function onGameFormatChange() {
  var fmt = document.getElementById("gameFormat").value;
  state.settings.format = fmt;
  var map = { "5v5":, "8v8":, "8v8_u12":, "11v11":, "11v11_4x20": [11, 4, 20] };
  if (map[fmt]) {
    document.getElementById("playersOnFieldCount").value = map[fmt][0];
    document.getElementById("totalPeriods").value = map[fmt][1];
    document.getElementById("minsPerPeriod").value = map[fmt][2];
  }
  populateFormationDropdown();
  state.settings.formation = document.getElementById("formationSelect").value;
  saveSettings(); applyFormation(true);
}

function applyFormation(doSave) {
  var sel = document.getElementById("formationSelect");
  if (sel && sel.value === "__NEW_CUSTOM__") {
    sel.value = state.settings.formation || "1-3-3-1";
    startNieuweEigenFormatie(); return;
  }
  state.settings.formation = sel.value;
  var slots = getActiveSlots(), onField = state.matchPlayers.filter(function (p) { return p.onField; });
  for (var i = 0; i < onField.length; i++) onField[i].slotIdx = i < slots.length ? i : -1;
  if (doSave) { save(); render(); }
}function genereerSlotsUitCijfers(formatieTekst, verwachtAantal) {
  var cijfers = (formatieTekst.match(/\d+/g) || []).map(Number);
  if (cijfers.length < 2) return null;
  var totaal = cijfers.reduce(function (a, b) { return a + b; }, 0);
  if (totaal === verwachtAantal - 1 && cijfers[0] !== 1) { cijfers.unshift(1); totaal += 1; }
  if (totaal !== verwachtAantal || cijfers[0] !== 1) {
    return { fout: "De som van jouw cijfers (" + totaal + ") komt niet overeen met " + verwachtAantal + " spelers op het veld (begin met 1 voor de keeper)." };
  }
  var slots = [{ pos: "K", x: 50, y: 90 }], lijnen = cijfers.slice(1), nLijn = lijnen.length;
  lijnen.forEach(function (aantal, lIdx) {
    var y = nLijn === 1 ? 45 : Math.round(72 - (lIdx * (54 / (nLijn - 1))));
    for (var p = 0; p < aantal; p++) {
      var x = aantal === 1 ? 50 : Math.round(16 + (p * (68 / (aantal - 1))));
      var pos = lIdx === 0 ? (aantal === 1 ? "CV" : (p === 0 ? "LV" : (p === aantal - 1 ? "RV" : "CV"))) :
                (lIdx === nLijn - 1 ? (aantal === 1 ? "SP" : (p === 0 ? "LA" : (p === aantal - 1 ? "RA" : "SP"))) :
                (aantal === 1 ? "CM" : (p === 0 ? "LM" : (p === aantal - 1 ? "RM" : "CM"))));
      slots.push({ pos: pos, x: x, y: y });
    }
  });
  return { slots: slots };
}

function startNieuweEigenFormatie() {
  var baseFmt = getBaseFormat(), veldAantal = Number(state.settings.fieldCount) || 8;
  var vb = veldAantal === 5 ? "1-2-1-1" : (veldAantal === 11 ? "1-4-2-3-1" : "1-2-4-1");
  var naam = prompt("Geef jouw nieuwe " + baseFmt + "-formatie op (" + veldAantal + " spelers):\nTyp een cijferreeks (bijv. '" + vb + "') OF een vrije naam om zelf te slepen:");
  if (!naam || !naam.trim()) { render(); return; }
  var schoneNaam = "⭐ " + naam.trim().replace(/^⭐\s*/, "");
  if (/\d+\s*[- ]\s*\d+/.test(naam)) {
    var autoRes = genereerSlotsUitCijfers(naam, veldAantal);
    if (autoRes && autoRes.fout) { alert("⚠️ " + autoRes.fout); render(); return; }
    state.customFormations[baseFmt][schoneNaam] = autoRes.slots; FORMATIONS[baseFmt][schoneNaam] = autoRes.slots;
    state.settings.formation = schoneNaam; applyFormation(false); save(); render();
    alert("✅ Formatie '" + schoneNaam + "' is aangemaakt!");
  } else {
    state.customFormations[baseFmt][schoneNaam] = JSON.parse(JSON.stringify(getActiveSlots()));
    FORMATIONS[baseFmt][schoneNaam] = state.customFormations[baseFmt][schoneNaam];
    state.settings.formation = schoneNaam; applyFormation(false); save(); render();
    if (!customPositionMode) toggleCustomPositionMode();
    if (typeof openDashboardRoute === "function") openDashboardRoute("lineup");
    alert("✅ Formatie '" + schoneNaam + "' aangemaakt! Sleep de rondjes naar de gewenste plek en klik op '💾 Opslaan'.");
  }
}

function toggleCustomPositionMode() {
  customPositionMode = !customPositionMode;
  var btn = document.getElementById("toggleCustomPosBtn"), saveBtn = document.getElementById("saveCustomFormBtn");
  btn.textContent = customPositionMode ? "✏️ Posities zelf verslepen: AAN (sleep rondjes)" : "✏️ Posities zelf verslepen: UIT";
  btn.style.background = customPositionMode ? "var(--primary)" : ""; btn.style.color = customPositionMode ? "#fff" : "";
  saveBtn.style.display = customPositionMode ? "inline-block" : "none";
  renderPitch();
}

function saveCustomFormation() {
  var baseFmt = getBaseFormat(), naam = prompt("Naam voor deze " + baseFmt + " formatie:");
  if (!naam || !naam.trim()) return;
  naam = "⭐ " + naam.trim().replace(/^⭐\s*/, "");
  state.customFormations[baseFmt][naam] = JSON.parse(JSON.stringify(getActiveSlots()));
  FORMATIONS[baseFmt][naam] = state.customFormations[baseFmt][naam];
  state.settings.formation = naam; customPositionMode = false;
  document.getElementById("toggleCustomPosBtn").textContent = "✏️ Posities zelf verslepen: UIT";
  document.getElementById("toggleCustomPosBtn").style.background = ""; document.getElementById("toggleCustomPosBtn").style.color = "";
  document.getElementById("saveCustomFormBtn").style.display = "none";
  save(); render();
}

function deleteCustomFormation() {
  var baseFmt = getBaseFormat(), cur = state.settings.formation;
  if (!cur || cur.indexOf("⭐") !== 0 || !confirm("Eigen formatie '" + cur + "' definitief verwijderen?")) return;
  if (state.customFormations[baseFmt]) delete state.customFormations[baseFmt][cur];
  if (FORMATIONS[baseFmt]) delete FORMATIONS[baseFmt][cur];
  state.settings.formation = Object.keys(FORMATIONS[baseFmt])[0] || "1-3-3-1";
  save(); render();
}
function getPloegWaarSpelerAlSpeelt(playerName) {
  var actief = state.teamProfiles && state.teamProfiles[state.activeTeamId];
  var gekoppeld = (actief && actief.linkedTeams) || [];
  var targetLower = (playerName || "").trim().toLowerCase();
  for (var i = 0; i < gekoppeld.length; i++) {
    var prof = state.teamProfiles[gekoppeld[i]];
    if (prof && (prof.matchPlayers || []).some(function (mp) { return (mp.name || "").trim().toLowerCase() === targetLower; })) {
      return prof.name || "andere ploeg";
    }
  }
  return null;
}

function addPlayerFromDropdown() {
  var val = document.getElementById("squadDropdown").value;
  if (!val) return;
  addMatchPlayerByName(val); save(); render();
}

function addAllSquadPlayers() {
  state.squad.forEach(function (s) { if (!getPloegWaarSpelerAlSpeelt(s.name)) addMatchPlayerByName(s.name); });
  save(); render();
}

function findFirstFreeSlot() {
  var slots = getActiveSlots(), used = {};
  state.matchPlayers.forEach(function (p) { if (p.onField && p.slotIdx >= 0) used[p.slotIdx] = true; });
  for (var i = 0; i < slots.length; i++) if (!used[i]) return i;
  return -1;
}

function addMatchPlayerByName(name) {
  if (state.matchPlayers.some(function (p) { return p.name === name; })) return;
  var sqObj = state.squad.find(function (s) { return s.name === name; }) || { num: "", name: name, photo: "" };
  var fieldCount = state.matchPlayers.filter(function (p) { return p.onField; }).length;
  var canStart = fieldCount < state.settings.fieldCount;
  state.matchPlayers.push({
    num: sqObj.num, name: sqObj.name, photo: sqObj.photo || "",
    onField: canStart, slotIdx: canStart ? findFirstFreeSlot() : -1,
    playSeconds: 0, benchCount: 0, goals: 0, assists: 0, plusMinus: 0, benchOrder: Date.now() + Math.random()
  });
}

function zoekSpelerInAllePloegen(zoekterm) {
  var resBox = document.getElementById("clubWideSearchResults");
  if (!resBox) return;
  var term = (zoekterm || "").trim().toLowerCase();
  if (term.length < 2) { resBox.innerHTML = ""; return; }
  var gevonden = [], gezieneNamen = {};
  Object.keys(state.teamProfiles || {}).forEach(function (teamId) {
    if (teamId === state.activeTeamId) return;
    var prof = state.teamProfiles[teamId], ploegNaam = (prof && prof.name) ? prof.name : "Andere ploeg";
    (prof.squad || []).forEach(function (sp) {
      var spNaam = (sp.name || "").trim(), key = spNaam.toLowerCase();
      if (spNaam && key.indexOf(term) > -1 && !gezieneNamen[key] && !state.squad.some(function (own) { return own.name.toLowerCase() === key; })) {
        gezieneNamen[key] = true;
        gevonden.push({ name: spNaam, photo: sp.photo || "", teamName: ploegNaam });
      }
    });
  });
  resBox.innerHTML = gevonden.length === 0 ? '<div style="font-size:0.8rem; color:var(--muted); padding:4px 2px;">Geen spelers gevonden in andere ploegen.</div>' :
    gevonden.slice(0, 8).map(function (item) {
      var alInMatch = state.matchPlayers.some(function (mp) { return mp.name.toLowerCase() === item.name.toLowerCase(); });
      return '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 8px; background:var(--card); border:1px solid var(--border); border-radius:8px; margin-top:4px;">' +
        '<span><b>' + item.name + '</b> <span class="badge" style="background:#e0f2fe; color:#0369a1;">' + item.teamName + '</span></span>' +
        (alInMatch ? '<span style="font-size:0.78rem; font-weight:800; color:#16a34a;">✓ Opgesteld</span>' :
          '<button type="button" class="btn-primary btn-sm" style="min-height:32px; padding:3px 10px;" onclick="roepGastspelerOpUitAnderePloeg(\'' + item.name.replace(/'/g, "\\'") + '\', \'' + (item.photo || "").replace(/'/g, "\\'") + '\', \'' + item.teamName.replace(/'/g, "\\'") + '\')">+ Oproepen</button>') + '</div>';
    }).join("");
}

function roepGastspelerOpUitAnderePloeg(naam, fotoData, herkomstPloeg) {
  if (!naam || state.matchPlayers.some(function (p) { return p.name.toLowerCase() === naam.toLowerCase(); })) return;
  var canStart = state.matchPlayers.filter(function (p) { return p.onField; }).length < (state.settings.fieldCount || 8);
  state.matchPlayers.push({ num: "", name: naam, photo: fotoData || "", guestFrom: herkomstPloeg || "Andere ploeg", onField: canStart, slotIdx: canStart ? findFirstFreeSlot() : -1, playSeconds: 0, benchCount: 0, goals: 0, assists: 0, plusMinus: 0, benchOrder: Date.now() + Math.random() });
  var zoekIn = document.getElementById("clubWidePlayerSearchInput"), resBox = document.getElementById("clubWideSearchResults");
  if (zoekIn) zoekIn.value = ""; if (resBox) resBox.innerHTML = "";
  save(); render();
}
function assignPlayerToSlot(playerIdx, newSlotVal) {
  var p = state.matchPlayers[playerIdx];
  if (newSlotVal === "bench") { p.onField = false; p.slotIdx = -1; }
  else {
    var targetSlot = parseInt(newSlotVal, 10);
    var occ = state.matchPlayers.find(function (o, idx) { return idx !== playerIdx && o.onField && o.slotIdx === targetSlot; });
    if (occ) { if (p.onField) occ.slotIdx = p.slotIdx; else { occ.onField = false; occ.slotIdx = -1; } }
    p.onField = true; p.slotIdx = targetSlot;
  }
  save(); render();
}

function swapPitchSlots(slotA, slotB) {
  if (slotA === slotB || slotA === null || slotB === null) return;
  var pA = state.matchPlayers.find(function (p) { return p.onField && p.slotIdx === slotA; });
  var pB = state.matchPlayers.find(function (p) { return p.onField && p.slotIdx === slotB; });
  if (pA) pA.slotIdx = slotB;
  if (pB) pB.slotIdx = slotA;
  save(); render();
}

function changeMatchPlayerNum(idx, newNum) {
  if (state.matchPlayers[idx]) { state.matchPlayers[idx].num = String(newNum).trim(); save(); render(); }
}

function removeMatchPlayer(idx) { state.matchPlayers.splice(idx, 1); save(); render(); }

function wisEnkelWisselplan() {
  if ((state.plannedSubs || []).length === 0) { kiesTijdstipOpVeld("START"); alert("Het wisselplan is al leeg."); return; }
  if (!confirm("Enkel de " + state.plannedSubs.length + " geplande wissel(s) wissen?")) return;
  state.plannedSubs = []; state.plannedPosSwaps = []; state.queuedSubs = [];
  kiesTijdstipOpVeld("START"); save(); render();
}

function wisVolledigeOpstellingEnWissels() {
  if (state.matchPlayers.length === 0 && (state.plannedSubs || []).length === 0) { kiesTijdstipOpVeld("START"); return; }
  if (!confirm("Volledige opstelling én wisselplan wissen?")) return;
  state.matchPlayers = []; state.plannedSubs = []; state.plannedPosSwaps = []; state.queuedSubs = [];
  tapSelectedSlot = null; veldRuilEersteSlot = null;
  kiesTijdstipOpVeld("START"); save(); render();
}

function confirmLineup() {
  var order = 1;
  state.matchPlayers.forEach(function (p) { if (!p.onField) { p.benchCount = 1; p.benchOrder = order++; } else p.benchCount = 0; });
  var snap = { opgeslagenOp: new Date().toLocaleDateString("nl-BE"), tegenstander: state.settings.oppTeam || "Vorige match", format: state.settings.format, formation: state.settings.formation, fieldCount: state.settings.fieldCount, periods: state.settings.periods, minsPerPeriod: state.settings.minsPerPeriod, players: state.matchPlayers.map(function (p, i) { return { num: p.num || "", name: p.name, photo: p.photo || "", onField: !!p.onField, slotIdx: p.slotIdx, benchOrder: p.benchOrder || (i + 1) }; }), plannedSubs: JSON.parse(JSON.stringify(state.plannedSubs || [])) };
  try { localStorage.setItem("submanager_prev_lineup_" + state.activeTeamId, JSON.stringify(snap)); } catch (e) {}
  save(); render();
}

function laadVorigeOpstelling() {
  var raw = localStorage.getItem("submanager_prev_lineup_" + state.activeTeamId);
  if (!raw) { alert("Nog geen vorige opstelling bewaard. Tik eerst op '✓ Beginopstelling bevestigen'."); return; }
  var snap = JSON.parse(raw);
  if (!confirm("📋 Vorige opstelling overnemen van " + snap.tegenstander + " (" + snap.opgeslagenOp + ")?")) return;
  if (state.clock.running && typeof toggleClock === "function") toggleClock();
  state.settings.format = snap.format || state.settings.format; state.settings.formation = snap.formation || state.settings.formation;
  state.settings.fieldCount = snap.fieldCount || state.settings.fieldCount; state.settings.periods = snap.periods || state.settings.periods; state.settings.minsPerPeriod = snap.minsPerPeriod || state.settings.minsPerPeriod;
  state.matchPlayers = snap.players.map(function (p, idx) {
    var sq = state.squad.find(function (s) { return s.name.toLowerCase() === p.name.toLowerCase(); });
    return { num: (sq && sq.num) ? sq.num : p.num, name: p.name, photo: (sq && sq.photo) ? sq.photo : (p.photo || ""), onField: p.onField, slotIdx: p.slotIdx, playSeconds: 0, benchCount: p.onField ? 0 : 1, goals: 0, assists: 0, plusMinus: 0, benchOrder: p.benchOrder || (idx + 1) };
  });
  state.plannedSubs = (snap.plannedSubs || []).map(function (s, i) { return { id: "ps_" + Date.now() + "_" + i, minute: s.minute, out: s.out, in: s.in, done: false }; });
  state.queuedSubs = []; save(); render();
}
function parseKommaMinuut(val) {
  var num = parseFloat(String(val || "").trim().replace(",", "."));
  return isNaN(num) ? NaN : Math.round(num * 100) / 100;
}

function formatKommaMinuut(num) {
  return String(Math.round(Number(num) * 100) / 100).replace(".", ",");
}

function haalTijdstippenOp() {
  var lijst = [], totalMins = (Number(state.settings.periods) || 4) * (Number(state.settings.minsPerPeriod) || 15);
  var stapEl = document.getElementById("planSubInterval"), stap = stapEl ? parseKommaMinuut(stapEl.value) : NaN;
  if (!isNaN(stap) && stap > 0 && stap < totalMins) {
    for (var m = stap; m < totalMins; m = Math.round((m + stap) * 100) / 100) if (lijst.indexOf(m) === -1) lijst.push(m);
  }
  (state.plannedSubs || []).forEach(function (s) {
    var pm = Number(s.minute);
    if (!isNaN(pm) && pm > 0 && lijst.indexOf(pm) === -1) lijst.push(pm);
  });
  return lijst.sort(function (a, b) { return a - b; });
}

function kiesTijdstipOpVeld(tijd) {
  actiefTijdstip = tijd; geselecteerdeBankSpeler = null; veldRuilEersteSlot = null;
  if (tijd === "START") bankBalkOpen = false;
  else {
    bankBalkOpen = true;
    var minIn = document.getElementById("planSubMinute");
    if (minIn) minIn.value = tijd;
    if (typeof renderPlannedSubsUI === "function") renderPlannedSubsUI();
  }
  renderPitch();
}

function voegNieuwTijdstipToe() {
  var tijden = haalTijdstippenOp(), stap = parseKommaMinuut((document.getElementById("planSubInterval") || {}).value) || 7.5;
  var voorstel = tijden.length > 0 ? Math.round((tijden[tijden.length - 1] + stap) * 100) / 100 : stap;
  var invoer = prompt("Nieuw wisselmoment toevoegen (bijv. 56):", formatKommaMinuut(voorstel));
  if (!invoer) return;
  var nieuwMin = parseKommaMinuut(invoer);
  if (!isNaN(nieuwMin) && nieuwMin > 0) kiesTijdstipOpVeld(nieuwMin);
}

function wijzigTijdstipOpTijdlijn(oudeMin) {
  var nieuwStr = prompt("Pas dit wisselmoment aan:", formatKommaMinuut(oudeMin));
  if (!nieuwStr) return;
  var nieuwMin = parseKommaMinuut(nieuwStr);
  if (isNaN(nieuwMin) || nieuwMin <= 0 || nieuwMin === oudeMin) return;
  (state.plannedSubs || []).forEach(function (s) { if (Number(s.minute) === Number(oudeMin)) s.minute = nieuwMin; });
  state.plannedSubs.sort(function (a, b) { return Number(a.minute) - Number(b.minute); });
  actiefTijdstip = nieuwMin; save(); render();
}

function toggleVeldBankBalk() { bankBalkOpen = !bankBalkOpen; geselecteerdeBankSpeler = null; renderPitch(); }
function kiesBankChip(naam) { geselecteerdeBankSpeler = (geselecteerdeBankSpeler === naam) ? null : naam; renderPitch(); }

function berekenExacteStandOpTijd(tijdNu, inclusiefHuidig) {
  var slots = getActiveSlots(), slotBezetting = {}, opVeldNamen = {};
  (state.matchPlayers || []).forEach(function (p) { if (p.onField && p.slotIdx >= 0 && p.slotIdx < slots.length) { slotBezetting[p.slotIdx] = p; opVeldNamen[p.name] = true; } });
  if (tijdNu !== "START" && !isNaN(Number(tijdNu))) {
    var targetMin = Number(tijdNu), acties = [];
    (state.plannedSubs || []).forEach(function (s, idx) { if (inclusiefHuidig ? (Number(s.minute) <= targetMin) : (Number(s.minute) < targetMin)) acties.push({ min: Number(s.minute), seq: s.seq || idx, type: "sub", data: s }); });
    (state.plannedPosSwaps || []).forEach(function (sw, idx) { if (inclusiefHuidig ? (Number(sw.minute) <= targetMin) : (Number(sw.minute) < targetMin)) acties.push({ min: Number(sw.minute), seq: sw.seq || (1000 + idx), type: "swap", data: sw }); });
    acties.sort(function (a, b) { return a.min !== b.min ? a.min - b.min : a.seq - b.seq; });
    acties.forEach(function (act) {
      if (act.type === "sub") {
        var s = act.data, gevSlot = -1;
        Object.keys(slotBezetting).forEach(function (idx) { if (slotBezetting[idx] && slotBezetting[idx].name === s.out) gevSlot = Number(idx); });
        var inSp = (state.matchPlayers || []).find(function (p) { return p.name === s.in; });
        if (gevSlot >= 0 && inSp) { delete opVeldNamen[s.out]; slotBezetting[gevSlot] = inSp; opVeldNamen[inSp.name] = true; }
      } else {
        var sw = act.data, tmp = slotBezetting[sw.slotA]; slotBezetting[sw.slotA] = slotBezetting[sw.slotB]; slotBezetting[sw.slotB] = tmp;
      }
    });
  }
  return { slotBezetting: slotBezetting, bank: (state.matchPlayers || []).filter(function (p) { return !opVeldNamen[p.name]; }) };
}
function ruilTweeVeldspelers(slotA, slotB) {
  if (slotA === slotB || slotA === null || slotB === null) return;
  if (actiefTijdstip === "START") { swapPitchSlots(slotA, slotB); return; }
  state.plannedPosSwaps = state.plannedPosSwaps || [];
  state.plannedPosSwaps.push({ id: "sw_" + Date.now() + Math.random(), seq: Date.now() + Math.random(), minute: Number(actiefTijdstip), slotA: Number(slotA), slotB: Number(slotB) });
  save(); render();
}

function verwerkBankNaarVeld(bankNaam, targetSlotIdx) {
  if (actiefTijdstip === "START") {
    var idxIn = state.matchPlayers.findIndex(function (p) { return p.name === bankNaam; });
    if (idxIn >= 0) assignPlayerToSlot(idxIn, targetSlotIdx);
    return;
  }
  var minNu = Number(actiefTijdstip), stand = berekenExacteStandOpTijd(minNu, true);
  var spelerOpSlot = stand.slotBezetting[targetSlotIdx];
  if (!spelerOpSlot) { alert("Sleep de bankspeler op een bezette positie."); return; }
  var veldNaam = spelerOpSlot.name;
  if (veldNaam === bankNaam) return;

  var uitRegel = (state.plannedSubs || []).find(function (s) { return Number(s.minute) === minNu && s.out === bankNaam; });
  if (uitRegel) {
    var verv = uitRegel.in;
    state.plannedSubs = state.plannedSubs.filter(function (s) { return s !== uitRegel; });
    bankNaam = verv;
    if (veldNaam === bankNaam) { save(); render(); return; }
  }
  var inRegel = (state.plannedSubs || []).find(function (s) { return Number(s.minute) === minNu && s.in === veldNaam; });
  if (inRegel) {
    if (inRegel.out === bankNaam) state.plannedSubs = state.plannedSubs.filter(function (s) { return s !== inRegel; });
    else { inRegel.in = bankNaam; inRegel.seq = Date.now() + Math.random(); }
    save(); render(); return;
  }
  state.plannedSubs = (state.plannedSubs || []).filter(function (s) {
    return Number(s.minute) !== minNu || (s.out !== veldNaam && s.in !== veldNaam && s.out !== bankNaam && s.in !== bankNaam);
  });
  state.plannedSubs.push({ id: "ps_" + Date.now() + Math.random(), seq: Date.now() + Math.random(), minute: minNu, out: veldNaam, in: bankNaam, done: false });
  state.plannedSubs.sort(function (a, b) { return Number(a.minute) - Number(b.minute); });
  geselecteerdeBankSpeler = null; save(); render();
}

function renderPitch() {
  var pitch = document.getElementById("footballPitch");
  if (!pitch) return;
  pitch.querySelectorAll(".pitch-slot").forEach(function (n) { n.remove(); });
  var isLive = currentRoute === "live";
  var railEl = document.getElementById("psdTimeRail"), drawerEl = document.getElementById("psdBankDrawer"), shellEl = document.getElementById("psdTimelineShell");
  if (railEl) railEl.style.display = isLive ? "none" : "flex";
  if (drawerEl) drawerEl.style.display = isLive ? "none" : "block";
  if (shellEl) shellEl.style.maxWidth = isLive ? "440px" : "490px";

  var tijden = haalTijdstippenOp();
  if (actiefTijdstip !== "START" && tijden.indexOf(Number(actiefTijdstip)) === -1) { tijden.push(Number(actiefTijdstip)); tijden.sort(function (a, b) { return a - b; }); }
  var stand = berekenExacteStandOpTijd(isLive ? "START" : actiefTijdstip, true);

  if (!isLive && railEl) {
    railEl.innerHTML = '<button type="button" onclick="kiesTijdstipOpVeld(\'START\')" style="padding:8px 4px; min-height:40px; border-radius:8px; font-size:0.78rem; font-weight:900; border:1px solid var(--border); ' +
      (actiefTijdstip === "START" ? 'background:#eab308; color:#111827;' : 'background:var(--card); color:var(--muted);') + '">START</button>' +
      tijden.map(function (m) {
        var act = Number(actiefTijdstip) === m;
        return '<button type="button" onclick="kiesTijdstipOpVeld(' + m + ')" ondblclick="wijzigTijdstipOpTijdlijn(' + m + ')" style="padding:8px 4px; min-height:38px; border-radius:8px; font-size:0.8rem; font-weight:800; border:1px solid var(--border); ' +
          (act ? 'background:var(--primary); color:#fff;' : 'background:var(--card); color:var(--text);') + '">' + formatKommaMinuut(m) + '\'</button>';
      }).join("") +
      '<button type="button" onclick="voegNieuwTijdstipToe()" style="padding:6px; min-height:36px; border-radius:8px; font-size:1.1rem; font-weight:900; background:var(--bg); color:var(--primary); border:2px dashed var(--primary);">+</button>';
  }
  if (!isLive && drawerEl) {
    var tijdLbl = actiefTijdstip === "START" ? "Basisopstelling" : ("Wissels op " + formatKommaMinuut(actiefTijdstip) + "'");
    var chips = stand.bank.length === 0 ? '<span style="font-size:0.78rem; color:var(--muted);">Geen bankspelers.</span>' :
      stand.bank.map(function (b) {
        var safe = b.name.replace(/'/g, "\\'").replace(/"/g, "&quot;"), isSel = geselecteerdeBankSpeler === b.name;
        return '<div draggable="true" ondragstart="event.dataTransfer.setData(\'text/plain\', \'' + safe + '\')" onclick="kiesBankChip(\'' + safe + '\')" ' +
          'style="display:inline-flex; align-items:center; gap:5px; padding:5px 10px; border-radius:20px; font-size:0.8rem; font-weight:800; cursor:grab; ' +
          (isSel ? 'background:#38bdf8; color:#000; border:2px solid #0284c7;' : 'background:var(--primary-soft); color:var(--primary-ink); border:1px solid var(--primary);') + '">' +
          (b.num ? '<span>#' + b.num + '</span>' : '') + '<span>' + b.name + '</span></div>';
      }).join("");
    drawerEl.innerHTML = '<button type="button" onclick="toggleVeldBankBalk()" style="width:100%; display:flex; justify-content:space-between; align-items:center; padding:7px 12px; min-height:36px; background:var(--primary-soft); color:var(--primary-ink); font-size:0.84rem; font-weight:900;">' +
      '<span>🪑 Wisselbank (' + stand.bank.length + ') · ' + tijdLbl + '</span><span>' + (bankBalkOpen ? '▲' : '▼') + '</span></button>' +
      '<div style="display:' + (bankBalkOpen ? 'flex' : 'none') + '; flex-wrap:wrap; gap:6px; padding:8px 10px; background:var(--card); border-top:1px solid var(--border);">' + chips + '</div>';
  }

  var slots = getActiveSlots(), wm = document.getElementById("pitchWatermark");
  if (wm) wm.innerHTML = (state.settings.ourTeam || "Submanager") + "<br>" + (state.settings.delegate || state.settings.coach || "Vertrouwelijk") + " · " + new Date().toLocaleDateString("nl-BE");

  slots.forEach(function (slot, idx) {
    var player = stand.slotBezetting[idx];
    var wrap = document.createElement("div"); wrap.className = "pitch-slot"; wrap.style.left = slot.x + "%"; wrap.style.top = slot.y + "%";
    var circle = document.createElement("div");
    circle.className = "slot-circle" + (slot.pos === "K" ? " gk" : "") + (!player ? " empty" : "") + ((veldRuilEersteSlot === idx || tapSelectedSlot === idx) ? " selected-swap" : "");
    var label = document.createElement("div"); label.className = "slot-name";

    if (player) {
      if (player.photo) {
        circle.style.backgroundImage = "url(" + player.photo + ")"; circle.style.backgroundSize = "cover"; circle.style.backgroundPosition = "center";
        label.innerHTML = (player.num ? '<span style="background:var(--primary);color:#fff;padding:0 4px;border-radius:3px;margin-right:3px;">' + player.num + '</span>' : '') + player.name + ' <span style="opacity:0.75;font-size:0.65rem;">(' + slot.pos + ')</span>';
      } else {
        circle.innerHTML = (player.num ? "<span>" + player.num + "</span>" : "") + "<span style='font-size:0.62rem;opacity:0.85;'>" + slot.pos + "</span>";
        label.textContent = player.name;
      }
      if (!customPositionMode) {
        circle.draggable = true;
        circle.ondragstart = function (e) { dragSourceSlot = idx; if (e.dataTransfer) e.dataTransfer.setData("application/x-pitch-slot", String(idx)); };
      }
    } else {
      circle.innerHTML = "<span style='font-size:0.62rem;'>" + slot.pos + "</span>";
      label.textContent = "Vrij (" + slot.pos + ")";
    }

    circle.ondragover = function (e) { e.preventDefault(); circle.classList.add("drag-over"); };
    circle.ondragleave = function () { circle.classList.remove("drag-over"); };
    circle.ondrop = function (e) {
      e.preventDefault(); circle.classList.remove("drag-over");
      var bankNaam = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";
      if (bankNaam) { verwerkBankNaarVeld(bankNaam, idx); return; }
      var bronStr = e.dataTransfer ? e.dataTransfer.getData("application/x-pitch-slot") : "";
      var bron = bronStr !== "" ? Number(bronStr) : dragSourceSlot;
      if (bron !== null && !isNaN(bron)) { dragSourceSlot = null; veldRuilEersteSlot = null; ruilTweeVeldspelers(bron, idx); }
    };
    circle.onclick = function (e) {
      e.stopPropagation();
      if (customPositionMode) return;
      if (isLive) {
        if (tapSelectedSlot !== null) {
          var from = tapSelectedSlot; tapSelectedSlot = null;
          if (from !== idx) swapPitchSlots(from, idx); else renderPitch();
        } else if (player && typeof openSnelVeldWisselMenu === "function") {
          openSnelVeldWisselMenu(idx);
        }
        return;
      }
      if (geselecteerdeBankSpeler) { verwerkBankNaarVeld(geselecteerdeBankSpeler, idx); return; }
      if (veldRuilEersteSlot === null) {
        if (player) { veldRuilEersteSlot = idx; renderPitch(); }
      } else if (veldRuilEersteSlot === idx) {
        veldRuilEersteSlot = null; renderPitch();
      } else {
        var van = veldRuilEersteSlot; veldRuilEersteSlot = null;
        ruilTweeVeldspelers(van, idx);
      }
    };

    if (customPositionMode) {
      circle.style.borderColor = "#facc15"; circle.style.cursor = "move";
      circle.onpointerdown = function (e) {
        e.preventDefault(); circle.setPointerCapture(e.pointerId);
        function mv(ev) {
          var r = pitch.getBoundingClientRect();
          slot.x = Math.max(8, Math.min(92, Math.round(((ev.clientX - r.left) / r.width) * 100)));
          slot.y = Math.max(8, Math.min(94, Math.round(((ev.clientY - r.top) / r.height) * 100)));
          wrap.style.left = slot.x + "%"; wrap.style.top = slot.y + "%";
        }
        function up(ev) { circle.releasePointerCapture(ev.pointerId); circle.removeEventListener("pointermove", mv); circle.removeEventListener("pointerup", up); save(); }
        circle.addEventListener("pointermove", mv); circle.addEventListener("pointerup", up);
      };
    }
    wrap.appendChild(circle); wrap.appendChild(label); pitch.appendChild(wrap);
  });
}

function onPlanIntervalInput(val) {
  var stap = parseKommaMinuut(val);
  if (!isNaN(stap) && stap > 0) { document.getElementById("planSubMinute").value = stap; renderPlannedSubsUI(); renderPitch(); }
}

function stepPlanMinute() {
  var minEl = document.getElementById("planSubMinute"), stepEl = document.getElementById("planSubInterval");
  var cur = parseKommaMinuut(minEl.value) || 0, stap = parseKommaMinuut(stepEl.value) || 7.5;
  var maxMins = (state.settings.periods || 4) * (state.settings.minsPerPeriod || 15);
  minEl.value = Math.min(maxMins, Math.round((cur + stap) * 100) / 100);
  renderPlannedSubsUI();
}
function addPlannedSub() {
  var min = parseKommaMinuut(document.getElementById("planSubMinute").value);
  var outN = document.getElementById("planSubOut").value, inN = document.getElementById("planSubIn").value;
  if (isNaN(min) || min <= 0 || !outN || !inN) { alert("Kies een minuut, veldspeler en invaller."); return; }
  if (outN === inN) { alert("Een speler kan niet voor zichzelf gewisseld worden."); return; }
  state.plannedSubs.push({ id: "ps_" + Date.now() + Math.random(), seq: Date.now(), minute: min, out: outN, in: inN, done: false });
  state.plannedSubs.sort(function (a, b) { return a.minute - b.minute; });
  save(); render();
}

function removePlannedSub(idx) { state.plannedSubs.splice(idx, 1); save(); render(); }

function wijzigGeplandeWissel(idx, veld, waarde) {
  var item = state.plannedSubs && state.plannedSubs[idx];
  if (!item) return;
  if (veld === "minute") { var m = parseKommaMinuut(waarde); if (!isNaN(m) && m > 0) item.minute = m; }
  else if (veld === "out" && waarde && waarde !== item.in) item.out = waarde;
  else if (veld === "in" && waarde && waarde !== item.out) item.in = waarde;
  state.plannedSubs.sort(function (a, b) { return Number(a.minute) - Number(b.minute); });
  save(); render();
}

function simulateMatchPlan(totMinuut) {
  var totalMins = (state.settings.periods || 4) * (state.settings.minsPerPeriod || 15);
  var endMin = (typeof totMinuut === "number") ? totMinuut : totalMins;
  var plan = (state.plannedSubs || []).slice().sort(function (a, b) { return Number(a.minute) - Number(b.minute); });
  var slots = getActiveSlots(), status = {};
  (state.matchPlayers || []).forEach(function (p) {
    var posNaam = (p.onField && p.slotIdx >= 0 && slots[p.slotIdx]) ? slots[p.slotIdx].pos : "";
    status[p.name] = { startsOnField: !!p.onField, onField: !!p.onField, isKeeper: posNaam === "K", mins: 0, subOut: 0, subIn: 0 };
  });
  var curMin = 0, i = 0;
  while (i < plan.length) {
    var wMin = Number(plan[i].minute);
    if (wMin > endMin) break;
    var verstr = Math.max(0, wMin - curMin);
    if (verstr > 0) { Object.keys(status).forEach(function (n) { if (status[n].onField) status[n].mins = Math.round((status[n].mins + verstr) * 100) / 100; }); curMin = wMin; }
    while (i < plan.length && Number(plan[i].minute) === wMin) {
      var s = plan[i];
      if (status[s.out]) { status[s.out].onField = false; status[s.out].subOut++; }
      if (status[s.in]) { status[s.in].onField = true; status[s.in].subIn++; }
      i++;
    }
  }
  var rest = Math.max(0, endMin - curMin);
  if (rest > 0) Object.keys(status).forEach(function (n) { if (status[n].onField) status[n].mins = Math.round((status[n].mins + rest) * 100) / 100; });
  return status;
}

function genereerEerlijkWisselplan() {
  var spelers = state.matchPlayers || [];
  if (spelers.length === 0) { alert("Roep eerst je spelers op."); return; }
  var slots = getActiveSlots(), keeper = spelers.find(function (p) { return p.onField && p.slotIdx >= 0 && slots[p.slotIdx] && slots[p.slotIdx].pos === "K"; });
  var veldSp = spelers.filter(function (p) { return !keeper || p.name !== keeper.name; });
  var bankSp = veldSp.filter(function (p) { return !p.onField; });
  if (bankSp.length === 0) { alert("Geen wisselspelers op de bank."); return; }
  var totalMins = (Number(state.settings.periods) || 4) * (Number(state.settings.minsPerPeriod) || 15);
  var stap = parseKommaMinuut((document.getElementById("planSubInterval") || {}).value) || 7.5;
  var momenten = [];
  for (var m = stap; m < totalMins; m = Math.round((m + stap) * 100) / 100) momenten.push(m);
  if (momenten.length === 0 || (state.plannedSubs.length > 0 && !confirm("Huidig wisselplan vervangen door een eerlijk schema?"))) return;

  var opVeld = veldSp.filter(function (p) { return p.onField; }).map(function (p) { return p.name; }), opBank = bankSp.map(function (p) { return p.name; });
  var mins = {}, nieuwPlan = [], vorige = 0;
  veldSp.forEach(function (p) { mins[p.name] = 0; });
  momenten.forEach(function (min) {
    opVeld.forEach(function (n) { mins[n] = Math.round((mins[n] + (min - vorige)) * 100) / 100; });
    vorige = min;
    var uitK = opVeld.slice().sort(function (a, b) { return mins[b] - mins[a]; }), inK = opBank.slice().sort(function (a, b) { return mins[a] - mins[b]; });
    for (var w = 0; w < opBank.length; w++) {
      if (!uitK[w] || !inK[w]) break;
      nieuwPlan.push({ id: "ps_" + Date.now() + "_" + min + "_" + w, seq: Date.now() + w, minute: min, out: uitK[w], in: inK[w], done: false });
      opVeld = opVeld.filter(function (n) { return n !== uitK[w]; }); opVeld.push(inK[w]);
      opBank = opBank.filter(function (n) { return n !== inK[w]; }); opBank.push(uitK[w]);
    }
  });
  state.plannedSubs = nieuwPlan; save(); render();
}

function deelOpstellingMetAfgevaardigde() {
  if (!state.matchPlayers || state.matchPlayers.length === 0) { alert("Selecteer eerst je spelers."); return; }
  var slots = getActiveSlots();
  var meta = [state.settings.ourTeam || "Wij", state.settings.oppTeam || "Tegenstander", state.settings.homeAway || "Thuis", state.settings.format || "8v8", state.settings.formation || "1-3-3-1", state.settings.fieldCount || 8, state.settings.periods || 4, state.settings.minsPerPeriod || 15, Date.now()].map(encodeURIComponent).join("~");
  var slotStr = slots.map(function (s) { return [encodeURIComponent(s.pos), s.x, s.y].join("."); }).join("_");
  var plStr = state.matchPlayers.map(function (p) { return [encodeURIComponent(p.num || ""), encodeURIComponent(p.name), p.onField ? 1 : 0, p.slotIdx].join("."); }).join("_");
  var subStr = (state.plannedSubs || []).map(function (s) { return [s.minute, encodeURIComponent(s.out), encodeURIComponent(s.in)].join("."); }).join("_");
  var baseUrl = window.location.href.split("#")[0].split("?")[0], navTekst = "";
  if (state.settings.homeAway === "Uit") {
    var gev = (state.schedule || []).find(function (m) { return m.opponent.toLowerCase() === (state.settings.oppTeam || "").toLowerCase(); });
    var best = bepaalBestemmingVoorMatch(gev, state.settings.oppTeam), urls = maakNavigatieUrls(best);
    navTekst = "📍 *Locatie:* " + best + "\n🗺️ Google Maps: " + urls.maps + "\n🚗 Waze: " + urls.wazeWeb + "\n\n";
  }
  openWhatsappTekst("⚽ *Wedstrijdselectie " + (state.settings.ourTeam || "") + " vs " + (state.settings.oppTeam || "Tegenstander") + "*\n" + navTekst + "🔒 Beveiligde opstelling (24u geldig):\n" + baseUrl + "#opst=" + [meta, slotStr, plStr, subStr].join("|"));
}

