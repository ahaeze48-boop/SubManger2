var MIJN_FIREBASE_PROJECT = "submanager-d7fd0-default-rtdb.europe-west1";
var FIREBASE_DB_URL = ["https://", MIJN_FIREBASE_PROJECT, ".firebasedatabase.app"].join("");
var STANDAARD_CLUB_CODE = "KSVO2026";
var STANDAARD_TEST_CODE = "UIT";
var ALL_APP_SECTIONS = ["clubDetails", "matchDetails", "agendaCard", "pitchDetails", "clockBox", "subCard", "goalCard", "cardCard", "analysisDetails"];

var DEFAULT_FORMATIONS = {
  "5v5": {
    "1-2-1-1": [{ pos: "K", x: 50, y: 88 }, { pos: "LV", x: 26, y: 66 }, { pos: "RV", x: 74, y: 66 }, { pos: "CM", x: 50, y: 44 }, { pos: "SP", x: 50, y: 20 }],
    "1-2-2": [{ pos: "K", x: 50, y: 88 }, { pos: "LV", x: 28, y: 64 }, { pos: "RV", x: 72, y: 64 }, { pos: "LA", x: 28, y: 28 }, { pos: "RA", x: 72, y: 28 }],
    "1-1-2-1 (Ruit)": [{ pos: "K", x: 50, y: 88 }, { pos: "CV", x: 50, y: 68 }, { pos: "LM", x: 22, y: 45 }, { pos: "RM", x: 78, y: 45 }, { pos: "SP", x: 50, y: 20 }]
  },
  "8v8": {
    "1-3-3-1": [{ pos: "K", x: 50, y: 90 }, { pos: "LV", x: 20, y: 70 }, { pos: "CV", x: 50, y: 72 }, { pos: "RV", x: 80, y: 70 }, { pos: "LM", x: 20, y: 45 }, { pos: "CM", x: 50, y: 47 }, { pos: "RM", x: 80, y: 45 }, { pos: "SP", x: 50, y: 20 }],
    "1-2-3-2": [{ pos: "K", x: 50, y: 90 }, { pos: "LV", x: 30, y: 70 }, { pos: "RV", x: 70, y: 70 }, { pos: "LM", x: 18, y: 46 }, { pos: "CM", x: 50, y: 48 }, { pos: "RM", x: 82, y: 46 }, { pos: "LA", x: 32, y: 22 }, { pos: "RA", x: 68, y: 22 }],
    "1-3-3-1 (Dubbele ruit)": [{ pos: "K", x: 50, y: 90 }, { pos: "CV", x: 50, y: 75 }, { pos: "LV", x: 22, y: 58 }, { pos: "RV", x: 78, y: 58 }, { pos: "CM", x: 50, y: 45 }, { pos: "LM", x: 22, y: 32 }, { pos: "RM", x: 78, y: 32 }, { pos: "SP", x: 50, y: 16 }],
    "1-3-2-2": [{ pos: "K", x: 50, y: 90 }, { pos: "LV", x: 20, y: 70 }, { pos: "CV", x: 50, y: 72 }, { pos: "RV", x: 80, y: 70 }, { pos: "CM1", x: 34, y: 46 }, { pos: "CM2", x: 66, y: 46 }, { pos: "LA", x: 32, y: 22 }, { pos: "RA", x: 68, y: 22 }],
    "1-2-3-1": [{ pos: "K", x: 50, y: 90 }, { pos: "LV", x: 30, y: 70 }, { pos: "RV", x: 70, y: 70 }, { pos: "LM", x: 20, y: 45 }, { pos: "CM", x: 50, y: 47 }, { pos: "RM", x: 80, y: 45 }, { pos: "SP", x: 50, y: 20 }]
  },
  "11v11": {
    "1-4-3-3": [{ pos: "K", x: 50, y: 91 }, { pos: "LV", x: 16, y: 72 }, { pos: "LCV", x: 38, y: 74 }, { pos: "RCV", x: 62, y: 74 }, { pos: "RV", x: 84, y: 72 }, { pos: "LM", x: 25, y: 48 }, { pos: "CM", x: 50, y: 52 }, { pos: "RM", x: 75, y: 48 }, { pos: "LA", x: 18, y: 22 }, { pos: "SP", x: 50, y: 18 }, { pos: "RA", x: 82, y: 22 }],
    "1-4-4-2": [{ pos: "K", x: 50, y: 91 }, { pos: "LV", x: 16, y: 72 }, { pos: "LCV", x: 38, y: 74 }, { pos: "RCV", x: 62, y: 74 }, { pos: "RV", x: 84, y: 72 }, { pos: "LM", x: 16, y: 46 }, { pos: "LCM", x: 38, y: 48 }, { pos: "RCM", x: 62, y: 48 }, { pos: "RM", x: 84, y: 46 }, { pos: "LA", x: 35, y: 20 }, { pos: "RA", x: 65, y: 20 }],
    "1-3-5-2": [{ pos: "K", x: 50, y: 91 }, { pos: "LCV", x: 25, y: 73 }, { pos: "CV", x: 50, y: 75 }, { pos: "RCV", x: 75, y: 73 }, { pos: "LWB", x: 14, y: 48 }, { pos: "LCM", x: 34, y: 50 }, { pos: "CAM", x: 50, y: 38 }, { pos: "RCM", x: 66, y: 50 }, { pos: "RWB", x: 86, y: 48 }, { pos: "LA", x: 35, y: 18 }, { pos: "RA", x: 65, y: 18 }]
  }
};

var FORMATIONS = JSON.parse(JSON.stringify(DEFAULT_FORMATIONS));
var state = {
  activeTeamId: "team_1", teamProfiles: {}, customFormations: { "5v5": {}, "8v8": {}, "11v11": {} },
  squad: [], trainers: [], opponents: [], schedule: [],
  settings: { ourTeam: "", oppTeam: "Tegenstander", oppColor: "#2563eb", clubLogo: "", coach: "", t2: "", delegate: "", homeAway: "Thuis", format: "8v8", formation: "1-3-3-1", fieldCount: 8, periods: 4, minsPerPeriod: 15, icalUrl: "", matchDate: "", matchTime: "" },
  matchPlayers: [], plannedSubs: [], plannedPosSwaps: [],
  clock: { running: false, period: 1, elapsedInPeriod: 0, lastTick: null },
  score: { our: 0, opp: 0 }, queuedSubs: [], goalLog: [], cardLog: [], matchNotes: ""
};

var isPullingFromCloud = false, cloudSyncTimer = null, currentRoute = "home";
var timerInterval = null, dragSourceSlot = null, tapSelectedSlot = null, customPositionMode = false;
var currentPhotoPlayer = "", lastAlertedPlanKey = "";
window._subSchemaOpen = false;
window._freeSubOpen = false;
function createEmptyTeamProfile(name, baseSettings) {
  var s = Object.assign({
    ourTeam: name, oppTeam: "Tegenstander", oppColor: "#2563eb",
    clubLogo: (baseSettings && baseSettings.clubLogo) || "",
    coach: "", t2: "", delegate: "", homeAway: "Thuis",
    format: "8v8", formation: "1-3-3-1", fieldCount: 8, periods: 4, minsPerPeriod: 15, icalUrl: "", matchDate: "", matchTime: ""
  }, baseSettings ? JSON.parse(JSON.stringify(baseSettings)) : {});
  s.ourTeam = name; s.oppTeam = "Tegenstander"; s.coach = ""; s.t2 = ""; s.delegate = ""; s.matchDate = ""; s.matchTime = "";
  return {
    name: name, linkedTeams: [], squad: [], trainers: [], opponents: [], schedule: [],
    settings: s, matchPlayers: [], plannedSubs: [], plannedPosSwaps: [],
    clock: { running: false, period: 1, elapsedInPeriod: 0, lastTick: null },
    score: { our: 0, opp: 0 }, queuedSubs: [], goalLog: [], cardLog: [], matchNotes: ""
  };
}

function ensureTeamProfiles() {
  if (!state.teamProfiles || Object.keys(state.teamProfiles).length === 0) {
    var initName = (state.settings.ourTeam && state.settings.ourTeam !== "Wij") ? state.settings.ourTeam : "Ploeg 1";
    state.activeTeamId = "team_1";
    state.teamProfiles = { team_1: createEmptyTeamProfile(initName, state.settings) };
    var p = state.teamProfiles.team_1;
    p.squad = JSON.parse(JSON.stringify(state.squad || []));
    p.trainers = JSON.parse(JSON.stringify(state.trainers || []));
    p.opponents = JSON.parse(JSON.stringify(state.opponents || []));
    p.schedule = JSON.parse(JSON.stringify(state.schedule || []));
    p.matchPlayers = JSON.parse(JSON.stringify(state.matchPlayers || []));
    p.plannedSubs = JSON.parse(JSON.stringify(state.plannedSubs || []));
    p.plannedPosSwaps = JSON.parse(JSON.stringify(state.plannedPosSwaps || []));
    p.clock = JSON.parse(JSON.stringify(state.clock));
    p.score = JSON.parse(JSON.stringify(state.score));
    p.goalLog = JSON.parse(JSON.stringify(state.goalLog || []));
    p.cardLog = JSON.parse(JSON.stringify(state.cardLog || []));
    p.matchNotes = state.matchNotes || "";
  }
  if (!state.teamProfiles[state.activeTeamId]) state.activeTeamId = Object.keys(state.teamProfiles)[0];
}

function syncActiveProfileFromState() {
  ensureTeamProfiles();
  var prof = state.teamProfiles[state.activeTeamId];
  if (!prof) return;
  if (!isPullingFromCloud && state.settings.ourTeam && state.settings.ourTeam.trim() && state.settings.ourTeam !== "Wij") {
    prof.name = state.settings.ourTeam.trim();
  }

  prof.squad = JSON.parse(JSON.stringify(state.squad || []));
  prof.trainers = JSON.parse(JSON.stringify(state.trainers || []));
  prof.opponents = JSON.parse(JSON.stringify(state.opponents || []));
  prof.schedule = JSON.parse(JSON.stringify(state.schedule || []));
  prof.settings = JSON.parse(JSON.stringify(state.settings));
  prof.matchPlayers = JSON.parse(JSON.stringify(state.matchPlayers || []));
  prof.plannedSubs = JSON.parse(JSON.stringify(state.plannedSubs || []));
  prof.plannedPosSwaps = JSON.parse(JSON.stringify(state.plannedPosSwaps || []));
  prof.clock = JSON.parse(JSON.stringify(state.clock));
  prof.score = JSON.parse(JSON.stringify(state.score));
  prof.queuedSubs = JSON.parse(JSON.stringify(state.queuedSubs || []));
  prof.goalLog = JSON.parse(JSON.stringify(state.goalLog || []));
  prof.cardLog = JSON.parse(JSON.stringify(state.cardLog || []));
  prof.matchNotes = state.matchNotes || "";

  (prof.linkedTeams || []).forEach(function (targetId) {
    var target = state.teamProfiles[targetId];
    if (!target) return;
    target.squad = JSON.parse(JSON.stringify(state.squad || []));
    target.trainers = JSON.parse(JSON.stringify(state.trainers || []));
    target.opponents = JSON.parse(JSON.stringify(state.opponents || []));
  });
}

function loadProfileIntoState(id) {
  ensureTeamProfiles();
  var prof = state.teamProfiles[id];
  if (!prof) return;
  state.activeTeamId = id;
  state.squad = JSON.parse(JSON.stringify(prof.squad || []));
  state.trainers = JSON.parse(JSON.stringify(prof.trainers || []));
  state.opponents = JSON.parse(JSON.stringify(prof.opponents || []));
  state.schedule = JSON.parse(JSON.stringify(prof.schedule || []));
  state.settings = JSON.parse(JSON.stringify(prof.settings || state.settings));
  state.matchPlayers = JSON.parse(JSON.stringify(prof.matchPlayers || []));
  state.plannedSubs = JSON.parse(JSON.stringify(prof.plannedSubs || []));
  state.plannedPosSwaps = JSON.parse(JSON.stringify(prof.plannedPosSwaps || []));
  state.clock = JSON.parse(JSON.stringify(prof.clock || { running: false, period: 1, elapsedInPeriod: 0, lastTick: null }));
  state.clock.running = false;
  state.score = JSON.parse(JSON.stringify(prof.score || { our: 0, opp: 0 }));
  state.queuedSubs = JSON.parse(JSON.stringify(prof.queuedSubs || []));
  state.goalLog = JSON.parse(JSON.stringify(prof.goalLog || []));
  state.cardLog = JSON.parse(JSON.stringify(prof.cardLog || []));
  state.matchNotes = prof.matchNotes || "";
}

function mergeCustomFormations() {
  FORMATIONS = JSON.parse(JSON.stringify(DEFAULT_FORMATIONS));
  if (!state.customFormations) state.customFormations = { "5v5": {}, "8v8": {}, "11v11": {} };
  ["5v5", "8v8", "11v11"].forEach(function (fmt) {
    if (state.customFormations[fmt]) {
      Object.keys(state.customFormations[fmt]).forEach(function (fName) {
        FORMATIONS[fmt][fName] = state.customFormations[fmt][fName];
      });
    }
  });
}

function save(skipCloud) {
  syncActiveProfileFromState();
  try { localStorage.setItem("submanager_v7", JSON.stringify(state)); } catch (e) {}
  if (!skipCloud && !isPullingFromCloud && typeof scheduleCloudPush === "function") scheduleCloudPush();
}

function load() {
  try {
    var raw = localStorage.getItem("submanager_v7");
    if (raw) { state = Object.assign({}, state, JSON.parse(raw)); state.clock.running = false; }
  } catch (e) {}
  ensureTeamProfiles();
  loadProfileIntoState(state.activeTeamId);
  mergeCustomFormations();
}

function switchTeamProfile(newId) {
  if (state.clock && state.clock.running && typeof toggleClock === "function") toggleClock();
  syncActiveProfileFromState();
  loadProfileIntoState(newId);
  save(true);
  if (typeof render === "function") render();
  if (typeof registerDeviceActivity === "function") registerDeviceActivity();
  if (typeof pullPloegUitCloud === "function") pullPloegUitCloud(false);
}

function addTeamProfile() {
  if (typeof isDemoSessie === "function" && isDemoSessie()) {
    alert("🔒 In de testversie kun je maximaal 1 ploeg gebruiken.");
    return;
  }
  var naam = prompt("Naam van de nieuwe ploeg (bijv. U11 A of U15 B):");
  if (!naam || !naam.trim()) return;
  if (state.clock && state.clock.running && typeof toggleClock === "function") toggleClock();
  syncActiveProfileFromState();
  var newId = "team_" + Date.now();
  state.teamProfiles[newId] = createEmptyTeamProfile(naam.trim(), state.settings);
  loadProfileIntoState(newId);
  save(); render();
}function renameTeamProfile() {
  var prof = state.teamProfiles[state.activeTeamId];
  if (!prof) return;
  var nieuw = prompt("Nieuwe naam voor deze ploeg:", prof.name);
  if (!nieuw || !nieuw.trim()) return;
  prof.name = nieuw.trim();
  state.settings.ourTeam = prof.name;
  save(); render();
}

function deleteTeamProfile() {
  var keys = Object.keys(state.teamProfiles || {});
  if (keys.length <= 1) { alert("Je moet minstens 1 ploeg behouden."); return; }
  var prof = state.teamProfiles[state.activeTeamId];
  if (!confirm("Ploeg '" + prof.name + "' definitief verwijderen?")) return;
  delete state.teamProfiles[state.activeTeamId];
  loadProfileIntoState(Object.keys(state.teamProfiles)[0]);
  save(); render();
}

function toggleLinkedTeam(targetId, isChecked) {
  var actief = state.teamProfiles[state.activeTeamId], doel = state.teamProfiles[targetId];
  if (!actief || !doel) return;
  actief.linkedTeams = actief.linkedTeams || []; doel.linkedTeams = doel.linkedTeams || [];
  if (isChecked) {
    if (actief.linkedTeams.indexOf(targetId) === -1) actief.linkedTeams.push(targetId);
    if (doel.linkedTeams.indexOf(state.activeTeamId) === -1) doel.linkedTeams.push(state.activeTeamId);
    (doel.squad || []).forEach(function (sp) {
      var ex = state.squad.find(function (s) { return s.name.toLowerCase() === sp.name.toLowerCase(); });
      if (!ex) state.squad.push(JSON.parse(JSON.stringify(sp)));
      else { if (!ex.num && sp.num) ex.num = sp.num; if (!ex.photo && sp.photo) ex.photo = sp.photo; }
    });
    (doel.trainers || []).forEach(function (tr) { if (state.trainers.indexOf(tr) === -1) state.trainers.push(tr); });
    (doel.opponents || []).forEach(function (op) { if (state.opponents.indexOf(op) === -1) state.opponents.push(op); });
    if (typeof sortSquad === "function") sortSquad();
    state.trainers.sort(); state.opponents.sort();
  } else {
    actief.linkedTeams = actief.linkedTeams.filter(function (id) { return id !== targetId; });
    doel.linkedTeams = doel.linkedTeams.filter(function (id) { return id !== state.activeTeamId; });
  }
  save(); render();
}

function downloadBackup() {
  var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "submanager_backup.json"; a.click();
}

function restoreBackup(e) {
  var f = e.target.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function (ev) {
    state = Object.assign({}, state, JSON.parse(ev.target.result));
    state.clock.running = false; ensureTeamProfiles(); loadProfileIntoState(state.activeTeamId); mergeCustomFormations();
    save(); render();
  };
  r.readAsText(f);
}

