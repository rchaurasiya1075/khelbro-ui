/* Deposit/withdraw cloud + proof images + 15-day auto purge */
(function () {
  var CFG = {
    apiKey: "AIzaSyB5mwUuM2MFDZQfcviMqCgehmJfQ_BYMnA",
    authDomain: "moong-4b67e.firebaseapp.com",
    projectId: "moong-4b67e",
    storageBucket: "moong-4b67e.firebasestorage.app",
    messagingSenderId: "334595220462",
    appId: "1:334595220462:web:0969009742e5c08d72a4ff"
  };
  var KEEP_MS = 15 * 24 * 60 * 60 * 1000;
  function db() {
    if (!window.firebase || !firebase.firestore) return null;
    try {
      if (!firebase.apps.length) firebase.initializeApp(CFG);
      return firebase.firestore();
    } catch (e) { return null; }
  }
  function ageMs(t) {
    var n = Date.parse(t);
    if (!isFinite(n)) n = Number(t) || 0;
    return n;
  }
  function isOld(t) {
    var n = ageMs(t);
    if (!n) return false;
    return (Date.now() - n) > KEEP_MS;
  }
  function purgeOldCloud() {
    var f = db();
    if (!f) return Promise.resolve(0);
    var deleted = 0;
    function killCol(name) {
      return f.collection(name).limit(80).get().then(function (qs) {
        var jobs = [];
        qs.forEach(function (doc) {
          var data = doc.data() || {};
          if (isOld(data.time)) {
            jobs.push(doc.ref.delete().then(function () { deleted++; }));
          }
        });
        return Promise.all(jobs);
      }).catch(function () {});
    }
    return Promise.all([
      killCol("ludosikka_deposits"),
      killCol("ludosikka_deposit_proofs"),
      killCol("ludosikka_withdrawals")
    ]).then(function () { return deleted; });
  }
  function purgeOldLocal() {
    function clean(key) {
      var list = [];
      try { list = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) {}
      if (!Array.isArray(list)) list = [];
      list = list.filter(function (it) { return it && !isOld(it.time); });
      try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
      return list;
    }
    clean("joker_deposits");
    clean("ludosikka_deposits");
    clean("joker_withdrawals");
    clean("ludosikka_withdrawals");
  }
  function savePay(p) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka").doc("pay").set({
      upi: (p && p.upi) || "", name: (p && p.name) || "", qr: (p && p.qr) || "",
      supportEmail: (p && p.supportEmail) || "", supportPhone: (p && p.supportPhone) || "",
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
      phone: String(rec.phone || ""),
      name: String(rec.name || ""),
      amount: Number(rec.amount) || 0,
      status: rec.status || "pending",
      time: rec.time || new Date().toISOString(),
      upi: String(rec.upi || ""),
      hasProof: !!proof
    };
    return f.collection("ludosikka_deposits").doc(id).set(main).then(function () {
      if (!proof) return main;
      return f.collection("ludosikka_deposit_proofs").doc(id).set({
        id: id, proof: proof, phone: main.phone, time: main.time
      }).then(function () { return main; });
    });
  }
  function fetchProof(id) {
    var f = db();
    if (!f) return Promise.resolve("");
    return f.collection("ludosikka_deposit_proofs").doc(String(id)).get().then(function (s) {
      if (!s.exists) return "";
      return (s.data() || {}).proof || "";
    }).catch(function () { return ""; });
  }
  function listDeposits() {
    var f = db();
    if (!f) return Promise.resolve([]);
    return f.collection("ludosikka_deposits").limit(80).get().then(function (qs) {
      var rows = [];
      qs.forEach(function (d) {
        var data = d.data() || {};
        if (!data.id) data.id = d.id;
        if (!isOld(data.time)) rows.push(data);
      });
      return Promise.all(rows.map(function (r) {
        if (r.proof) return r;
        return fetchProof(r.id).then(function (p) {
          if (p) { r.proof = p; r.hasProof = true; }
          return r;
        });
      })).then(function (withProof) {
        withProof.sort(function (a, b) {
          return String(b.time || "").localeCompare(String(a.time || ""));
        });
        return withProof;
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
      id: rec.id, phone: String(rec.phone || ""), name: String(rec.name || ""),
      amount: Number(rec.amount) || 0, status: rec.status || "pending",
      time: rec.time || new Date().toISOString(), upi: String(rec.upi || "")
    });
  }
  function listWithdrawals() {
    var f = db();
    if (!f) return Promise.resolve([]);
    return f.collection("ludosikka_withdrawals").limit(80).get().then(function (qs) {
      var rows = [];
      qs.forEach(function (d) {
        var data = d.data() || {};
        if (!data.id) data.id = d.id;
        if (!isOld(data.time)) rows.push(data);
      });
      rows.sort(function (a, b) {
        return String(b.time || "").localeCompare(String(a.time || ""));
      });
      return rows;
    });
  }
  function setWithdrawStatus(id, status) {
    var f = db();
    if (!f) return Promise.reject("no db");
    return f.collection("ludosikka_withdrawals").doc(String(id)).set({ status: status }, { merge: true });
  }
  window.LSCloud = {
    addDeposit: addDeposit, listDeposits: listDeposits, setStatus: setStatus, fetchProof: fetchProof,
    addWithdraw: addWithdraw, listWithdrawals: listWithdrawals, setWithdrawStatus: setWithdrawStatus,
    savePay: savePay, loadPay: loadPay, purgeOld: purgeOldCloud
  };
  function mergeArr(local, cloud) {
    if (!Array.isArray(local)) local = [];
    if (!Array.isArray(cloud)) cloud = [];
    var m = {};
    local.concat(cloud).forEach(function (it) {
      if (!it) return;
      if (isOld(it.time)) return;
      var k = String(it.id || (String(it.phone) + "_" + String(it.amount) + "_" + String(it.time || "")));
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
  function pullAdmin() {
    if (!document.getElementById("deps")) return;
    purgeOldLocal();
    purgeOldCloud().then(function () {
      return Promise.all([listDeposits(), listWithdrawals(), loadPay()]);
    }).then(function (res) {
      var localD = []; try { localD = JSON.parse(localStorage.getItem("joker_deposits") || "[]"); } catch (e) {}
      var localW = []; try { localW = JSON.parse(localStorage.getItem("joker_withdrawals") || "[]"); } catch (e) {}
      var deps = mergeArr(localD, res[0] || []);
      var wds = mergeArr(localW, res[1] || []);
      try {
        localStorage.setItem("joker_deposits", JSON.stringify(deps));
        localStorage.setItem("ludosikka_deposits", JSON.stringify(deps));
        localStorage.setItem("joker_withdrawals", JSON.stringify(wds));
        localStorage.setItem("ludosikka_withdrawals", JSON.stringify(wds));
        if (res[2]) {
          localStorage.setItem("ls_payment", JSON.stringify(res[2]));
          localStorage.setItem("joker_pay", JSON.stringify(res[2]));
        }
      } catch (e) {}
      if (typeof window.renderMoney === "function") window.renderMoney();
      if (typeof window.loadPay === "function") window.loadPay();
    }).catch(function () {});
  }
  function boot() {
    if (document.getElementById("deps")) {
      pullAdmin();
      setInterval(pullAdmin, 6000);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
