/* Shared deposit cloud: admin UPI/QR + user payment screenshots */
(function () {
  var CFG = {
    apiKey: "AIzaSyB5mwUuM2MFDZQfcviMqCgehmJfQ_BYMnA",
    authDomain: "moong-4b67e.firebaseapp.com",
    projectId: "moong-4b67e",
    storageBucket: "moong-4b67e.firebasestorage.app",
    messagingSenderId: "334595220462",
    appId: "1:334595220462:web:0969009742e5c08d72a4ff"
  };
  function db() {
    if (!window.firebase || !firebase.firestore) return null;
    try {
      if (!firebase.apps.length) firebase.initializeApp(CFG);
      return firebase.firestore();
    } catch (e) { return null; }
  }
  function savePay(p) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka").doc("pay").set({
      upi: (p && p.upi) || "",
      name: (p && p.name) || "",
      qr: (p && p.qr) || "",
      updated: Date.now()
    }, { merge: true });
  }
  function loadPay() {
    var f = db();
    if (!f) return Promise.resolve(null);
    return f.collection("ludosikka").doc("pay").get().then(function (s) {
      return s.exists ? s.data() : null;
    });
  }
  function addDeposit(rec) {
    var f = db();
    if (!f || !rec || !rec.id) return Promise.reject("bad");
    var id = String(rec.id);
    var proof = rec.proof || "";
    var main = {
      id: rec.id,
      phone: rec.phone || "",
      name: rec.name || "",
      amount: rec.amount || 0,
      status: rec.status || "pending",
      time: rec.time || new Date().toISOString(),
      upi: rec.upi || "",
      hasProof: !!proof
    };
    if (proof && proof.length < 900000) {
      main.proof = proof;
      return f.collection("ludosikka_deposits").doc(id).set(main);
    }
    return f.collection("ludosikka_deposits").doc(id).set(main).then(function () {
      if (!proof) return;
      return f.collection("ludosikka_deposit_proofs").doc(id).set({
        id: id,
        proof: proof,
        phone: rec.phone || "",
        time: rec.time || ""
      });
    });
  }
  function listDeposits() {
    var f = db();
    if (!f) return Promise.resolve([]);
    return f.collection("ludosikka_deposits").limit(50).get().then(function (qs) {
      var rows = [];
      qs.forEach(function (d) { rows.push(d.data()); });
      var need = rows.filter(function (r) { return r && r.hasProof && !r.proof; }).map(function (r) { return String(r.id); });
      if (!need.length) {
        rows.sort(function (a, b) { return (b.time || "").localeCompare(a.time || ""); });
        return rows;
      }
      return Promise.all(need.map(function (id) {
        return f.collection("ludosikka_deposit_proofs").doc(id).get().then(function (s) {
          return s.exists ? { id: id, proof: (s.data() || {}).proof } : null;
        }).catch(function () { return null; });
      })).then(function (proofs) {
        var map = {};
        proofs.forEach(function (p) { if (p && p.id) map[p.id] = p.proof; });
        rows.forEach(function (r) {
          if (r && !r.proof && map[String(r.id)]) r.proof = map[String(r.id)];
        });
        rows.sort(function (a, b) { return (b.time || "").localeCompare(a.time || ""); });
        return rows;
      });
    });
  }
  function setStatus(id, status) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka_deposits").doc(String(id)).set({ status: status }, { merge: true });
  }
  function addWithdraw(rec) {
    var f = db();
    if (!f || !rec || !rec.id) return Promise.reject("bad");
    return f.collection("ludosikka_withdrawals").doc(String(rec.id)).set({
      id: rec.id, phone: rec.phone || "", name: rec.name || "",
      amount: rec.amount || 0, status: rec.status || "pending",
      time: rec.time || new Date().toISOString(), upi: rec.upi || ""
    });
  }
  function listWithdrawals() {
    var f = db();
    if (!f) return Promise.resolve([]);
    return f.collection("ludosikka_withdrawals").limit(50).get().then(function (qs) {
      var rows = [];
      qs.forEach(function (d) { rows.push(d.data()); });
      rows.sort(function (a, b) { return (b.time || "").localeCompare(a.time || ""); });
      return rows;
    });
  }
  function setWithdrawStatus(id, status) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka_withdrawals").doc(String(id)).set({ status: status }, { merge: true });
  }
  function saveSupport(s) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka").doc("support").set({ whatsapp: (s && s.whatsapp) || "", updated: Date.now() }, { merge: true });
  }
  function loadSupport() {
    var f = db();
    if (!f) return Promise.resolve(null);
    return f.collection("ludosikka").doc("support").get().then(function (s) { return s.exists ? s.data() : null; });
  }
  function saveGameSettings(s) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka").doc("game_settings").set({ mode: (s && s.mode) || "fair", updated: Date.now() }, { merge: true });
  }
  function loadGameSettings() {
    var f = db();
    if (!f) return Promise.resolve(null);
    return f.collection("ludosikka").doc("game_settings").get().then(function (s) { return s.exists ? s.data() : null; });
  }
  window.LSCloud = {
    addDeposit: addDeposit, listDeposits: listDeposits, setStatus: setStatus,
    addWithdraw: addWithdraw, listWithdrawals: listWithdrawals, setWithdrawStatus: setWithdrawStatus,
    savePay: savePay, loadPay: loadPay, saveSupport: saveSupport, loadSupport: loadSupport,
    saveGameSettings: saveGameSettings, loadGameSettings: loadGameSettings
  };
  function mergeLocalCloud(key, cloudRows) {
    var local = [];
    try { local = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) {}
    if (!Array.isArray(local)) local = [];
    if (!Array.isArray(cloudRows)) cloudRows = [];
    var m = {};
    local.concat(cloudRows).forEach(function (it) {
      if (!it) return;
      var k = it.id || (String(it.phone) + "_" + String(it.amount) + "_" + String(it.time || ""));
      if (!m[k]) m[k] = it;
      else {
        if (it.proof && !m[k].proof) m[k].proof = it.proof;
        if (it.hasProof) m[k].hasProof = true;
        if (it.status && m[k].status === "pending" && it.status !== "pending") m[k].status = it.status;
      }
    });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) {
      return String(b.time || "").localeCompare(String(a.time || ""));
    });
  }
  function hookAdmin() {
    var tries = 0;
    function pull() {
      tries++;
      Promise.all([listDeposits(), listWithdrawals(), loadPay()]).then(function (res) {
        var deps = mergeLocalCloud("joker_deposits", res[0] || []);
        var wds = mergeLocalCloud("joker_withdrawals", res[1] || []);
        var pay = res[2];
        try {
          localStorage.setItem("joker_deposits", JSON.stringify(deps));
          localStorage.setItem("ludosikka_deposits", JSON.stringify(deps));
          localStorage.setItem("joker_withdrawals", JSON.stringify(wds));
          localStorage.setItem("ludosikka_withdrawals", JSON.stringify(wds));
          if (pay) {
            localStorage.setItem("ls_payment", JSON.stringify(pay));
            localStorage.setItem("joker_pay", JSON.stringify(pay));
          }
        } catch (e) {}
        if (typeof window.renderMoney === "function") window.renderMoney();
        if (typeof window.loadPay === "function") window.loadPay();
      }).catch(function () {
        if (tries < 5) setTimeout(pull, 1500);
      });
    }
    pull();
    setInterval(pull, 8000);
  }
  function boot() {
    if (document.getElementById("deps")) hookAdmin();
    loadGameSettings().then(function (s) {
      if (s) try { localStorage.setItem("ls_game_settings", JSON.stringify(s)); } catch (e) {}
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
