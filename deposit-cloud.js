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
    return f.collection("ludosikka_deposits").doc(String(rec.id)).set(rec);
  }
  function listDeposits() {
    var f = db();
    if (!f) return Promise.resolve([]);
    return f.collection("ludosikka_deposits").limit(40).get().then(function (qs) {
      var rows = [];
      qs.forEach(function (d) { rows.push(d.data()); });
      rows.sort(function (a, b) { return (b.time || "").localeCompare(a.time || ""); });
      return rows;
    });
  }
  function setStatus(id, status) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka_deposits").doc(String(id)).set({ status: status }, { merge: true });
  }
  function saveSupport(s) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka").doc("support").set({
      whatsapp: (s && s.whatsapp) || "",
      updated: Date.now()
    }, { merge: true });
  }
  function loadSupport() {
    var f = db();
    if (!f) return Promise.resolve(null);
    return f.collection("ludosikka").doc("support").get().then(function (s) {
      return s.exists ? s.data() : null;
    });
  }
  function addWithdraw(rec) {
    var f = db();
    if (!f || !rec || !rec.id) return Promise.reject("bad");
    return f.collection("ludosikka_withdrawals").doc(String(rec.id)).set(rec);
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
  function saveGameSettings(s) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka").doc("game_settings").set({
      mode: (s && s.mode) || "fair",
      updated: Date.now()
    }, { merge: true });
  }
  function loadGameSettings() {
    var f = db();
    if (!f) return Promise.resolve(null);
    return f.collection("ludosikka").doc("game_settings").get().then(function (s) {
      return s.exists ? s.data() : null;
    });
  }
  window.LSCloud = {
    addDeposit: addDeposit, listDeposits: listDeposits, setStatus: setStatus,
    addWithdraw: addWithdraw, listWithdrawals: listWithdrawals, setWithdrawStatus: setWithdrawStatus,
    savePay: savePay, loadPay: loadPay, saveSupport: saveSupport, loadSupport: loadSupport,
    saveGameSettings: saveGameSettings, loadGameSettings: loadGameSettings
  };

  function hookAdmin() {
    var tries = 0;
    function pull() {
      tries++;
      Promise.all([listDeposits(), listWithdrawals(), loadPay()]).then(function (res) {
        var deps = res[0] || [], wds = res[1] || [], pay = res[2];
        if (deps && deps.length) try { localStorage.setItem("joker_deposits", JSON.stringify(deps)); localStorage.setItem("ludosikka_deposits", JSON.stringify(deps)); } catch (e) {}
        if (wds && wds.length) try { localStorage.setItem("joker_withdrawals", JSON.stringify(wds)); localStorage.setItem("ludosikka_withdrawals", JSON.stringify(wds)); } catch (e) {}
        if (pay) try { localStorage.setItem("ls_payment", JSON.stringify(pay)); localStorage.setItem("joker_pay", JSON.stringify(pay)); } catch (e) {}
        if (typeof window.renderMoney === "function") window.renderMoney();
        if (typeof window.loadPay === "function") window.loadPay();
      }).catch(function () {
        if (tries < 5) setTimeout(pull, 1500);
      });
    }
    pull();
    setInterval(pull, 12000);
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
