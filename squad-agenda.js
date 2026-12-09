function resizeImageFile(file, maxSize, callback) {
  var reader = new FileReader();
  reader.onload = function (e) {
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement("canvas"), w = img.width, h = img.height;
      if (w > h) { if (w > maxSize) { h *= maxSize / w; w = maxSize; } }
      else { if (h > maxSize) { w *= maxSize / h; h = maxSize; } }
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      callback(canvas.toDataURL("image/jpeg", 0.75));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function uploadClubLogo(event) {
  var file = event.target.files[0]; if (!file) return;
  resizeImageFile(file, 160, function (dataUrl) {
    state.settings.clubLogo = dataUrl;
    Object.keys(state.teamProfiles || {}).forEach(function (k) {
      if (state.teamProfiles[k].settings) state.teamProfiles[k].settings.clubLogo = dataUrl;
    });
    save(); applyClubLogo();
  });
}

function applyClubLogo() {
  var logo = state.settings && state.settings.clubLogo;
  if (!logo) return;
  var hdrImg = document.getElementById("headerClubLogo"), hdrBall = document.getElementById("headerBallIcon");
  if (hdrImg) { hdrImg.src = logo; hdrImg.style.display = "inline-block"; }
  if (hdrBall) hdrBall.style.display = "none";
  var pinImg = document.getElementById("pinClubLogo"), pinBall = document.getElementById("pinBallIcon");
  if (pinImg) { pinImg.src = logo; pinImg.style.display = "block"; }
  if (pinBall) pinBall.style.display = "none";
}

function triggerPlayerPhoto(playerName) {
  currentPhotoPlayer = playerName;
  document.getElementById("playerPhotoInput").click();
}

function handlePlayerPhotoUpload(event) {
  var file = event.target.files[0];
  if (!file || !currentPhotoPlayer) return;
  resizeImageFile(file, 96, function (dataUrl) {
    state.squad.forEach(function (s) { if (s.name === currentPhotoPlayer) s.photo = dataUrl; });
    state.matchPlayers.forEach(function (mp) { if (mp.name === currentPhotoPlayer) mp.photo = dataUrl; });
    save(); render();
  });
  event.target.value = "";
}
function addSquadPlayer() {
  var numIn = document.getElementById("newPlayerNum"), nameIn = document.getElementById("newPlayerName");
  var num = numIn.value.trim(), name = nameIn.value.trim();
  if (!name) return;
  upsertSquadPlayer(num, name);
  numIn.value = ""; nameIn.value = "";
  sortSquad(); save(); render();
}

function upsertSquadPlayer(num, name) {
  for (var i = 0; i < state.squad.length; i++) {
    if (state.squad[i].name.toLowerCase() === name.toLowerCase()) { if (num) state.squad[i].num = num; return; }
  }
  state.squad.push({ num: num || "", name: name, photo: "" });
}

function sortSquad() {
  state.squad.sort(function (a, b) {
    var na = parseInt(a.num, 10), nb = parseInt(b.num, 10);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    if (!isNaN(na)) return -1; if (!isNaN(nb)) return 1;
    return a.name.localeCompare(b.name);
  });
}

function importFromPaste() {
  var area = document.getElementById("excelPasteArea");
  if (!area.value.trim()) return;
  area.value.split(/\r?\n/).forEach(function (line) {
    line = line.trim(); if (!line) return;
    var parts = line.split(/[\t;,]+/);
    if (parts.length >= 2) {
      var c1 = parts[0].trim(), c2 = parts[1].trim();
      if (/^\d+$/.test(c1)) upsertSquadPlayer(c1, c2);
      else if (/^\d+$/.test(c2)) upsertSquadPlayer(c2, c1);
      else upsertSquadPlayer("", c1);
    } else {
      var m = line.match(/^(\d+)\s+(.+)$/);
      if (m) upsertSquadPlayer(m[1], m[2].trim()); else upsertSquadPlayer("", line);
    }
  });
  area.value = ""; document.getElementById("excelPasteBox").style.display = "none";
  sortSquad(); save(); render();
}

function removeSquadPlayer(idx) { state.squad.splice(idx, 1); save(); render(); }

function clearAllSquadPlayers() {
  if (state.squad.length === 0 || !confirm("Wil je echt ALLE " + state.squad.length + " spelers wissen?")) return;
  state.squad = []; save(); render();
}

function wisAlleRugnummersInPloeglijst() {
  if (!state.squad || state.squad.length === 0) return;
  if (!confirm("Alle rugnummers (#1, #2, ...) weghalen uit de spelerslijst?")) return;
  state.squad.forEach(function (s) { s.num = ""; });
  state.squad.sort(function (a, b) { return a.name.localeCompare(b.name); });
  save(); render();
}

function addTrainer() {
  var inp = document.getElementById("newTrainerName"), name = inp.value.trim();
  if (!name) return;
  if (state.trainers.indexOf(name) === -1) state.trainers.push(name);
  state.trainers.sort(); inp.value = ""; save(); render();
}
function removeTrainer(idx) { state.trainers.splice(idx, 1); save(); render(); }

function addOpponent() {
  var inp = document.getElementById("newOppName"), name = inp.value.trim();
  if (!name) return;
  if (state.opponents.indexOf(name) === -1) state.opponents.push(name);
  state.opponents.sort(); inp.value = ""; save(); render();
}
function removeOpponent(idx) { state.opponents.splice(idx, 1); save(); render(); }
var RBFA_NEGEER = /^(basisspelers|basis|wisselspelers|wissels|reserven|bank|opstelling|selectie|wedstrijdblad|staf|staff|trainer|trainers|coach|afgevaardigde|kapitein|aanvoerder|doelman|keeper|thuis|uit|rbfa|voetbal vlaanderen|acff|naam|voornaam|achternaam|rugnummer|nr|speler|spelerslijst|ploeglijst|geboortedatum|lidnummer|gekwalificeerd|aanwezig|status|positie|substitutes|remplaçants)$/i;

function maakRbfaRegelSchoon(rawRegel) {
  return (rawRegel || "")
    .replace(/\b\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}\b/g, " ")
    .replace(/\b(?:19|20)\d{2}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}\b/g, " ")
    .replace(/\(\s*(?:19|20)\d{2}\s*\)/g, " ")
    .replace(/[\(\[]\s*(?:K|C|GK|CAP|DOELMAN|KAPITEIN)\s*[\)\]]/gi, " ")
    .replace(/\b\d{5,}\b/g, " ")
    .replace(/[;\t,]+/g, " ")
    .replace(/[^A-Za-zÀ-ÿ0-9\s\-'.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatteerNaam(raw) {
  var n = (raw || "").replace(/[^A-Za-zÀ-ÿ\s\-'.]/g, " ").replace(/\s+/g, " ").trim()
    .replace(/\s+(?:Asl|Sl|Ee|Gk|Cap|[A-Za-z]{1})$/i, "").trim();
  n = n.split(" ").map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }).join(" ");
  if (/^[A-ZÀ-Ÿ][a-zà-ÿ]{4,}$/.test(n) && n.indexOf(" ") === -1) n = n.charAt(0) + " " + n.charAt(1).toUpperCase() + n.slice(2);
  return n;
}

async function leesTekstUitPdf(file) {
  if (!window.pdfjsLib) throw new Error("De PDF-lezer laadt nog. Probeer over 3 seconden opnieuw.");
  var pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise, volledigeTekst = "";
  for (var p = 1; p <= pdf.numPages; p++) {
    var page = await pdf.getPage(p), content = await page.getTextContent(), map = {};
    content.items.forEach(function (it) {
      var y = Math.round(it.transform[5] / 5) * 5;
      if (!map[y]) map[y] = [];
      map[y].push({ x: it.transform[4], str: it.str });
    });
    Object.keys(map).map(Number).sort(function (a, b) { return b - a; }).forEach(function (y) {
      volledigeTekst += map[y].sort(function (a, b) { return a.x - b.x; }).map(function (w) { return w.str; }).join(" ") + "\n";
    });
  }
  return volledigeTekst;
}

async function scanPloegEnStafUitFotos(event) {
  var files = Array.from(event.target.files || []); event.target.value = "";
  if (files.length === 0) return;
  var btn = document.getElementById("scanSquadPhotoBtn"), oldTxt = btn ? btn.innerHTML : "";
  if (btn) { btn.disabled = true; btn.innerHTML = "⏳ " + files.length + " bestand(en) slim uitlezen..."; }

  try {
    var items = [];
    for (var f = 0; f < files.length; f++) {
      var file = files[f], nl = file.name.toLowerCase(), txt = "";
      if (nl.endsWith(".pdf") || file.type === "application/pdf") txt = await leesTekstUitPdf(file);
      else if (nl.endsWith(".csv") || nl.endsWith(".txt") || file.type.indexOf("text/") === 0) txt = await file.text();
      else {
        if (typeof Tesseract === "undefined") throw new Error("Beeldscanner laadt nog. Probeer over enkele seconden opnieuw.");
        txt = (await Tesseract.recognize(file, "nld")).data.text || "";
      }

      txt.split(/\r?\n/).forEach(function (regel) {
        var clean = maakRbfaRegelSchoon(regel);
        if (clean.length < 3 || RBFA_NEGEER.test(clean)) return;
        var isStafRegel = /\b(t1|t2|t3|trainer|coach|afgevaardigde|staf|kine|verzorger)\b/i.test(regel);
        var m = !isStafRegel ? clean.match(/^(\d{1,2})\s+(.+)$/) : null;
        if (m) {
          var rugNr = String(parseInt(m[1], 10)), naam = formatteerNaam(m[2]);
          if (naam.length >= 3 && !RBFA_NEGEER.test(naam) && !items.some(function (it) { return (it.type === "player" && it.num === rugNr) || it.name.toLowerCase() === naam.toLowerCase(); })) {
            items.push({ type: "player", num: rugNr, name: naam });
          }
        } else {
          var sNaam = formatteerNaam(clean.replace(/^(?:t[1-3]|[0-9]{1,2})\s+/i, "").trim());
          if (/^[A-Za-zÀ-ÿ]{2,20}\s+[A-Za-zÀ-ÿ\s\-'.]{2,}$/.test(sNaam) && !RBFA_NEGEER.test(sNaam) && !items.some(function (it) { return it.name.toLowerCase() === sNaam.toLowerCase(); })) {
            items.push({ type: isStafRegel ? "staff" : "player", num: "", name: sNaam });
          }
        }
      });
    }
    if (items.length === 0) { alert("❌ Geen namen herkend."); return; }
    toonScanControleVenster(items);
  } catch (err) { alert("Fout: " + err.message); }
  finally { if (btn) { btn.disabled = false; btn.innerHTML = oldTxt; } }
}
function toonScanControleVenster(items) {
  var modal = document.createElement("div");
  modal.id = "scanReviewModal";
  modal.style.cssText = "position:fixed; inset:0; background:rgba(0,0,0,0.78); z-index:99995; display:flex; align-items:center; justify-content:center; padding:12px;";
  function draw() {
    modal.innerHTML =
      '<div style="background:var(--card); color:var(--text); width:100%; max-width:500px; max-height:85vh; display:flex; flex-direction:column; border-radius:16px; padding:16px; border-top:6px solid var(--primary);">' +
        '<div style="font-size:1.15rem; font-weight:900; margin-bottom:4px;">📸 Controleer gelezen lijst (' + items.length + ')</div>' +
        '<div style="font-size:0.8rem; color:var(--muted); margin-bottom:10px;">Tik op ⚽ Speler of 👔 Staf om te wisselen.</div>' +
        '<div style="overflow-y:auto; flex:1; border-top:1px solid var(--border);">' +
          items.map(function (it, idx) {
            var isSp = it.type === "player";
            return '<div style="display:flex; align-items:center; gap:6px; padding:6px 0; border-bottom:1px solid var(--border);">' +
              '<button type="button" onclick="window._togScan(' + idx + ')" style="min-height:34px; padding:4px 8px; font-size:0.8rem; border-radius:8px; background:' + (isSp ? '#fee2e2' : '#e0f2fe') + '; color:' + (isSp ? '#991b1b' : '#0369a1') + '; border:1px solid currentColor;">' + (isSp ? '⚽ Speler' : '👔 Staf') + '</button>' +
              (isSp ? '<input type="number" value="' + it.num + '" onchange="window._scanArr[' + idx + '].num=this.value" style="width:52px; padding:5px; text-align:center;">' : '<span style="width:52px; text-align:center;">—</span>') +
              '<input type="text" value="' + it.name.replace(/"/g, "&quot;") + '" onchange="window._scanArr[' + idx + '].name=this.value" style="flex:1; padding:5px;">' +
              '<button type="button" onclick="window._delScan(' + idx + ')" style="min-height:34px; padding:4px 8px; background:none; color:#dc2626;">✕</button></div>';
          }).join("") +
        '</div>' +
        '<div style="display:flex; gap:8px; margin-top:12px;"><button type="button" class="btn-outline" style="flex:1;" onclick="document.getElementById(\'scanReviewModal\').remove()">Annuleren</button><button type="button" class="btn-primary" style="flex:2;" onclick="window._saveScan()">✓ Alles opslaan</button></div>' +
      '</div>';
  }
  window._scanArr = items;
  window._togScan = function (i) { items[i].type = items[i].type === "player" ? "staff" : "player"; draw(); };
  window._delScan = function (i) { items.splice(i, 1); draw(); };
  window._saveScan = function () {
    items.forEach(function (it) {
      var n = (it.name || "").trim(); if (!n) return;
      if (it.type === "player") upsertSquadPlayer((it.num || "").trim(), n);
      else if (!state.trainers.some(function (t) { return t.toLowerCase() === n.toLowerCase(); })) state.trainers.push(n);
    });
    sortSquad(); state.trainers.sort(); save(); render(); modal.remove();
  };
  draw(); document.body.appendChild(modal);
}

async function scanOpstellingUitFoto(event) {
  var files = Array.from(event.target.files || []); event.target.value = "";
  if (files.length === 0) return;
  if (state.squad.length === 0) { alert("Voeg eerst je spelers toe bij 2. Spelerslijst & Staf."); return; }
  var btn = document.getElementById("scanLineupPhotoBtn"), oldTxt = btn ? btn.innerHTML : "";
  if (btn) { btn.disabled = true; btn.innerHTML = "⏳ RBFA-blad scannen..."; }

  try {
    var gevonden = [], isBank = false;
    function norm(s) { return (s || "").toLowerCase().replace(/[^a-zà-ÿ]/g, ""); }
    for (var f = 0; f < files.length; f++) {
      var file = files[f], nl = file.name.toLowerCase(), txt = "";
      if (nl.endsWith(".pdf") || file.type === "application/pdf") txt = await leesTekstUitPdf(file);
      else {
        if (typeof Tesseract === "undefined") throw new Error("De scanner laadt nog. Probeer over enkele seconden opnieuw.");
        txt = (await Tesseract.recognize(file, "nld")).data.text || "";
      }
      txt.split(/\r?\n/).forEach(function (regel) {
        var clean = maakRbfaRegelSchoon(regel);
        if (!clean || /\b(t1|t2|t3|trainer|afgevaardigde)\b/i.test(clean)) return;
        if (/\b(wisselspelers|wissels|reserven|bank|substitutes|remplaçants)\b/i.test(clean)) { isBank = true; return; }
        if (/\b(basisspelers|basis|titularissen|starting)\b/i.test(clean)) { isBank = false; return; }
        var m = clean.match(/^(\d{1,2})\s+(.+)$/), gNum = m ? String(parseInt(m[1], 10)) : "", gNorm = norm(m ? m[2] : clean);
        var sp = gNum ? state.squad.find(function (s) { return String(s.num).trim() === gNum; }) : null;
        if (!sp && gNorm.length >= 4) sp = state.squad.find(function (s) { var sn = norm(s.name); return sn.length >= 4 && (gNorm.indexOf(sn) > -1 || sn.indexOf(gNorm) > -1); });
        if (sp && !gevonden.some(function (g) { return g.name === sp.name; })) gevonden.push({ name: sp.name, num: gNum || sp.num || "", isBank: isBank });
      });
    }
    if (gevonden.length === 0) { alert("❌ Geen bekende spelers herkend uit je ploeglijst."); return; }
    var maxVeld = state.settings.fieldCount || 8;
    gevonden.forEach(function (g, i) { if (i >= maxVeld) g.isBank = true; });
    gevonden.forEach(function (item) {
      addMatchPlayerByName(item.name);
      var mp = state.matchPlayers.find(function (p) { return p.name === item.name; });
      if (mp) { if (item.num) mp.num = item.num; if (item.isBank) { mp.onField = false; mp.slotIdx = -1; } }
    });
    save(); render();
    alert("✅ " + gevonden.length + " speler(s) uit het wedstrijdblad ingeladen!");
  } catch (e) { alert("Fout bij scannen: " + e.message); }
  finally { if (btn) { btn.disabled = false; btn.innerHTML = oldTxt; } }
}
function formatBelgianDate(isoDate) {
  if (!isoDate) return "";
  var parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return new Date(parts[0], parseInt(parts[1], 10) - 1, parts[2]).toLocaleDateString("nl-BE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
}

function addScheduledMatch() {
  var doelSel = document.getElementById("schedTargetTeamSelect");
  var doelId = (doelSel && doelSel.value) ? doelSel.value : state.activeTeamId;
  var doelProf = state.teamProfiles[doelId] || state.teamProfiles[state.activeTeamId];
  var dateVal = document.getElementById("schedDate").value, timeVal = document.getElementById("schedTime").value;
  var homeAwayVal = document.getElementById("schedHomeAway").value, oppVal = document.getElementById("schedOppName").value.trim();
  if (!dateVal || !oppVal) { alert("Vul minstens een datum en een tegenstander in."); return; }

  var targetSched = (doelId === state.activeTeamId) ? state.schedule : (doelProf.schedule = doelProf.schedule || []);
  targetSched.push({ id: "match_" + Date.now() + Math.random(), date: dateVal, time: timeVal || "", homeAway: homeAwayVal || "Thuis", opponent: oppVal });
  targetSched.sort(function (a, b) { return (a.date + " " + (a.time || "00:00")).localeCompare(b.date + " " + (b.time || "00:00")); });

  var targetOpps = (doelId === state.activeTeamId) ? state.opponents : (doelProf.opponents = doelProf.opponents || []);
  if (targetOpps.indexOf(oppVal) === -1) { targetOpps.push(oppVal); targetOpps.sort(); }

  document.getElementById("schedOppName").value = ""; document.getElementById("schedOppSelect").value = "";
  save(); render();
  if (doelId !== state.activeTeamId) alert("✅ Wedstrijd vs " + oppVal + " is toegevoegd aan " + doelProf.name + "!");
}

function removeScheduledMatch(idx) {
  if (!confirm("Deze geplande wedstrijd verwijderen?")) return;
  state.schedule.splice(idx, 1); save(); render();
}

function clearAllScheduledMatches() {
  if (state.schedule.length === 0 || !confirm("Alle " + state.schedule.length + " geplande wedstrijden wissen?")) return;
  state.schedule = []; save(); render();
}

function loadScheduledMatch(idx, targetRoute) {
  var item = state.schedule[idx];
  if (!item || !confirm("Wedstrijd tegen " + item.opponent + " (" + item.homeAway + ") klaarzetten? Klok en score worden op 0 gezet.")) return;
  if (state.clock.running && typeof toggleClock === "function") toggleClock();
  state.score = { our: 0, opp: 0 }; state.clock = { running: false, period: 1, elapsedInPeriod: 0, lastTick: null };
  state.queuedSubs = []; state.goalLog = []; state.cardLog = []; state.matchNotes = "";
  state.matchPlayers.forEach(function (p) { p.playSeconds = 0; p.benchCount = 0; p.goals = 0; p.assists = 0; p.plusMinus = 0; });
  state.settings.oppTeam = item.opponent; state.settings.homeAway = item.homeAway;
  state.settings.matchDate = item.date || ""; state.settings.matchTime = item.time || "";
  save(); render();
  if (targetRoute && typeof openDashboardRoute === "function") openDashboardRoute(targetRoute);
}

function verplaatsMatchNaarAnderePloeg(matchIdx) {
  var item = state.schedule && state.schedule[matchIdx];
  if (!item) return;
  var andere = Object.keys(state.teamProfiles || {}).filter(function (k) { return k !== state.activeTeamId; });
  if (andere.length === 0) { alert("Maak eerst een 2e ploeg aan bij '1. Ploeg & Wedstrijdgegevens'."); return; }

  var bestaand = document.getElementById("moveMatchTeamModal");
  if (bestaand) bestaand.remove();
  var modal = document.createElement("div");
  modal.id = "moveMatchTeamModal";
  modal.style.cssText = "position:fixed; inset:0; background:rgba(0,0,0,0.75); z-index:99997; display:flex; align-items:center; justify-content:center; padding:16px;";
  modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
  modal.innerHTML =
    '<div style="background:var(--card); color:var(--text); width:100%; max-width:380px; border-radius:16px; padding:18px; border-top:6px solid var(--primary);">' +
      '<div style="font-size:1.08rem; font-weight:900; margin-bottom:4px;">🔄 Wedstrijd verplaatsen</div>' +
      '<div style="font-size:0.86rem; color:var(--muted); margin-bottom:14px;">Tik op de ploeg waar <b>vs ' + item.opponent + '</b> naartoe moet:</div>' +
      andere.map(function (k) {
        return '<button type="button" data-tid="' + k + '" style="width:100%; display:flex; justify-content:space-between; padding:14px 16px; margin-bottom:8px; background:var(--primary-soft); color:var(--primary-ink); border:2px solid var(--primary); border-radius:12px; font-weight:900;"><span>🏆 ' + state.teamProfiles[k].name + '</span><span>➔</span></button>';
      }).join("") +
      '<button type="button" class="btn-outline" style="width:100%;" onclick="document.getElementById(\'moveMatchTeamModal\').remove()">Annuleren</button>' +
    '</div>';
  document.body.appendChild(modal);
  modal.querySelectorAll("button[data-tid]").forEach(function (btn) {
    btn.onclick = function () {
      var doelPloeg = state.teamProfiles[this.getAttribute("data-tid")];
      modal.remove();
      if (!doelPloeg) return;
      doelPloeg.schedule = doelPloeg.schedule || [];
      doelPloeg.schedule.push(JSON.parse(JSON.stringify(item)));
      doelPloeg.schedule.sort(function (a, b) { return (a.date + " " + (a.time || "00:00")).localeCompare(b.date + " " + (b.time || "00:00")); });
      state.schedule.splice(matchIdx, 1);
      save(); render();
    };
  });
}
function parsePloegCode(naam) {
  var clean = (naam || "").replace(/\s+/g, " ").trim();
  var mMet = clean.match(/\b(u\d{1,2})\s*([a-z])\b/i);
  if (mMet) return { age: mMet[1].toLowerCase(), letter: mMet[2].toLowerCase() };
  var mZonder = clean.match(/\b(u\d{1,2})\b/i);
  return mZonder ? { age: mZonder[1].toLowerCase(), letter: "a" } : null;
}

function isOnzeEigenKant(kantTekst) {
  var k = (kantTekst || "").replace(/\s+/g, " ").trim().toLowerCase();
  var onzeNaam = (state.settings.ourTeam || "").replace(/\s+/g, " ").trim().toLowerCase();
  if (onzeNaam && onzeNaam !== "wij" && onzeNaam.length >= 3) {
    var basis = onzeNaam.replace(/\bu\d{1,2}\s*[a-z0-9]?\b/gi, "").trim();
    if ((basis.length >= 3 && k.indexOf(basis) > -1) || k.indexOf(onzeNaam) > -1) return true;
  }
  return /\b(ksvo|ksv\s*oostkamp|oostkamp)\b/i.test(k) || /^u\d{1,2}\s*[a-z0-9]?$/i.test(k);
}

function parseAndImportICS(icsText) {
  var prof = state.teamProfiles && state.teamProfiles[state.activeTeamId];
  var actieveNaam = (prof && prof.name) || state.settings.ourTeam || "";
  var doelCode = parsePloegCode(actieveNaam);
  var lines = (icsText || "").replace(/\r?\n[ \t]/g, "").split(/\r?\n/), events = [], cur = null;

  lines.forEach(function (line) {
    if (line.indexOf("BEGIN:VEVENT") === 0) cur = {};
    else if (line.indexOf("END:VEVENT") === 0 && cur) { events.push(cur); cur = null; }
    else if (cur) {
      var idx = line.indexOf(":"); if (idx === -1) return;
      var k = line.slice(0, idx).toUpperCase(), v = line.slice(idx + 1).trim().replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\n/gi, ", ");
      if (k.indexOf("DTSTART") === 0) cur.dtstart = v;
      if (k.indexOf("SUMMARY") === 0) cur.summary = v;
      if (k.indexOf("UID") === 0) cur.uid = v;
      if (k.indexOf("LOCATION") === 0) cur.location = v;
    }
  });

  var todayIso = new Date().toISOString().slice(0, 10), added = 0, overgeslagen = 0;
  events.forEach(function (ev) {
    if (!ev.dtstart || !ev.summary || (ev.uid && ev.uid.toLowerCase().indexOf("training|") === 0)) return;
    var m = ev.dtstart.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/); if (!m) return;
    var dt = ev.dtstart.endsWith("Z") ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 10), +(m[5] || 0))) : new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 10), +(m[5] || 0));
    var iso = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
    if (iso < todayIso) return;
    var sum = ev.summary.replace(/^⚽\s*/, "").trim();
    if (/\b(training|groepstraining|trainen|oefensessie|keeperstraining|conditie|vergadering|afgelast|vrij)\b/i.test(sum) || !/\s+(?:-|–|—|vs\.?|tegen)\s+/i.test(sum)) return;

    var parts = sum.split(/\s+(?:-|–|—|vs\.?|tegen)\s+/i), ha = "Thuis", opp = sum, onzeKant = "";
    if (parts.length >= 2) {
      var e0 = isOnzeEigenKant(parts[0]), e1 = isOnzeEigenKant(parts[1]);
      if (e1 && !e0) { ha = "Uit"; opp = parts[0].trim(); onzeKant = parts[1].trim(); }
      else { ha = "Thuis"; opp = parts[1].trim(); onzeKant = parts[0].trim(); }
    }
    if (doelCode) {
      var evCode = parsePloegCode(onzeKant) || parsePloegCode(sum);
      if (evCode && (evCode.age !== doelCode.age || evCode.letter !== doelCode.letter)) { overgeslagen++; return; }
    }
    opp = opp.replace(/\((thuis|uit)\)/gi, "").trim();
    var tijdStr = String(dt.getHours()).padStart(2, "0") + ":" + String(dt.getMinutes()).padStart(2, "0");
    if (!state.schedule.some(function (x) { return x.date === iso && (x.opponent.toLowerCase() === opp.toLowerCase() || (x.time || "") === tijdStr); })) {
      state.schedule.push({ id: "ics_" + Date.now() + Math.random(), date: iso, time: tijdStr, homeAway: ha, opponent: opp, location: ev.location || "" });
      if (state.opponents.indexOf(opp) === -1) state.opponents.push(opp);
      added++;
    }
  });
  state.opponents.sort();
  state.schedule.sort(function (a, b) { return (a.date + " " + (a.time || "00:00")).localeCompare(b.date + " " + (b.time || "00:00")); });
  save(); render();
  alert("✓ Klaar voor " + actieveNaam + "!\n• " + added + " wedstrijd(en) toegevoegd\n• " + overgeslagen + " van andere ploegen uitgefilterd");
}

async function importMatchesFromIcalUrl() {
  var url = (document.getElementById("icalFeedUrl").value || "").trim().replace(/^webcal:\/\//i, "https://");
  if (!url) { alert("Plak eerst je ProSoccerData of Google Agenda .ics-link."); return; }
  state.settings.icalUrl = url; save();
  var routes = [url, ["https://", "api.allorigins", ".win/raw?url="].join("") + encodeURIComponent(url), ["https://", "api.codetabs", ".com/v1/proxy?quest="].join("") + encodeURIComponent(url)];
  for (var i = 0; i < routes.length; i++) {
    try { var r = await fetch(routes[i]); if (r.ok) { var t = await r.text(); if (t && t.indexOf("BEGIN:VCALENDAR") > -1) { parseAndImportICS(t); return; } } } catch (e) {}
  }
  alert("Direct ophalen geblokkeerd. Download het .ics-bestand in je browser en kies het hieronder.");
}

function importMatchesFromIcsFile(e) {
  var f = e.target.files[0]; if (!f) return;
  var r = new FileReader(); r.onload = function (ev) { parseAndImportICS(ev.target.result); }; r.readAsText(f); e.target.value = "";
}

function maakNavigatieUrls(bestemming) {
  var q = encodeURIComponent(bestemming);
  var wazeWeb = ["https://", "waze", ".com/ul?q="].join("") + q + "&navigate=yes";
  var isMob = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
  return { maps: ["https://", "www.google", ".com/maps/search/?api=1&query="].join("") + q, waze: isMob ? ("waze://?q=" + q + "&navigate=yes") : wazeWeb, wazeWeb: wazeWeb };
}

function bepaalBestemmingVoorMatch(mObj, fallbackOpp) {
  if (mObj && mObj.location && mObj.location.trim()) return mObj.location.trim();
  return "Voetbalveld " + ((mObj && mObj.opponent) || fallbackOpp || "").replace(/\bu\d{1,2}\s*[a-z0-9]?\b/gi, "").trim();
}

function openNavigatieNaarMatch(idx, appType) {
  var m = state.schedule && state.schedule[idx]; if (!m) return;
  var u = maakNavigatieUrls(bepaalBestemmingVoorMatch(m));
  window.open(appType === "waze" ? u.waze : u.maps, "_blank");
}

function openNavigatieActieveMatch(appType, ev) {
  if (ev) ev.stopPropagation();
  var opp = (state.settings.oppTeam || "").trim(), datum = state.settings.matchDate || "";
  var gev = (state.schedule || []).find(function (m) { return m.opponent.toLowerCase() === opp.toLowerCase() && (!datum || m.date === datum); });
  var u = maakNavigatieUrls(bepaalBestemmingVoorMatch(gev, opp));
  window.open(appType === "waze" ? u.waze : u.maps, "_blank");
}
