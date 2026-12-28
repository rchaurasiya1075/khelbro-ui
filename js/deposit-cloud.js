/* Shared deposit cloud: admin UPI/QR + user payment screenshots */
(function () {
  var CFG = {
    apiKey: "AIzaSyCYxGLxDk5sTe0ZEYmxtiAl5c9touUturU",
    authDomain: "koldihadurgapooja.firebaseapp.com",
    projectId: "koldihadurgapooja",
    storageBucket: "koldihadurgapooja.firebasestorage.app",
    messagingSenderId: "76552733422",
    appId: "1:76552733422:web:b1a1e6ab48dba4d4d6e9ff"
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
      m = "Firebase permission band hai. Console > Firestore rules me ludosikka read/write allow karo, phir dubara save karo.";
    }
    return m;
  }
  function savePay(pay) {
    var f = db();
    if (!f) return Promise.reject(new Error("Firebase load nahi hua"));
    return f.collection("ludosikka").doc("pay").set({
      upi: pay.upi || "",
      name: pay.name || "",
      qr: pay.qr || "",
      updated: new Date().toISOString()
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
  window.LSCloud = { savePay: savePay, loadPay: loadPay, addDeposit: addDeposit, listDeposits: listDeposits, setStatus: setStatus, saveSupport: saveSupport, loadSupport: loadSupport };

  function paintPayBox(pay) {
    var box = document.getElementById("payBox");
    if (!box) return;
    if (!pay || (!pay.upi && !pay.qr)) {
      box.innerHTML = '<p style="color:#fbbf24;font-size:13px">Admin ne UPI / QR set nahi kiya.</p>';
      return;
    }
    var html = "";
    if (pay.qr) html += '<img src="' + pay.qr + '" alt="QR" style="width:180px;height:180px;object-fit:contain;background:#fff;border-radius:12px;margin-bottom:8px">';
    html += '<div style="font-size:14px"><b>' + (pay.name || "") + "</b><br><span id=\"upiText\">" + (pay.upi || "") + "</span></div>";
    if (pay.upi) html += '<button type="button" id="copyUpi" style="margin-top:8px;background:#1f2937;color:#fff;border:1px solid #374151;border-radius:10px;padding:8px 12px;font-weight:700;cursor:pointer">Copy UPI</button>';
    box.innerHTML = html;
    var btn = document.getElementById("copyUpi");
    if (btn) btn.onclick = function () {
      var t = pay.upi || "";
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t);
      else { var i = document.createElement("input"); i.value = t; document.body.appendChild(i); i.select(); document.execCommand("copy"); i.remove(); }
      btn.textContent = "Copied";
    };
  }

  function hookUser() {
    if (typeof openDeposit !== "function" || typeof doDeposit !== "function") return;
    var origOpen = openDeposit;
    window.openDeposit = function () {
      origOpen();
      var box = document.getElementById("payBox");
      if (box) box.innerHTML = '<p style="color:#94a3b8;font-size:13px">UPI / QR load ho raha hai...</p>';
      loadPay().then(function (pay) {
        if (pay && (pay.upi || pay.qr)) {
          try { localStorage.setItem("joker_pay", JSON.stringify({ upi: pay.upi || "", name: pay.name || "", qr: pay.qr || "" })); } catch (e) {}
          paintPayBox(pay);
        } else if (pay === null) {
          origOpen();
        } else paintPayBox(null);
      });
    };
    window.doDeposit = function () {
      var amt = parseInt(document.getElementById("depAmount").value, 10) || 0;
      var file = document.getElementById("depShot").files[0];
      if (amt < 100) { alert("Minimum 100 rupees"); return; }
      if (!file) { alert("Screenshot daalo"); return; }
      var user = null;
      try { user = JSON.parse(localStorage.getItem("joker_user")); } catch (e) {}
      if (!user) return;
      if (typeof shrinkImage !== "function") { alert("Upload ready nahi"); return; }
      shrinkImage(file, function (shot) {
        var rec = { id: "d" + Date.now(), phone: user.phone, name: user.name || "Player", amount: amt, status: "pending", shot: shot, time: new Date().toISOString() };
        var list = [];
        try { list = JSON.parse(localStorage.getItem("joker_deposits") || "[]"); } catch (e) {}
        list.unshift(rec);
        localStorage.setItem("joker_deposits", JSON.stringify(list));
        addDeposit(rec).then(function () {
          if (typeof closeModal === "function") closeModal("modalDeposit");
          if (typeof paintDeposits === "function") paintDeposits();
          alert("Request admin ke paas chali gayi. Screenshot admin ko dikhega.");
        }).catch(function (e) {
          alert(e.message || "Cloud save fail");
        });
      });
    };
    var origPaint = paintDeposits;
    window.paintDeposits = function () {
      origPaint();
      listDeposits().then(function (rows) {
        var user = null;
        try { user = JSON.parse(localStorage.getItem("joker_user")); } catch (e) {}
        if (!user) return;
        var mine = rows.filter(function (d) { return d.phone === user.phone; });
        if (!mine.length && !rows.length) return;
        var applied = {};
        try { applied = JSON.parse(localStorage.getItem("joker_dep_applied") || "{}"); } catch (e) {}
        var changed = false;
        mine.forEach(function (d) {
          if (d.status === "approved" && !applied[d.id]) {
            user.chips = (Number(user.chips) || 0) + Number(d.amount || 0);
            applied[d.id] = 1;
            changed = true;
          }
        });
        if (changed) {
          localStorage.setItem("joker_user", JSON.stringify(user));
          localStorage.setItem("joker_dep_applied", JSON.stringify(applied));
          try {
            var users = JSON.parse(localStorage.getItem("joker_users") || "{}");
            if (users[user.phone]) { users[user.phone].chips = user.chips; localStorage.setItem("joker_users", JSON.stringify(users)); }
          } catch (e) {}
          if (typeof paintUser === "function") paintUser();
        }
        try { localStorage.setItem("joker_deposits", JSON.stringify(rows)); } catch (e) {}
        origPaint();
      });
    };
    paintDeposits();
    setInterval(function () { if (typeof paintDeposits === "function") paintDeposits(); }, 12000);
  }

  function hookAdmin() {
    if (typeof window.savePay !== "function" || typeof window.actDep !== "function") return;
    loadPay().then(function (pay) {
      if (!pay) return;
      try { localStorage.setItem("joker_pay", JSON.stringify({ upi: pay.upi || "", name: pay.name || "", qr: pay.qr || "" })); } catch (e) {}
      var u = document.getElementById("upi"); if (u && pay.upi) u.value = pay.upi;
      var n = document.getElementById("payName"); if (n && pay.name) n.value = pay.name;
      var img = document.getElementById("qrPrev");
      if (img && pay.qr) { img.src = pay.qr; img.classList.remove("hide"); }
    });
    var origAct = window.actDep;
    window.actDep = function (id, ok) {
      setStatus(id, ok ? "approved" : "rejected").then(function () {
        try { origAct(id, ok); } catch (e) { if (typeof renderMoney === "function") renderMoney(); }
      }).catch(function (e) { alert(e.message || "Status update fail"); });
    };
    if (typeof renderMoney === "function") {
      var origRender = renderMoney;
      window.renderMoney = function () {
        listDeposits().then(function (rows) {
          if (rows && rows.length) {
            try { localStorage.setItem("joker_deposits", JSON.stringify(rows)); } catch (e) {}
          }
          origRender();
        });
      };
      renderMoney();
      setInterval(renderMoney, 10000);
    }
  }

  function boot() {
    if (document.getElementById("payBox")) hookUser();
    if (document.getElementById("deps") && document.getElementById("upi")) hookAdmin();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
