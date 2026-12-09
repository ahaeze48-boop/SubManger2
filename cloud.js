var laatstGezieneCloudTijd = {};

function scheduleCloudPush() {
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(async function () {
    if (isAdminDevice()) await pushAdminVault(false);
    await pushPloegNaarCloud(false);
    await pushLinkedSharedTeams();
  }, 1000);
}

async function startPloegCloudSync() {
  var prof = state.teamProfiles[state.activeTeamId];
  if (!prof) return;
  var cid = "t_" + Date.now().toString(36);
  var trCode = "TR-" + Math.random().toString(36).substring(2, 6).toUpperCase();
  var afCode = "AF-" + Math.random().toString(36).substring(2, 6).toUpperCase();
  prof.cloudSync = { cloudId: cid, role: "admin", trainerCode: trCode, delegateCode: afCode, lastSync: Date.now() };
  save(true);
  if (await pushPloegNaarCloud(false)) {
    render();
    alert("✅ Ploeg gedeeld!\n\nCode Mede-trainer: " + trCode + "\nCode Afgevaardigde: " + afCode);
  }
}

async function koppelBestaandePloegMetCode() {
  var code = prompt("Voer de koppelcode in (bijv. TR-A8K2 of AF-9M4P):");
  if (!code) return;
  code = code.trim().toUpperCase();
  try {
    var idxResp = await fetch(FIREBASE_DB_URL + "/codeIndex/" + encodeURIComponent(code) + ".json?t=" + Date.now());
    var idxInfo = idxResp.ok ? await idxResp.json() : null;
    if (!idxInfo || !idxInfo.cloudId) { alert("❌ Ongeldige koppelcode."); return; }
    var teamResp = await fetch(FIREBASE_DB_URL + "/sharedTeams/" + idxInfo.cloudId + ".json?t=" + Date.now());
    var cloudTeam = teamResp.ok ? await teamResp.json() : null;
    if (!cloudTeam || !cloudTeam.data) return;

    var newId = "team_" + Date.now();
    var payload = JSON.parse(JSON.stringify(cloudTeam.data));
    payload.cloudSync = { cloudId: idxInfo.cloudId, role: idxInfo.role, trainerCode: cloudTeam.meta.trainerCode, delegateCode: cloudTeam.meta.delegateCode, lastSync: Date.now() };
    if (idxInfo.role === "trainer") localStorage.setItem("submanager_is_trainer_device", "true");
    state.teamProfiles[newId] = payload;
    loadProfileIntoState(newId);
    await haalAlleGekoppeldePloegenOp();
    save(true); render();
    alert("✅ Gekoppeld aan '" + payload.name + "'!");
  } catch (e) { alert("⚠️ Verbindingsfout: " + e.message); }
}

async function pushPloegNaarCloud(toonMelding, targetProfile) {
  var prof = targetProfile || state.teamProfiles[state.activeTeamId];
  if (!prof || !prof.cloudSync) return false;
  if (!targetProfile) syncActiveProfileFromState();

  var cid = prof.cloudSync.cloudId;
  var role = isTrainerDevice() ? prof.cloudSync.role : "delegate";
  var authCode = (role === "delegate") ? prof.cloudSync.delegateCode : prof.cloudSync.trainerCode;

  try {
    var curResp = await fetch(FIREBASE_DB_URL + "/sharedTeams/" + cid + ".json?t=" + Date.now());
    var bestaand = curResp.ok ? await curResp.json() : null;
    var dataToSave = JSON.parse(JSON.stringify(prof));
    delete dataToSave.cloudSync;
    dataToSave.linkedCloudIds = (prof.linkedTeams || []).map(function (tid) {
      var tp = state.teamProfiles[tid];
      return (tp && tp.cloudSync && tp.cloudSync.cloudId) ? tp.cloudSync.cloudId : null;
    }).filter(Boolean);
    if (role === "delegate" && bestaand && bestaand.data) {
      var merged = JSON.parse(JSON.stringify(bestaand.data));
      merged.matchPlayers = dataToSave.matchPlayers; merged.clock = dataToSave.clock; merged.score = dataToSave.score;
      merged.queuedSubs = dataToSave.queuedSubs; merged.goalLog = dataToSave.goalLog; merged.cardLog = dataToSave.cardLog;
      merged.matchNotes = dataToSave.matchNotes; merged.plannedSubs = dataToSave.plannedSubs; merged.trainers = dataToSave.trainers;
      if (merged.settings && dataToSave.settings) {
        merged.settings.coach = dataToSave.settings.coach; merged.settings.t2 = dataToSave.settings.t2; merged.settings.delegate = dataToSave.settings.delegate;
      }
      dataToSave = merged;
    }

    var metaObj = { name: prof.name, trainerCode: prof.cloudSync.trainerCode, delegateCode: prof.cloudSync.delegateCode, authCode: authCode, updatedAt: Date.now(), updatedBy: role };
    if (bestaand && bestaand.meta && bestaand.meta.takeoverUntil) metaObj.takeoverUntil = bestaand.meta.takeoverUntil;

    var res = await fetch(FIREBASE_DB_URL + "/sharedTeams/" + cid + ".json", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ meta: metaObj, data: dataToSave })
    });
    if (!res.ok) throw new Error("Firebase weigerde opslag");

    await fetch(FIREBASE_DB_URL + "/codeIndex/" + encodeURIComponent(prof.cloudSync.trainerCode) + ".json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cloudId: cid, role: "trainer" }) });
    await fetch(FIREBASE_DB_URL + "/codeIndex/" + encodeURIComponent(prof.cloudSync.delegateCode) + ".json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cloudId: cid, role: "delegate" }) });

    prof.cloudSync.lastSync = Date.now();
    laatstGezieneCloudTijd[cid] = prof.cloudSync.lastSync;
    save(true);
    if (toonMelding) alert("⬆️ Gegevens doorgestuurd naar de cloud!");
    return true;
  } catch (e) { if (toonMelding) alert("⚠️ Doorsturen mislukt: " + e.message); return false; }
}

async function pushLinkedSharedTeams() {
  var actief = state.teamProfiles[state.activeTeamId];
  if (!actief || !Array.isArray(actief.linkedTeams)) return;
  for (var i = 0; i < actief.linkedTeams.length; i++) {
    var tProf = state.teamProfiles[actief.linkedTeams[i]];
    if (tProf && tProf.cloudSync && tProf.cloudSync.role !== "delegate") await pushPloegNaarCloud(false, tProf);
  }
}

async function pullPloegUitCloud(toonMelding) {
  var prof = state.teamProfiles[state.activeTeamId];
  if (!prof || !prof.cloudSync) return;
  try {
    var resp = await fetch(FIREBASE_DB_URL + "/sharedTeams/" + prof.cloudSync.cloudId + ".json?t=" + Date.now());
    if (!resp.ok) return;
    var cloudObj = await resp.json();
    if (!cloudObj || !cloudObj.data) return;

    isPullingFromCloud = true;
    if (cloudObj.meta && typeof cloudObj.meta.takeoverUntil !== "undefined") {
      if (Number(cloudObj.meta.takeoverUntil) > Date.now()) localStorage.setItem("submanager_takeover_until", String(cloudObj.meta.takeoverUntil));
      else localStorage.removeItem("submanager_takeover_until");
    }

    var keepSync = Object.assign({}, prof.cloudSync, { lastSync: Date.now() });
    var nieuweData = JSON.parse(JSON.stringify(cloudObj.data));
    nieuweData.cloudSync = keepSync;
    state.teamProfiles[state.activeTeamId] = nieuweData;
    loadProfileIntoState(state.activeTeamId);
    save(true); render();
    if (toonMelding) alert("⬇️ Laatste gegevens opgehaald!");
  } catch (e) { if (toonMelding) alert("⚠️ Ophalen mislukt: " + e.message); }
  finally { isPullingFromCloud = false; }
}
async function haalAlleGekoppeldePloegenOp() {
  if (!state.teamProfiles) return;
  var actief = state.teamProfiles[state.activeTeamId];
  var ids = (actief && actief.linkedCloudIds) || [];
  if (ids.length === 0) return;

  var rol = isTrainerDevice() ? "trainer" : "delegate";
  var toegevoegd = false;
  for (var i = 0; i < ids.length; i++) {
    var cid = ids[i];
    if (Object.keys(state.teamProfiles).some(function (k) { return state.teamProfiles[k].cloudSync && state.teamProfiles[k].cloudSync.cloudId === cid; })) continue;
    try {
      var r = await fetch(FIREBASE_DB_URL + "/sharedTeams/" + cid + ".json?t=" + Date.now());
      var cTeam = r.ok ? await r.json() : null;
      if (!cTeam || !cTeam.data) continue;
      var newId = "team_" + Date.now() + "_" + i;
      var pData = JSON.parse(JSON.stringify(cTeam.data));
      pData.cloudSync = { cloudId: cid, role: rol, trainerCode: cTeam.meta.trainerCode, delegateCode: cTeam.meta.delegateCode, lastSync: Date.now() };
      state.teamProfiles[newId] = pData;
      toegevoegd = true;
    } catch (e) {}
  }
  if (toegevoegd) {
    var alleKeys = Object.keys(state.teamProfiles);
    alleKeys.forEach(function (k) {
      if (state.teamProfiles[k].cloudSync) state.teamProfiles[k].linkedTeams = alleKeys.filter(function (x) { return x !== k && state.teamProfiles[x].cloudSync; });
    });
  }
}

function ontkoppelPloegCloud() {
  var prof = state.teamProfiles[state.activeTeamId];
  if (!prof || !prof.cloudSync || !confirm("Deze ploeg loskoppelen van de cloud op dit toestel?")) return;
  delete prof.cloudSync; save(true); render();
}

async function geefTijdelijkeOvernameAanAfgevaardigde() {
  var prof = state.teamProfiles[state.activeTeamId];
  if (!prof || !prof.cloudSync) return;
  var geldigTot = Date.now() + (12 * 60 * 60 * 1000);
  try {
    var res = await fetch(FIREBASE_DB_URL + "/sharedTeams/" + prof.cloudSync.cloudId + "/meta/takeoverUntil.json", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(geldigTot)
    });
    if (!res.ok) throw new Error("Firebase weigerde opslag.");
    var baseUrl = window.location.href.split("#")[0].split("?")[0];
    var uurStr = new Date(geldigTot).toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });
    openWhatsappTekst("⚽ *Submanager — Tijdelijke trainer-toegang (" + prof.name + ")*\n\nGeldig tot *" + uurStr + "*:\n🔓 " + baseUrl + "#takeover=" + encodeURIComponent(prof.cloudSync.delegateCode));
    render();
  } catch (e) { alert("⚠️ Fout: " + e.message); }
}

async function trekTijdelijkeOvernameIn() {
  var prof = state.teamProfiles[state.activeTeamId];
  if (!prof || !prof.cloudSync || !confirm("Tijdelijke trainer-toegang van de afgevaardigde nu stopzetten?")) return;
  try {
    await fetch(FIREBASE_DB_URL + "/sharedTeams/" + prof.cloudSync.cloudId + "/meta/takeoverUntil.json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(0) });
    alert("✅ Tijdelijke toegang is ingetrokken."); render();
  } catch (e) {}
}
async function pushAdminVault(toonMelding) {
  var sec = localStorage.getItem("submanager_admin_secret") || "";
  if (!isAdminDevice() || !sec) { if (toonMelding) alert("⚠️ Log eerst in met je Admin-code."); return; }
  syncActiveProfileFromState();
  var profiles = state.teamProfiles || {};
  var totaalSpelers = Object.keys(profiles).reduce(function (s, k) { return s + (profiles[k].squad || []).length; }, 0);
  if (totaalSpelers === 0 && Object.keys(profiles).length <= 1) { if (toonMelding) alert("⚠️ Huidige app is leeg."); return; }

  var payload = { updatedAt: Date.now(), activeTeamId: state.activeTeamId, teamProfiles: profiles, customFormations: state.customFormations };
  try {
    var res = await fetch(FIREBASE_DB_URL + "/adminVault/" + encodeURIComponent(sec) + ".json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (!res.ok) throw new Error("Toegang geweigerd");
    localStorage.setItem("submanager_admin_vault_ts", String(payload.updatedAt));
    if (toonMelding) alert("✅ Alle Admin-ploegen (" + Object.keys(profiles).length + ") opgeslagen in de cloud!");
  } catch (e) { if (toonMelding) alert("⚠️ Fout: " + e.message); }
}

async function pullAdminVault(forceer, toonMelding) {
  var sec = localStorage.getItem("submanager_admin_secret") || "";
  if (!isAdminDevice() || !sec || (state.clock && state.clock.running)) return;
  try {
    var resp = await fetch(FIREBASE_DB_URL + "/adminVault/" + encodeURIComponent(sec) + ".json?t=" + Date.now());
    if (!resp.ok) return;
    var vault = await resp.json();
    if (!vault || !vault.teamProfiles) { if (toonMelding) alert("ℹ️ Nog geen ploegen in Admin-kluis."); return; }
    var lokaleTijd = Number(localStorage.getItem("submanager_admin_vault_ts") || 0);
    var heeftLokaal = (state.squad && state.squad.length > 0) || Object.keys(state.teamProfiles || {}).length > 1;
    if (!forceer && heeftLokaal && vault.updatedAt <= lokaleTijd) return;

    isPullingFromCloud = true;
    var huidigeId = state.activeTeamId;
    state.teamProfiles = JSON.parse(JSON.stringify(vault.teamProfiles));
    if (vault.customFormations) { state.customFormations = vault.customFormations; mergeCustomFormations(); }
    var doelId = state.teamProfiles[huidigeId] ? huidigeId : (state.teamProfiles[vault.activeTeamId] ? vault.activeTeamId : Object.keys(state.teamProfiles)[0]);
    loadProfileIntoState(doelId);
    localStorage.setItem("submanager_admin_vault_ts", String(vault.updatedAt || Date.now()));
    save(true); render();
    if (toonMelding) alert("✅ Alle ploegen (" + Object.keys(state.teamProfiles).length + ") opgehaald!");
  } catch (e) { if (toonMelding) alert("⚠️ Fout: " + e.message); }
  finally { isPullingFromCloud = false; }
}

async function registerDeviceActivity() {
  if (localStorage.getItem("ksvo_submanager_unlocked") !== "true") return;
  var devId = localStorage.getItem("submanager_device_uuid");
  if (!devId) { devId = "dev_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 7); localStorage.setItem("submanager_device_uuid", devId); }
  var ua = navigator.userAgent || "", os = /Android/i.test(ua) ? "Android" : (/iPhone|iPad|iPod/i.test(ua) ? "iPhone/iPad" : (/CrOS/i.test(ua) ? "Chromebook" : "PC/Laptop"));
  var installed = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  var prof = state.teamProfiles[state.activeTeamId];
  try {
    await fetch(FIREBASE_DB_URL + "/activeDevices/" + devId + ".json", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ os: os, installed: installed, team: (prof && prof.name) || "Onbekend", role: isAdminDevice() ? "Administrator" : (isTrainerDevice() ? "Trainer" : "Afgevaardigde"), lastSeen: Date.now() })
    });
  } catch (e) {}
}

async function bekijkActieveToestellenAdmin() {
  if (!isAdminDevice()) { alert("⛔ Alleen voor Administrator."); return; }
  try {
    var resp = await fetch(FIREBASE_DB_URL + "/activeDevices.json?t=" + Date.now()), data = (resp.ok ? await resp.json() : {}) || {}, nu = Date.now(), recente = [];
    Object.keys(data).forEach(function (k) {
      if (data[k] && data[k].lastSeen && (nu - data[k].lastSeen) <= 86400000) recente.push(data[k]);
      else fetch(FIREBASE_DB_URL + "/activeDevices/" + k + ".json", { method: "DELETE" }).catch(function () {});
    });
    recente.sort(function (a, b) { return (b.lastSeen || 0) - (a.lastSeen || 0); });
    var regels = recente.map(function (d, i) {
      return ((nu - d.lastSeen) <= 3600000 ? "🟢" : "🟡") + " " + (i + 1) + ". " + d.os + " (" + (d.installed ? "📲 App" : "🌐 Browser") + ") · " + d.team + " · " + d.role;
    }).join("\n");
    if (confirm("📊 ACTIEVE TOESTELLEN (" + recente.length + ")\n--------------------\n" + (regels || "Geen actieve toestellen.") + "\n\nOK = Lijst wissen | Annuleren = Sluiten") && recente.length > 0) {
      await fetch(FIREBASE_DB_URL + "/activeDevices.json", { method: "DELETE" });
      await registerDeviceActivity();
      alert("✅ Toestellenlijst gewist!");
    }
  } catch (e) { alert("⚠️ Fout: " + e.message); }
}

setInterval(async function () {
  if (document.hidden || isPullingFromCloud || !navigator.onLine || !state.teamProfiles) return;
  var el = document.activeElement;
  if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT")) return;
  var prof = state.teamProfiles[state.activeTeamId];
  if (!prof || !prof.cloudSync || !prof.cloudSync.cloudId || (state.clock && state.clock.running)) return;
  try {
    var r = await fetch(FIREBASE_DB_URL + "/sharedTeams/" + prof.cloudSync.cloudId + "/meta/updatedAt.json?t=" + Date.now());
    var cloudTs = r.ok ? await r.json() : 0;
    if (cloudTs && cloudTs > (laatstGezieneCloudTijd[prof.cloudSync.cloudId] || prof.cloudSync.lastSync || 0)) {
      laatstGezieneCloudTijd[prof.cloudSync.cloudId] = cloudTs;
      await pullPloegUitCloud(false);
    }
  } catch (e) {}
}, 10000);
