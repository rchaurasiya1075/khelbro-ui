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
      "1) Winning/deposit balance se withdraw hota hai.",
      "2) Withdraw request pending me admin approval wait karein.",
      "3) UPI ID sahi hona chahiye.",
      "4) Reject hone pe chips refund ho jate hain."
    ],
    game: [
      "Classification: Game",
      "1) Room create pe chips deduct nahi hote — full game ke baad loss.",
      "2) AFK pe bot 5 moves chalega; rejoin se aap control le sakte ho.",
      "3) Running game dashboard pe Rejoin banner se wapas jao."
    ],
    chips: [
      "Classification: Chips",
      "1) Profile / dashboard pe balance check karein.",
      "2) Deposit pending ho to admin approval wait karein.",
      "3) Galat balance dikhe to support contact karein."
    ],
    other: [
      "Classification: Other",
      "Issue clearly likhein. Customer Support se contact kar sakte ho."
    ]
  };

  function bubble(who, html) {
    var box = document.getElementById("chatBody");
    if (!box) return;
    var d = document.createElement("div");
    d.style.cssText = "margin:8px 0;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.45;max-width:92%;" +
      (who === "user"
        ? "background:#312e81;color:#e0e7ff;margin-left:auto;text-align:right;"
        : "background:#1e2740;color:#e2e8f0;margin-right:auto;");
    d.innerHTML = html;
    box.appendChild(d);
    box.scrollTop = box.scrollHeight;
  }

  function opts(items) {
    var box = document.getElementById("chatOpts");
    if (!box) return;
    box.innerHTML = "";
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = it.label;
      b.style.cssText = "display:block;width:100%;text-align:left;margin:6px 0;padding:10px 12px;border-radius:10px;border:1px solid #334155;background:#0b1120;color:#e2e8f0;font-size:13px;cursor:pointer;";
      b.onclick = it.onClick;
      box.appendChild(b);
    });
  }

  function showIssues() {
    var body = document.getElementById("chatBody");
    if (body) body.innerHTML = "";
    bubble("bot", "Namaste! Issue choose karein — main help karunga.");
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
    try {
      var u = {};
      try { u = JSON.parse(localStorage.getItem("joker_user") || "{}"); } catch (e) {}
      var tickets = [];
      try { tickets = JSON.parse(localStorage.getItem("joker_support_tickets") || "[]"); } catch (e) {}
      tickets.unshift({
        id: "t" + Date.now(),
        phone: u.phone || "",
        name: u.name || u.username || "User",
        issue: it.label || it.id,
        status: "open",
        time: new Date().toISOString(),
        reply: ""
      });
      localStorage.setItem("joker_support_tickets", JSON.stringify(tickets.slice(0, 100)));
    } catch (e) {}
    loadSupportCloud(function (sup) {
      var mail = sup.email || "";
      var phone = sup.phone || "";
      var html = "Classification: <b>" + esc(it.label) + "</b><br>Ticket admin panel me bhej diya gaya. Admin contact:";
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
