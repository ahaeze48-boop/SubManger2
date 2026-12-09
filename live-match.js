function toggleClock() {
  if (state.clock.running) {
    state.clock.running = false;
    clearInterval(timerInterval);
    document.getElementById("startStopBtn").textContent = "▶ Start";
    save(); render();
  } else {
    state.clock.running = true;
    state.clock.lastTick = Date.now();
    document.getElementById("startStopBtn").textContent = "⏸ Pauze";
    timerInterval = setInterval(tick, 250);
  }
}

function tick() {
  if (!state.clock.running) return;
  var now = Date.now(), diff = Math.floor((now - state.clock.lastTick) / 1000);
  if (diff < 1) return;
  state.clock.lastTick += diff * 1000;
  var max = state.settings.minsPerPeriod * 60;
  for (var s = 0; s < diff; s++) {
    if (state.clock.elapsedInPeriod < max) {
      state.clock.elapsedInPeriod++;
      state.matchPlayers.forEach(function (p) { if (p.onField) p.playSeconds++; });
    }
  }
  updateStadiumLedClock();
  checkPlannedSubsAlarm();
  renderStatsTableOnly();
  if (state.clock.elapsedInPeriod % 5 === 0) save();
}

function updateStadiumLedClock() {
  var period = Number(state.clock.period) || 1, minsPerP = Number(state.settings.minsPerPeriod) || 15;
  var elapsed = Number(state.clock.elapsedInPeriod) || 0, maxSecs = minsPerP * 60;
  var totalSecs = ((period - 1) * maxSecs) + elapsed;
  var clockEl = document.getElementById("clockDisplay");
  if (clockEl) clockEl.textContent = String(Math.floor(totalSecs / 60)).padStart(2, "0") + ":" + String(totalSecs % 60).padStart(2, "0");

  var barEl = document.getElementById("clockProgressBar");
  if (barEl) {
    barEl.style.width = Math.min(100, Math.max(0, (elapsed / maxSecs) * 100)) + "%";
    barEl.style.background = (maxSecs - elapsed <= 60 && elapsed < maxSecs) ? "linear-gradient(90deg, #f59e0b, #facc15)" : "linear-gradient(90deg, #22c55e, #4ade80)";
  }
}

function nextPeriod() {
  if (state.clock.running) toggleClock();
  if (state.clock.period < state.settings.periods) { state.clock.period++; state.clock.elapsedInPeriod = 0; }
  save(); render();
}

function resetPeriodClock() { if (state.clock.running) toggleClock(); state.clock.elapsedInPeriod = 0; save(); render(); }

function newMatch() {
  if (typeof confirmLineup === "function") confirmLineup();
  if (state.clock.running) toggleClock();
  state.matchPlayers = []; state.plannedSubs = []; state.plannedPosSwaps = []; state.score = { our: 0, opp: 0 };
  state.clock = { running: false, period: 1, elapsedInPeriod: 0, lastTick: null };
  state.queuedSubs = []; state.goalLog = []; state.cardLog = []; state.matchNotes = "";
  lastAlertedPlanKey = "";
  save(); render();
}
function voerGeplandeWisselRondeUit(targetMinute) {
  var plan = (state.plannedSubs || []).filter(function (s) { return !s.done && Number(s.minute) === Number(targetMinute); });
  if (plan.length === 0) return;
  var maxOrder = Date.now();
  plan.forEach(function (sub) {
    var pOut = state.matchPlayers.find(function (p) { return p.name === sub.out; });
    var pIn = state.matchPlayers.find(function (p) { return p.name === sub.in; });
    if (pOut && pIn && pOut.onField && !pIn.onField) {
      pIn.onField = true; pIn.slotIdx = pOut.slotIdx;
      pOut.onField = false; pOut.slotIdx = -1; pOut.benchCount++; pOut.benchOrder = ++maxOrder;
    }
    sub.done = true;
  });
  save(); render();
}

function checkPlannedSubsAlarm() {
  if (!state.clock || !state.clock.running) return;
  var period = Number(state.clock.period) || 1, minsPerP = Number(state.settings.minsPerPeriod) || 15;
  var huidigeSec = ((period - 1) * minsPerP * 60) + (Number(state.clock.elapsedInPeriod) || 0);
  var due = (state.plannedSubs || []).filter(function (s) {
    return !s.done && !s.alerted && huidigeSec >= Math.max(0, Math.round(Number(s.minute) * 60) - 30);
  });
  if (due.length > 0) {
    var key = due.map(function (d) { return d.id; }).join(",");
    if (key === lastAlertedPlanKey) return;
    lastAlertedPlanKey = key;
    due.forEach(function (d) { d.alerted = true; });
    if (navigator.vibrate) navigator.vibrate([250, 100, 250]);
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)(), osc = ctx.createOscillator();
      osc.frequency.value = 880; osc.connect(ctx.destination); osc.start();
      setTimeout(function () { osc.stop(); }, 250);
    } catch (e) {}
    alert("⏱️ WISSEL KLAARZETTEN (over 30 sec · op " + formatKommaMinuut(due[0].minute) + "'):\n\n" + due.map(function (d) { return d.out + " ➔ " + d.in; }).join("\n"));
  }
}

function voerSnelleVeldWisselUit(slotIdx, inNaam) {
  var modal = document.getElementById("quickPitchSubModal");
  if (modal) modal.remove();
  var pOut = state.matchPlayers.find(function (p) { return p.onField && p.slotIdx === slotIdx; });
  var pIn = state.matchPlayers.find(function (p) { return !p.onField && p.name === inNaam; });
  if (!pOut || !pIn) return;
  pIn.onField = true; pIn.slotIdx = slotIdx;
  pOut.onField = false; pOut.slotIdx = -1; pOut.benchCount = (pOut.benchCount || 0) + 1; pOut.benchOrder = Date.now();
  tapSelectedSlot = null; save(); render();
}

function startVeldPositieRuil(slotIdx) {
  var modal = document.getElementById("quickPitchSubModal");
  if (modal) modal.remove();
  tapSelectedSlot = slotIdx; renderPitch();
}

function openSnelVeldWisselMenu(slotIdx) {
  var slots = getActiveSlots(), slot = slots[slotIdx];
  var pOut = state.matchPlayers.find(function (p) { return p.onField && p.slotIdx === slotIdx; });
  if (!pOut || !slot) return;
  var bank = state.matchPlayers.filter(function (p) { return !p.onField; }).sort(function (a, b) { return (a.playSeconds || 0) - (b.playSeconds || 0); });
  var bestaand = document.getElementById("quickPitchSubModal");
  if (bestaand) bestaand.remove();

  var modal = document.createElement("div");
  modal.id = "quickPitchSubModal";
  modal.style.cssText = "position:fixed; inset:0; background:rgba(0,0,0,0.75); z-index:99996; display:flex; align-items:center; justify-content:center; padding:14px;";
  modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
  var bankHtml = bank.length === 0 ? '<div style="padding:12px; background:var(--bg); border-radius:10px; font-size:0.86rem; color:var(--muted); text-align:center;">Geen wisselspelers op de bank.</div>' :
    bank.map(function (b) {
      return '<button type="button" onclick="voerSnelleVeldWisselUit(' + slotIdx + ', \'' + b.name.replace(/'/g, "\\'") + '\')" style="width:100%; display:flex; justify-content:space-between; align-items:center; padding:11px 12px; margin-bottom:6px; background:#f0fdf4; color:#14532d; border:2px solid #22c55e; border-radius:10px; font-weight:800;"><span>⬆️ ' + (b.num ? '#' + b.num + ' ' : '') + b.name + '</span><span style="font-size:0.78rem; background:#dcfce7; padding:2px 8px; border-radius:12px;">' + Math.floor((b.playSeconds || 0) / 60) + ' min</span></button>';
    }).join("");
  modal.innerHTML = '<div style="background:var(--card); color:var(--text); width:100%; max-width:390px; border-radius:16px; padding:16px; border-top:6px solid var(--primary);">' +
    '<div style="display:flex; justify-content:space-between; margin-bottom:6px;"><b>⚡ Snelle veldwissel (' + slot.pos + ')</b><button type="button" class="btn-outline btn-sm" style="min-height:32px; padding:2px 8px;" onclick="document.getElementById(\'quickPitchSubModal\').remove()">✕</button></div>' +
    '<div style="background:#fee2e2; color:#991b1b; padding:8px 10px; border-radius:8px; font-weight:800; font-size:0.88rem; margin-bottom:10px;">⬇️ Eruit: ' + pOut.name + ' (' + Math.floor((pOut.playSeconds || 0) / 60) + ' min)</div>' +
    '<div style="max-height:42vh; overflow-y:auto;">' + bankHtml + '</div>' +
    '<button type="button" class="btn-outline btn-sm mt-2" style="width:100%;" onclick="startVeldPositieRuil(' + slotIdx + ')">🔄 Alleen positie wisselen met andere veldspeler</button></div>';
  document.body.appendChild(modal);
}
function queueSub() {
  var outN = document.getElementById("subOutSelect").value, inN = document.getElementById("subInSelect").value;
  if (!outN || !inN || state.queuedSubs.some(function (s) { return s.out === outN || s.in === inN; })) return;
  state.queuedSubs.push({ out: outN, in: inN }); render();
}

function executeSubs() {
  var maxOrder = Date.now();
  state.queuedSubs.forEach(function (sub) {
    var pOut = state.matchPlayers.find(function (p) { return p.name === sub.out; });
    var pIn = state.matchPlayers.find(function (p) { return p.name === sub.in; });
    if (pOut && pIn) { pIn.onField = true; pIn.slotIdx = pOut.slotIdx; pOut.onField = false; pOut.slotIdx = -1; pOut.benchCount++; pOut.benchOrder = ++maxOrder; }
  });
  state.queuedSubs = []; save(); render();
}

function changeScore(team, d) {
  if (team === "our") { state.score.our = Math.max(0, state.score.our + d); if (d > 0) state.matchPlayers.forEach(function (p) { if (p.onField) p.plusMinus++; }); }
  else { state.score.opp = Math.max(0, state.score.opp + d); if (d > 0) state.matchPlayers.forEach(function (p) { if (p.onField) p.plusMinus--; }); }
  save(); render();
}

function recordGoal() {
  var sc = document.getElementById("goalScorerSelect").value, as = document.getElementById("goalAssistSelect").value;
  if (!sc) { alert("Kies eerst een doelpuntenmaker."); return; }
  state.matchPlayers.forEach(function (p) { if (p.name === sc) p.goals++; if (as && as !== sc && p.name === as) p.assists++; });
  var totalSecs = ((Number(state.clock.period) - 1) * Number(state.settings.minsPerPeriod) * 60) + Number(state.clock.elapsedInPeriod);
  var exactTime = String(Math.floor(totalSecs / 60)).padStart(2, "0") + ":" + String(totalSecs % 60).padStart(2, "0");
  state.goalLog.push({ score: (state.score.our + 1) + "-" + state.score.opp, minute: (Math.floor(totalSecs / 60) + 1) + " (" + exactTime + ")", period: state.clock.period, scorer: sc, assist: (as && as !== sc) ? as : "" });
  document.getElementById("goalScorerSelect").value = ""; document.getElementById("goalAssistSelect").value = "";
  changeScore("our", 1);
}

function recordCard(type) {
  var pl = document.getElementById("cardPlayerSelect").value;
  if (!pl) { alert("Kies eerst een speler voor de " + type.toLowerCase() + "e kaart."); return; }
  var totalSecs = ((Number(state.clock.period) - 1) * Number(state.settings.minsPerPeriod) * 60) + Number(state.clock.elapsedInPeriod);
  var exactTime = String(Math.floor(totalSecs / 60)).padStart(2, "0") + ":" + String(totalSecs % 60).padStart(2, "0");
  state.cardLog.push({ type: type, player: pl, minute: (Math.floor(totalSecs / 60) + 1) + " (" + exactTime + ")", period: state.clock.period });
  document.getElementById("cardPlayerSelect").value = "";
  save(); render();
}

function removeCardLog(idx) { state.cardLog.splice(idx, 1); save(); render(); }

function saveMatchNotes() {
  var el = document.getElementById("matchNotes");
  if (el) { state.matchNotes = el.value; save(); }
}

function exportCSV() {
  var slots = getActiveSlots(), csv = "Nr;Speler;Positie;Speeltijd;Bank;Goals;Assists;PlusMin\n";
  state.matchPlayers.forEach(function (p) {
    var posLabel = (p.onField && p.slotIdx >= 0 && slots[p.slotIdx]) ? slots[p.slotIdx].pos : "Bank";
    var t = Math.floor(p.playSeconds / 60) + ":" + String(p.playSeconds % 60).padStart(2, "0");
    csv += [p.num, p.name, posLabel, t, p.benchCount, p.goals, p.assists, p.plusMinus].join(";") + "\n";
  });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  a.download = "submanager_" + (state.settings.ourTeam || "ploeg") + ".csv"; a.click();
}
