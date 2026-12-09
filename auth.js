function heeftTijdelijkeTrainerRechten() {
  var exp = Number(localStorage.getItem("submanager_takeover_until") || 0);
  if (exp > Date.now()) return true;
  if (exp > 0) localStorage.removeItem("submanager_takeover_until");
  return false;
}

function getHuidigeRol() {
  if (localStorage.getItem("ksvo_submanager_unlocked") !== "true") return "locked";
  if (localStorage.getItem("submanager_admin_secret")) return "admin";
  if (heeftTijdelijkeTrainerRechten()) return "trainer";
  if (localStorage.getItem("submanager_is_trainer_device") === "true") return "trainer";
  return "delegate";
}

function isAdminDevice() { return getHuidigeRol() === "admin"; }
function isTrainerDevice() { var r = getHuidigeRol(); return r === "admin" || r === "trainer"; }
function isDemoSessie() { return localStorage.getItem("submanager_is_demo_user") === "true"; }
function getClubCode() { return (localStorage.getItem("ksvo_custom_team_pin") || STANDAARD_CLUB_CODE).trim().toUpperCase(); }
function getActieveTestCode() { return (localStorage.getItem("submanager_server_test_pin") || STANDAARD_TEST_CODE).trim().toUpperCase(); }

function unlockScreen() {
  var overlay = document.getElementById("pinOverlay");
  if (overlay) overlay.style.display = "none";
  var errEl = document.getElementById("pinError");
  if (errEl) errEl.textContent = "";
}

function lockKsvoApp() {
  localStorage.removeItem("ksvo_submanager_unlocked");
  localStorage.removeItem("submanager_is_trainer_device");
  localStorage.removeItem("submanager_admin_secret");
  localStorage.removeItem("submanager_is_demo_user");
  localStorage.removeItem("submanager_takeover_until");
  var field = document.getElementById("pinField");
  if (field) field.value = "";
  var overlay = document.getElementById("pinOverlay");
  if (overlay) overlay.style.display = "flex";
}

async function checkAdminFirebase(code) {
  try {
    var r = await fetch(FIREBASE_DB_URL + "/adminCheck/" + encodeURIComponent(code) + ".json?t=" + Date.now());
    return r.ok && (await r.json()) !== null;
  } catch (e) { return false; }
}

async function controleerEenmaligeDemoCode(code) {
  try {
    var url = FIREBASE_DB_URL + "/oneTimeDemos/" + encodeURIComponent(code) + ".json";
    var r = await fetch(url + "?t=" + Date.now());
    if (!r.ok) return false;
    var info = await r.json();
    if (!info) return false;
    var nu = Date.now(), kwartier = 15 * 60 * 1000;
    if (info.used === false) {
      var putRes = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ used: true, usedAt: nu }) });
      return putRes.ok;
    }
    return info.used === true && info.usedAt && (nu - info.usedAt) <= kwartier;
  } catch (e) { return false; }
}
function activeerSessieAlsTrainer(isDemo) {
  localStorage.setItem("ksvo_submanager_unlocked", "true");
  localStorage.setItem("submanager_is_trainer_device", "true");
  if (isDemo) localStorage.setItem("submanager_is_demo_user", "true");
  else localStorage.removeItem("submanager_is_demo_user");
  localStorage.setItem("ksvo_local_epoch", localStorage.getItem("ksvo_server_epoch") || "1");
  unlockScreen();
  if (typeof render === "function") render();
  if (typeof showHomeDashboard === "function") showHomeDashboard();
  if (typeof registerDeviceActivity === "function") registerDeviceActivity();
}

async function checkKsvoPin() {
  var field = document.getElementById("pinField"), btn = document.getElementById("pinUnlockBtn"), errEl = document.getElementById("pinError");
  var exactVal = field ? field.value.trim() : "", upperVal = exactVal.toUpperCase();
  if (!exactVal) return;
  if (errEl) errEl.textContent = "";
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Controleren..."; }

  localStorage.removeItem("submanager_admin_secret");
  localStorage.removeItem("submanager_is_trainer_device");
  localStorage.removeItem("submanager_is_demo_user");
  localStorage.removeItem("submanager_takeover_until");

  try {
    if (upperVal.indexOf("ONCE-") === 0) {
      if (await controleerEenmaligeDemoCode(upperVal)) { activeerSessieAlsTrainer(true); return; }
      if (errEl) errEl.textContent = "⛔ Deze eenmalige testcode is al gebruikt.";
      return;
    }

    await syncTestCodeMetFirebase();
    var testCode = getActieveTestCode();
    if (testCode && testCode !== "UIT" && upperVal === testCode) { activeerSessieAlsTrainer(true); return; }

    if (await checkAdminFirebase(exactVal)) {
      localStorage.setItem("ksvo_submanager_unlocked", "true");
      localStorage.setItem("submanager_is_trainer_device", "true");
      localStorage.setItem("submanager_admin_secret", exactVal);
      localStorage.setItem("ksvo_local_epoch", localStorage.getItem("ksvo_server_epoch") || "1");
      unlockScreen();
      if (typeof pullAdminVault === "function") await pullAdminVault(true, false);
      if (typeof render === "function") render();
      if (typeof registerDeviceActivity === "function") registerDeviceActivity();
      return;
    }

    if (upperVal === getClubCode()) { activeerSessieAlsTrainer(false); return; }

    var idxResp = await fetch(FIREBASE_DB_URL + "/codeIndex/" + encodeURIComponent(upperVal) + ".json?t=" + Date.now());
    if (idxResp.ok) {
      var idxInfo = await idxResp.json();
      if (idxInfo && idxInfo.cloudId) {
        var teamResp = await fetch(FIREBASE_DB_URL + "/sharedTeams/" + idxInfo.cloudId + ".json?t=" + Date.now());
        var cloudTeam = teamResp.ok ? await teamResp.json() : null;
        if (cloudTeam && cloudTeam.data) {
          var isAf = upperVal.indexOf("AF-") === 0 || idxInfo.role !== "trainer";
          localStorage.setItem("ksvo_submanager_unlocked", "true");
          localStorage.setItem("ksvo_local_epoch", localStorage.getItem("ksvo_server_epoch") || "1");
          if (!isAf) localStorage.setItem("submanager_is_trainer_device", "true");

          state.teamProfiles = {};
          var targetId = "team_" + Date.now();
          var payload = JSON.parse(JSON.stringify(cloudTeam.data));
          payload.cloudSync = { cloudId: idxInfo.cloudId, role: isAf ? "delegate" : "trainer", trainerCode: cloudTeam.meta.trainerCode, delegateCode: cloudTeam.meta.delegateCode, lastSync: Date.now() };
          state.teamProfiles[targetId] = payload;
          loadProfileIntoState(targetId);
          if (typeof haalAlleGekoppeldePloegenOp === "function") await haalAlleGekoppeldePloegenOp();
          save(true); unlockScreen();
          if (typeof render === "function") render();
          if (typeof registerDeviceActivity === "function") registerDeviceActivity();
          return;
        }
      }
    }
  } catch (e) {} finally {
    if (btn) { btn.disabled = false; btn.textContent = "Ontgrendelen"; }
  }
  if (errEl) errEl.textContent = "Ongeldige code. Let op hoofdletters en kleine letters.";
  if (field) field.value = "";
}

async function syncTestCodeMetFirebase() {
  try {
    var r = await fetch(FIREBASE_DB_URL + "/testPin.json?t=" + Date.now());
    if (r.ok) {
      var val = await r.json();
      localStorage.setItem("submanager_server_test_pin", val ? String(val).trim().toUpperCase() : "UIT");
    }
  } catch (e) {}
}

async function checkSessionValidity() {
  try {
    var [rPin, rEpoch] = await Promise.all([
      fetch(FIREBASE_DB_URL + "/teamPin.json?t=" + Date.now()),
      fetch(FIREBASE_DB_URL + "/sessionEpoch.json?t=" + Date.now())
    ]);
    if (rPin.ok) { var p = await rPin.json(); if (p) localStorage.setItem("ksvo_custom_team_pin", String(p).toUpperCase()); }
    if (rEpoch.ok) {
      var ep = await rEpoch.json();
      if (ep) {
        var sStr = String(ep);
        localStorage.setItem("ksvo_server_epoch", sStr);
        var lStr = localStorage.getItem("ksvo_local_epoch");
        if (lStr && lStr !== sStr) {
          localStorage.setItem("ksvo_local_epoch", sStr); lockKsvoApp();
          var errEl = document.getElementById("pinError");
          if (errEl) errEl.textContent = "Je bent uitgelogd door de beheerder. Voer opnieuw je code in.";
        } else if (!lStr) { localStorage.setItem("ksvo_local_epoch", sStr); }
      }
    }
  } catch (e) {}
}

async function changeCustomPin() {
  var adminCheck = prompt("Voer jouw persoonlijke Admin-code in (hoofdlettergevoelig):");
  if (!adminCheck || !(await checkAdminFirebase(adminCheck.trim()))) { alert("⛔ Toegang geweigerd."); return; }
  var nieuw = prompt("Nieuwe algemene clubcode (4 t/m 12 letters/cijfers):");
  if (!nieuw) return;
  nieuw = nieuw.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(nieuw)) { alert("Gebruik 4 tot 12 letters en/of cijfers."); return; }
  var nieuwEpoch = String(Date.now());
  try {
    await fetch(FIREBASE_DB_URL + "/teamPin.json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(nieuw) });
    await fetch(FIREBASE_DB_URL + "/sessionEpoch.json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(nieuwEpoch) });
    localStorage.setItem("ksvo_custom_team_pin", nieuw); localStorage.setItem("ksvo_server_epoch", nieuwEpoch); localStorage.setItem("ksvo_local_epoch", nieuwEpoch);
    alert("✅ Clubcode gewijzigd naar: " + nieuw + "\nAlle andere toestellen zijn nu uitgelogd.");
  } catch (e) { alert("⚠️ Verbindingsfout."); }
}

async function forceLogoutAllDevices() {
  var adminCheck = prompt("🚨 Voer jouw persoonlijke Admin-code in om ALLE andere toestellen uit te loggen:");
  if (!adminCheck || !(await checkAdminFirebase(adminCheck.trim()))) { alert("⛔ Toegang geweigerd."); return; }
  var nieuwEpoch = String(Date.now());
  try {
    await fetch(FIREBASE_DB_URL + "/sessionEpoch.json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(nieuwEpoch) });
    localStorage.setItem("ksvo_server_epoch", nieuwEpoch); localStorage.setItem("ksvo_local_epoch", nieuwEpoch);
    alert("🚨 Gelukt! Alle andere toestellen zijn nu direct uitgelogd.");
  } catch (e) { alert("⚠️ Verbindingsfout."); }
}

async function controleerAutoLoginLinks() {
  var hash = window.location.hash || "";
  if (!hash) return;
  var field = document.getElementById("pinField");

  if (hash.indexOf("#demo=") === 0 || hash.indexOf("#club=") === 0 || hash.indexOf("#team=") === 0) {
    var code = decodeURIComponent(hash.split("=")[1] || "").trim().toUpperCase();
    history.replaceState(null, "", window.location.pathname + window.location.search);
    if (field && code) { field.value = code; await checkKsvoPin(); }
    return;
  }

  if (hash.indexOf("#takeover=") === 0) {
    var afCode = decodeURIComponent(hash.replace("#takeover=", "")).trim().toUpperCase();
    history.replaceState(null, "", window.location.pathname + window.location.search);
    if (field && afCode) {
      field.value = afCode; await checkKsvoPin();
      var prof = state.teamProfiles && state.teamProfiles[state.activeTeamId];
      if (prof && prof.cloudSync) {
        var r = await fetch(FIREBASE_DB_URL + "/sharedTeams/" + prof.cloudSync.cloudId + "/meta/takeoverUntil.json?t=" + Date.now());
        var exp = r.ok ? Number(await r.json()) : 0;
        if (exp > Date.now()) {
          localStorage.setItem("submanager_takeover_until", String(exp));
          if (typeof render === "function") render();
          alert("🔓 Je hebt tijdelijk trainer-toegang voor " + prof.name + " tot " + new Date(exp).toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" }) + ".");
        } else { alert("⛔ Deze tijdelijke overnamelink is verlopen of ingetrokken."); }
      }
    }
  }
}

function openWhatsappTekst(tekst) {
  window.open(["https://", "api.whatsapp", ".com/send?text="].join("") + encodeURIComponent(tekst), "_blank");
}

function deelClubLinkAlsAdmin() {
  if (!isAdminDevice()) return;
  var baseUrl = window.location.href.split("#")[0].split("?")[0];
  openWhatsappTekst("⚽ *Submanager — Toegang voor trainers van onze club*\n\nTik op deze link om te starten:\n👉 " + baseUrl + "#club=" + encodeURIComponent(getClubCode()));
}

async function deelEenmaligeTestLinkAlsAdmin() {
  if (!isAdminDevice()) return;
  var uniekeCode = "ONCE-" + Math.random().toString(36).substring(2, 6).toUpperCase() + Math.floor(10 + Math.random() * 89);
  try {
    var res = await fetch(FIREBASE_DB_URL + "/oneTimeDemos/" + encodeURIComponent(uniekeCode) + ".json", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ used: false, createdAt: Date.now() })
    });
    if (!res.ok) throw new Error("Firebase weigerde opslag.");
    var baseUrl = window.location.href.split("#")[0].split("?")[0];
    openWhatsappTekst("⚽ *Submanager — Persoonlijke testlink (1 persoon)*\n\n👉 " + baseUrl + "#demo=" + encodeURIComponent(uniekeCode) + "\n\n🔑 Jouw eenmalige code (indien gevraagd): *" + uniekeCode + "*");
  } catch (e) { alert("⚠️ Fout: " + e.message); }
}

function deelEnkelTrainerLink() {
  var prof = state.teamProfiles && state.teamProfiles[state.activeTeamId];
  if (!prof || !prof.cloudSync) return;
  var baseUrl = window.location.href.split("#")[0].split("?")[0], code = prof.cloudSync.trainerCode;
  openWhatsappTekst("⚽ *Submanager — " + prof.name + " (Mede-trainer)*\n\n👑 " + baseUrl + "#team=" + encodeURIComponent(code) + "\n🔑 Code: *" + code + "*");
}

function deelEnkelAfgevaardigdeLink() {
  var prof = state.teamProfiles && state.teamProfiles[state.activeTeamId];
  if (!prof || !prof.cloudSync) return;
  var baseUrl = window.location.href.split("#")[0].split("?")[0], code = prof.cloudSync.delegateCode;
  openWhatsappTekst("⚽ *Submanager — " + prof.name + " (Afgevaardigde)*\n\n⏱️ " + baseUrl + "#team=" + encodeURIComponent(code) + "\n🔑 Code: *" + code + "*");
}
