/* Shared deposit/withdraw cloud + game settings */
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
  function fail(e) {
    var m = (e && e.message) ? e.message : "Cloud error";
    if (/permission/i.test(m)) {
      m = "Firebase permission band hai. Console > Firestore rules me ludosikka_* allow karo.";
    }
    return m;
  }
  function savePay(pay) {
    var f = db();
    if (!f) return Promise.reject(new Error("Firebase load nahi hua"));
    return f.collection("ludosikka").doc("pay").set({
      upi: pay.upi || "", name: pay.name || "", qr: pay.qr || "", updated: new Date().toISOString()
    }).catch(function (e) { throw new Error(fail(e)); });
  }
  function loadPay() {
    var f = db();
    if (!f) return Promise.resolve(null);
    return f.collection("ludosikka").doc("pay").get().then(function (s) {
      return s.exists ? (s.data() || {}) : null;
    }).catch(function () { return null; });
  }
  function addDeposit(rec) {
    var f = db();
    if (!f) return Promise.reject(new Error("Firebase load nahi hua"));
    return f.collection("ludosikka_deposits").doc(rec.id).set(rec)
      .catch(function (e) { throw new Error(fail(e)); });
  }
  function listDeposits() {
    var f = db();
    if (!f) return Promise.resolve([]);
    return f.collection("ludosikka_deposits").limit(40).get().then(function (qs) {
      var rows = [];
      qs.forEach(function (d) { var x = d.data() || {}; x.id = x.id || d.id; rows.push(x); });
      rows.sort(function (a, b) { return String(b.time || "").localeCompare(String(a.time || "")); });
      return rows;
    }).catch(function () { return []; });
  }
  function setStatus(id, status) {
    var f = db();
    if (!f) return Promise.reject(new Error("Firebase load nahi hua"));
    return f.collection("ludosikka_deposits").doc(id).set({ status: status }, { merge: true })
      .catch(function (e) { throw new Error(fail(e)); });
  }
  function addWithdraw(rec) {
    var f = db();
    if (!f) return Promise.reject(new Error("Firebase load nahi hua"));
    return f.collection("ludosikka_withdrawals").doc(rec.id).set(rec)
      .catch(function (e) { throw new Error(fail(e)); });
  }
  function listWithdrawals() {
    var f = db();
    if (!f) return Promise.resolve([]);
    return f.collection("ludosikka_withdrawals").limit(50).get().then(function (qs) {
      var rows = [];
      qs.forEach(function (d) { var x = d.data() || {}; x.id = x.id || d.id; rows.push(x); });
      rows.sort(function (a, b) { return String(b.time || "").localeCompare(String(a.time || "")); });
      return rows;
    }).catch(function () { return []; });
  }
  function setWithdrawStatus(id, status) {
    var f = db();
    if (!f) return Promise.reject(new Error("Firebase load nahi hua"));
    return f.collection("ludosikka_withdrawals").doc(id).set({ status: status }, { merge: true })
      .catch(function (e) { throw new Error(fail(e)); });
  }
  function saveSupport(s) {
    var f = db();
    if (!f) return Promise.reject(new Error("Firebase load nahi hua"));
    return f.collection("ludosikka").doc("support").set({
      wa: s.wa || "", name: s.name || "", msg: s.msg || "", updated: new Date().toISOString()
    }).catch(function (e) { throw new Error(fail(e)); });
  }
  function loadSupport() {
    var f = db();
    if (!f) return Promise.resolve(null);
    return f.collection("ludosikka").doc("support").get().then(function (s) {
      return s.exists ? (s.data() || {}) : null;
    }).catch(function () { return null; });
  }
  function saveGameSettings(s) {
    var f = db();
    if (!f) return Promise.reject(new Error("Firebase load nahi hua"));
    return f.collection("ludosikka").doc("game_settings").set({
      mode: s.mode || "fair",
      signupBonus: Number(s.signupBonus) || 0,
      updated: new Date().toISOString()
    }).catch(function (e) { throw new Error(fail(e)); });
  }
  function loadGameSettings() {
    var f = db();
    if (!f) return Promise.resolve(null);
    return f.collection("ludosikka").doc("game_settings").get().then(function (s) {
      return s.exists ? (s.data() || {}) : null;
    }).catch(function () { return null; });
  }
  window.LSCloud = {
    savePay: savePay, loadPay: loadPay,
    addDeposit: addDeposit, listDeposits: listDeposits, setStatus: setStatus,
    addWithdraw: addWithdraw, listWithdrawals: listWithdrawals, setWithdrawStatus: setWithdrawStatus,
    saveSupport: saveSupport, loadSupport: loadSupport,
    saveGameSettings: saveGameSettings, loadGameSettings: loadGameSettings
  };

  function paintPayBox(pay) {
    var box = document.getElementById("payBox");
    if (!box) return;
    if (!pay || (!pay.upi && !pay.qr)) {
      box.innerHTML = '<p style="color:#fbbf24;font-size:13px">Admin ne UPI / QR set nahi kiya.</p>';
      return;
    }
    var html = "";
    if (pay.qr) html += '<img src="' + pay.qr + '" alt="QR" style="width:180px;height:180px;object-fit:contain;background:#fff;border-radius:12px;margin-bottom:8px">';
    html += '<div style="font-size:14px"><b>' + (pay.name || "") + "</b><br>" + (pay.upi || "") + "</div>";
    box.innerHTML = html;
  }

  function hookUser() {
    if (typeof openDeposit !== "function") return;
    var origOpen = openDeposit;
    window.openDeposit = function () {
      origOpen();
      var box = document.getElementById("payBox");
      if (box) box.innerHTML = '<p style="color:#94a3b8;font-size:13px">UPI / QR load...</p>';
      loadPay().then(function (pay) {
        if (pay && (pay.upi || pay.qr)) {
          try { localStorage.setItem("joker_pay", JSON.stringify({ upi: pay.upi || "", name: pay.name || "", qr: pay.qr || "" })); } catch (e) {}
          paintPayBox(pay);
        } else paintPayBox(null);
      });
    };
  }

  function hookWithdraw() {
    if (typeof window.doWithdraw !== "function") return;
    window.doWithdraw = function () {
      var user = null;
      try { user = JSON.parse(localStorage.getItem("joker_user")); } catch (e) {}
      if (!user) return;
      var amt = parseInt((document.getElementById("wdAmount") || {}).value, 10) || 0;
      var upi = ((document.getElementById("wdUpi") || {}).value || "").trim();
      var acc = ((document.getElementById("wdName") || {}).value || "").trim();
      var chips = Number(user.chips) || 0;
      var bonus = 0;
      try {
        var users = JSON.parse(localStorage.getItem("joker_users") || "{}");
        if (users[user.phone]) bonus = Number(users[user.phone].bonus) || 0;
      } catch (e) {}
      var maxW = Math.max(0, chips - bonus);
      if (amt < 50) { alert("Minimum 50 chips"); return; }
      if (amt > maxW) { alert("Sirf " + maxW + " withdraw ho sakte hain. Bonus withdraw nahi hota."); return; }
      if (!upi || !acc) { alert("UPI aur name daalo"); return; }
      var rec = {
        id: "w" + Date.now(),
        phone: user.phone,
        name: user.name || "Player",
        amount: amt,
        upi: upi,
        accountName: acc,
        status: "pending",
        time: new Date().toISOString()
      };
      var list = [];
      try { list = JSON.parse(localStorage.getItem("joker_withdrawals") || "[]"); } catch (e) {}
      list.unshift(rec);
      localStorage.setItem("joker_withdrawals", JSON.stringify(list));
      try {
        var users = JSON.parse(localStorage.getItem("joker_users") || "{}");
        if (users[user.phone]) {
          users[user.phone].chips = Math.max(0, (Number(users[user.phone].chips) || 0) - amt);
          localStorage.setItem("joker_users", JSON.stringify(users));
          user.chips = users[user.phone].chips;
          localStorage.setItem("joker_user", JSON.stringify(user));
          var el = document.getElementById("userChips");
          if (el) el.textContent = user.chips;
        }
      } catch (e) {}
      function doneMsg() {
        if (typeof closeModal === "function") closeModal("modalWithdraw");
        alert("Withdraw request admin ke paas chali gayi.");
      }
      if (window.LSCloud && LSCloud.addWithdraw) {
        LSCloud.addWithdraw(rec).then(doneMsg).catch(function (e) {
          alert("Local save. Cloud: " + (e.message || "fail"));
          doneMsg();
        });
      } else doneMsg();
    };
  }

  function hookAdmin() {
    if (!document.getElementById("deps")) return;
    loadPay().then(function (pay) {
      if (!pay) return;
      try { localStorage.setItem("joker_pay", JSON.stringify({ upi: pay.upi || "", name: pay.name || "", qr: pay.qr || "" })); } catch (e) {}
      var u = document.getElementById("upi"); if (u && pay.upi) u.value = pay.upi;
      var n = document.getElementById("payName"); if (n && pay.name) n.value = pay.name;
      var img = document.getElementById("qrPrev");
      if (img && pay.qr) { img.src = pay.qr; img.classList.remove("hide"); }
    });
    if (typeof window.approveDep === "function") {
      var od = window.approveDep, rd = window.rejectDep;
      window.approveDep = function (d) {
        if (d && d.id) setStatus(d.id, "approved").catch(function () {});
        try { od(d); } catch (e) {}
      };
      window.rejectDep = function (d) {
        if (d && d.id) setStatus(d.id, "rejected").catch(function () {});
        try { rd(d); } catch (e) {}
      };
    }
    if (typeof window.approveWd === "function") {
      var ow = window.approveWd, rw = window.rejectWd;
      window.approveWd = function (d) {
        if (d && d.id) setWithdrawStatus(d.id, "approved").catch(function () {});
        try { ow(d); } catch (e) {}
      };
      window.rejectWd = function (d) {
        if (d && d.id) setWithdrawStatus(d.id, "rejected").catch(function () {});
        try { rw(d); } catch (e) {}
      };
    }
    if (typeof renderMoney === "function") {
      var origRender = renderMoney;
      window.renderMoney = function () {
        Promise.all([listDeposits(), listWithdrawals()]).then(function (arr) {
          if (arr[0] && arr[0].length) try { localStorage.setItem("joker_deposits", JSON.stringify(arr[0])); } catch (e) {}
          if (arr[1] && arr[1].length) try { localStorage.setItem("joker_withdrawals", JSON.stringify(arr[1])); } catch (e) {}
          origRender();
        });
      };
      renderMoney();
      setInterval(renderMoney, 10000);
    }
  }

  function boot() {
    if (document.getElementById("payBox")) hookUser();
    hookWithdraw();
    if (document.getElementById("deps")) hookAdmin();
    loadGameSettings().then(function (s) {
      if (s) try { localStorage.setItem("ls_game_settings", JSON.stringify(s)); } catch (e) {}
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
