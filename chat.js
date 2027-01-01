/* Support bot chat – only admin contact, no user-to-user */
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

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getSupport() {
    var p = {};
    try { p = JSON.parse(localStorage.getItem("ls_payment") || localStorage.getItem("joker_pay") || "{}"); } catch (e) {}
    return {
      email: (p.supportEmail || p.email || "").trim(),
      phone: (p.supportPhone || p.mobile || "").trim(),
      name: (p.name || "Ludo Sikka Support").trim()
    };
  }

  function loadSupportCloud(cb) {
    var f = db();
    if (!f) { cb(getSupport()); return; }
    f.collection("ludosikka").doc("pay").get().then(function (s) {
      if (s.exists) {
        var d = s.data() || {};
        try {
          var cur = {};
          try { cur = JSON.parse(localStorage.getItem("ls_payment") || "{}"); } catch (e) {}
          cur.supportEmail = d.supportEmail || cur.supportEmail || "";
          cur.supportPhone = d.supportPhone || cur.supportPhone || "";
          if (d.upi) cur.upi = d.upi;
          if (d.name) cur.name = d.name;
          if (d.qr) cur.qr = d.qr;
          localStorage.setItem("ls_payment", JSON.stringify(cur));
          localStorage.setItem("joker_pay", JSON.stringify(cur));
        } catch (e) {}
      }
      cb(getSupport());
    }).catch(function () { cb(getSupport()); });
  }

  var ISSUES = [
    { id: "deposit", label: "💰 Deposit problem" },
    { id: "withdraw", label: "🏦 Withdraw problem" },
    { id: "game", label: "🎲 Game / loss issue" },
    { id: "chips", label: "🟡 Chips / balance" },
    { id: "other", label: "❓ Other issue" }
  ];

  var RESOLVE = {
    deposit: [
      "Classification: Deposit",
      "1) UPI sahi account pe pay hua? Amount match kare.",
      "2) Payment screenshot clear ho (UTR / time dikhe).",
      "3) Dashboard → Deposit se request + screenshot submit karein.",
      "4) Admin approve karega — 5–30 min me chips add ho sakte hain.",
      "Agar screenshot galat / amount mismatch hai to naya request bhejein."
    ],
    withdraw: [
      "Classification: Withdraw",
      "1) Bonus chips withdraw nahi hote — sirf winning/deposit balance.",
      "2) Withdraw request pending me admin approval wait karein.",
      "3) UPI ID profile/payment sahi hai check karein.",
      "4) Reject hone par chips wapas account me aa jate hain."
    ],
    game: [
      "Classification: Game / loss",
      "1) Internet cut hone par 5 min ke andar Resume se join karein.",
      "2) 5 min baad auto-loss ho sakta hai (rules ke hisaab se).",
      "3) Game fair dice use karti hai — 3 six continuous nahi.",
      "4) History me result check karein (Home → Recent games)."
    ],
    chips: [
      "Classification: Chips / balance",
      "1) Hard refresh (Ctrl+Shift+R) karke balance dekhein.",
      "2) Pending deposit approve hone ke baad chips add hote hain.",
      "3) Withdraw pending par chips lock ho sakte hain.",
      "4) Bonus chips alag dikh sakte hain — withdraw limit me kam ho sakte hain."
    ],
    other: [
      "Classification: Other",
      "1) App hard refresh karein.",
      "2) Login phone number sahi hai confirm karein.",
      "3) Problem short me likhein aur Customer Support choose karein."
    ]
  };

  function bubble(who, html) {
    var box = document.getElementById("chatList");
    if (!box) return;
    var mine = who === "user";
    var row = document.createElement("div");
    row.className = "chat-row" + (mine ? " mine" : "");
    row.innerHTML =
      '<div class="chat-bubble">' +
      (mine ? "" : '<div class="chat-name">Support Bot</div>') +
      '<div class="chat-text">' + html + "</div>" +
      "</div>";
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;
  }

  function clearChat() {
    var box = document.getElementById("chatList");
    if (box) box.innerHTML = "";
  }

  function opts(buttons) {
    var box = document.getElementById("chatList");
    if (!box) return;
    var wrap = document.createElement("div");
    wrap.className = "chat-opts";
    buttons.forEach(function (b) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chat-opt";
      btn.textContent = b.label;
      btn.onclick = b.onClick;
      wrap.appendChild(btn);
    });
    box.appendChild(wrap);
    box.scrollTop = box.scrollHeight;
  }

  function showIssues() {
    clearChat();
    bubble("bot", "Namaste 👋 Main <b>Support Bot</b> hoon.<br>Yeh chat <b>sirf admin support</b> ke liye hai — dusre users se chat nahi hota.<br><br>Apna issue choose karein:");
    opts(ISSUES.map(function (it) {
      return {
        label: it.label,
        onClick: function () { pickIssue(it); }
      };
    }));
    var st = document.getElementById("chatStatus");
    if (st) st.textContent = "Support Bot · Admin only";
  }

  function pickIssue(it) {
    bubble("user", esc(it.label));
    var lines = RESOLVE[it.id] || RESOLVE.other;
    bubble("bot", lines.map(esc).join("<br>"));
    bubble("bot", "Kya problem solve ho gayi?");
    opts([
      {
        label: "✅ Ha, theek ho gaya",
        onClick: function () {
          bubble("user", "Ha, theek ho gaya");
          bubble("bot", "Bahut accha! Play enjoy karein 🎲<br>Phir se madad chahiye to neeche se issue choose karein.");
          opts([{ label: "⬅️ Wapas issues", onClick: showIssues }]);
        }
      },
      {
        label: "📞 Customer Support chahiye",
        onClick: function () { needHuman(it); }
      }
    ]);
  }

  function needHuman(it) {
    bubble("user", "Customer Support chahiye");
    loadSupportCloud(function (sup) {
      var mail = sup.email || "";
      var phone = sup.phone || "";
      var html = "Classification: <b>" + esc(it.label) + "</b><br>Aapko human support chahiye. Admin contact:";
      if (mail || phone) {
        html += "<br><br>";
        if (mail) html += "📧 Email: <a href=\"mailto:" + esc(mail) + "\" style=\"color:#a5b4fc\">" + esc(mail) + "</a><br>";
        if (phone) html += "📱 Mobile: <a href=\"tel:" + esc(phone) + "\" style=\"color:#a5b4fc\">" + esc(phone) + "</a><br>";
        html += "<br>Inpe message/call karke apna phone number + issue bataein.";
      } else {
        html += "<br><br><span style=\"color:#fbbf24\">Admin ne abhi support email/mobile set nahi kiya.</span><br>Thodi der baad try karein.";
      }
      bubble("bot", html);
      opts([
        { label: "⬅️ Wapas issues", onClick: showIssues },
        { label: "🔄 Contact refresh", onClick: function () { needHuman(it); } }
      ]);
    });
  }

  function openChat() {
    var m = document.getElementById("modalChat");
    if (!m) return;
    m.classList.add("on");
    showIssues();
  }

  function closeChat() {
    var m = document.getElementById("modalChat");
    if (m) m.classList.remove("on");
  }

  function wire() {
    window.openChat = openChat;
    window.closeChat = closeChat;
    window.soonChat = openChat;
    window.sendChat = function () {};
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
})();
