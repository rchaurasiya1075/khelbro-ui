/* Real-time lobby chat – Firestore ludosikka_chat */
(function () {
  var CFG = {
    apiKey: "AIzaSyB5mwUuM2MFDZQfcviMqCgehmJfQ_BYMnA",
    authDomain: "moong-4b67e.firebaseapp.com",
    projectId: "moong-4b67e",
    storageBucket: "moong-4b67e.firebasestorage.app",
    messagingSenderId: "334595220462",
    appId: "1:334595220462:web:0969009742e5c08d72a4ff"
  };
  var COL = "ludosikka_chat";
  var MAX_LEN = 200;
  var KEEP_MS = 7 * 24 * 60 * 60 * 1000;
  var unsub = null;
  var lastSend = 0;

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

  function getUser() {
    try { return JSON.parse(localStorage.getItem("joker_user") || "null"); } catch (e) { return null; }
  }

  function renderList(rows) {
    var box = document.getElementById("chatList");
    if (!box) return;
    if (!rows.length) {
      box.innerHTML = '<div class="chat-empty">Abhi koi message nahi. Pehla message bhejo 👋</div>';
      return;
    }
    var me = getUser();
    var myPhone = me && me.phone ? String(me.phone) : "";
    box.innerHTML = rows.map(function (m) {
      var mine = myPhone && String(m.phone) === myPhone;
      var t = m.time ? new Date(m.time) : null;
      var timeStr = t && !isNaN(t) ? t.toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit" }) : "";
      return (
        '<div class="chat-row' + (mine ? " mine" : "") + '">' +
          '<div class="chat-bubble">' +
            (mine ? "" : '<div class="chat-name">' + esc(m.name || "Player") + "</div>") +
            '<div class="chat-text">' + esc(m.text) + "</div>" +
            '<div class="chat-time">' + esc(timeStr) + "</div>" +
          "</div>" +
        "</div>"
      );
    }).join("");
    box.scrollTop = box.scrollHeight;
  }

  function listen() {
    var f = db();
    if (!f) {
      renderList([]);
      var st = document.getElementById("chatStatus");
      if (st) st.textContent = "Cloud offline — Firebase check karo";
      return;
    }
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    unsub = f.collection(COL).orderBy("ts", "desc").limit(60).onSnapshot(
      function (snap) {
        var rows = [];
        snap.forEach(function (d) {
          var data = d.data() || {};
          data.id = d.id;
          rows.push(data);
        });
        rows.reverse();
        renderList(rows);
        var st = document.getElementById("chatStatus");
        if (st) st.textContent = "Live · " + rows.length + " messages";
      },
      function (err) {
        console.error(err);
        var st = document.getElementById("chatStatus");
        if (st) st.textContent = "Chat error — rules me ludosikka_chat allow karo";
      }
    );
  }

  function send(text) {
    text = String(text || "").trim().replace(/\s+/g, " ");
    if (!text) return Promise.reject("empty");
    if (text.length > MAX_LEN) text = text.slice(0, MAX_LEN);
    var now = Date.now();
    if (now - lastSend < 1200) return Promise.reject("wait");
    lastSend = now;
    var u = getUser();
    if (!u || !u.phone) return Promise.reject("login");
    var f = db();
    if (!f) return Promise.reject("offline");
    var rec = {
      phone: String(u.phone),
      name: String(u.name || "Player").slice(0, 24),
      text: text,
      time: new Date().toISOString(),
      ts: now
    };
    return f.collection(COL).add(rec);
  }

  function purgeOld() {
    var f = db();
    if (!f) return;
    var cut = Date.now() - KEEP_MS;
    f.collection(COL).where("ts", "<", cut).limit(40).get().then(function (qs) {
      qs.forEach(function (d) { d.ref.delete().catch(function () {}); });
    }).catch(function () {});
  }

  function openChat() {
    var m = document.getElementById("modalChat");
    if (!m) return;
    m.classList.add("on");
    listen();
    purgeOld();
    setTimeout(function () {
      var box = document.getElementById("chatList");
      if (box) box.scrollTop = box.scrollHeight;
      var inp = document.getElementById("chatInput");
      if (inp) inp.focus();
    }, 80);
  }

  function closeChat() {
    var m = document.getElementById("modalChat");
    if (m) m.classList.remove("on");
  }

  function wire() {
    if (typeof window.soonChat === "function") {
      window.soonChat = openChat;
    }
    window.openChat = openChat;
    window.closeChat = closeChat;
    window.sendChat = function () {
      var inp = document.getElementById("chatInput");
      if (!inp) return;
      var v = inp.value;
      inp.value = "";
      send(v).then(function () {
        /* snapshot will refresh */
      }).catch(function (e) {
        if (e === "wait") alert("Thoda wait karke bhejo");
        else if (e === "login") alert("Login required");
        else if (e === "empty") {}
        else alert("Message fail — Firebase rules check karo (ludosikka_chat)");
      });
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
})();
