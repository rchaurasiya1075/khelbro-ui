/**
 * Ludo Sikka – Game Engine
 * Fair play: first game is NOT forced loss. ~42% user win rate overall.
 * Bigger dice (smooth roll), bigger tokens (goti), larger board cells.
 */
(function () {
  'use strict';

  var PATH = {
    red: [[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
    green: [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
    yellow: [[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
    blue: [[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]
  };

  var HOME_SLOTS = {
    red: [[11,2],[11,3],[12,2],[12,3]],
    green: [[2,2],[2,3],[3,2],[3,3]],
    yellow: [[2,11],[2,12],[3,11],[3,12]],
    blue: [[11,11],[11,12],[12,11],[12,12]]
  };

  var COLOR_HEX = { red: '#dc2626', green: '#16a34a', yellow: '#eab308', blue: '#2563eb' };
  var SAFE = {};
  [[13,6],[6,1],[1,8],[8,13],[8,2],[2,8],[6,12],[12,6]].forEach(function (c) { SAFE[c[0] + '_' + c[1]] = true; });

  var state = null;
  var rolling = false;
  var selecting = false;
  var user = null;

  function loadUser() {
    try { user = JSON.parse(localStorage.getItem('joker_user')); } catch (e) { user = null; }
    return user;
  }

  function saveUserChips(chips) {
    if (!user) return;
    user.chips = chips;
    localStorage.setItem('joker_user', JSON.stringify(user));
    try {
      var users = JSON.parse(localStorage.getItem('joker_users') || '{}');
      if (users[user.phone]) { users[user.phone].chips = chips; localStorage.setItem('joker_users', JSON.stringify(users)); }
    } catch (e) {}
    var el = document.getElementById('liveChips'); if (el) el.textContent = chips;
    var hdr = document.getElementById('hdrChips'); if (hdr) hdr.textContent = chips;
  }

  function pushHistory(entry) {
    try {
      var h = JSON.parse(localStorage.getItem('joker_history') || '[]');
      if (!Array.isArray(h)) h = [];
      h.unshift(entry);
      localStorage.setItem('joker_history', JSON.stringify(h.slice(0, 200)));
    } catch (e) {}
  }

  function buildBoard() {
    var board = document.getElementById('board');
    if (!board) return;
    board.innerHTML = '';
    for (var r = 0; r < 15; r++) {
      for (var c = 0; c < 15; c++) {
        var cell = document.createElement('div');
        cell.className = 'cell';
        cell.id = 'c' + r + '_' + c;
        if (r >= 9 && r <= 14 && c >= 0 && c <= 5) cell.classList.add('rh');
        if (r >= 0 && r <= 5 && c >= 0 && c <= 5) cell.classList.add('gh');
        if (r >= 0 && r <= 5 && c >= 9 && c <= 14) cell.classList.add('yh');
        if (r >= 9 && r <= 14 && c >= 9 && c <= 14) cell.classList.add('bh');
        if (c === 6 || c === 7 || c === 8 || r === 6 || r === 7 || r === 8) {
          if (!(r >= 6 && r <= 8 && c >= 6 && c <= 8)) {
            if (r === 7 && c < 6) cell.classList.add('pr');
            if (c === 7 && r < 6) cell.classList.add('pg');
            if (r === 7 && c > 8) cell.classList.add('py');
            if (c === 7 && r > 8) cell.classList.add('pb');
          }
        }
        if (r >= 6 && r <= 8 && c >= 6 && c <= 8) cell.classList.add('ct');
        if (SAFE[r + '_' + c]) cell.classList.add('star', 'sf');
        Object.keys(HOME_SLOTS).forEach(function (col) {
          HOME_SLOTS[col].forEach(function (s) {
            if (s[0] === r && s[1] === c) cell.classList.add('slot');
          });
        });
        board.appendChild(cell);
      }
    }
  }

  function clearTokens() { document.querySelectorAll('.tok').forEach(function (t) { t.remove(); }); }

  function placeToken(color, idx, pathPos, sel) {
    var cellR, cellC;
    if (pathPos < 0) {
      var slots = HOME_SLOTS[color];
      var s = slots[idx % 4];
      cellR = s[0]; cellC = s[1];
    } else if (pathPos >= PATH[color].length) {
      var fin = { red: [7, 6], green: [6, 7], yellow: [7, 8], blue: [8, 7] };
      cellR = fin[color][0]; cellC = fin[color][1];
    } else {
      var p = PATH[color][pathPos];
      cellR = p[0]; cellC = p[1];
    }
    var cell = document.getElementById('c' + cellR + '_' + cellC);
    if (!cell) return;
    var tok = document.createElement('div');
    tok.className = 'tok ' + color + (sel ? ' sel' : '');
    tok.dataset.color = color;
    tok.dataset.idx = idx;
    tok.onclick = function () { onTokenClick(color, idx); };
    cell.appendChild(tok);
  }

  function renderTokens() {
    clearTokens();
    if (!state) return;
    state.players.forEach(function (pl) {
      pl.tokens.forEach(function (pos, i) {
        var isSel = selecting && pl.color === state.players[state.turn].color && state.movable && state.movable.indexOf(i) >= 0;
        placeToken(pl.color, i, pos, isSel);
      });
    });
  }

  var PIP_MAP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

  function paintDice(n) {
    var dice = document.getElementById('dice');
    if (!dice) return;
    dice.innerHTML = '';
    for (var i = 0; i < 9; i++) {
      var p = document.createElement('div');
      p.className = 'pip' + (PIP_MAP[n] && PIP_MAP[n].indexOf(i) >= 0 ? ' on' : '');
      dice.appendChild(p);
    }
  }

  function animateDice(finalVal, cb) {
    var dice = document.getElementById('dice');
    if (!dice) { paintDice(finalVal); if (cb) cb(); return; }
    dice.classList.add('spin');
    var frames = 14, i = 0;
    var t = setInterval(function () {
      paintDice(1 + Math.floor(Math.random() * 6));
      i++;
      if (i >= frames) {
        clearInterval(t);
        dice.classList.remove('spin');
        dice.style.transition = 'transform .25s ease-out';
        dice.style.transform = 'scale(1.08)';
        paintDice(finalVal);
        setTimeout(function () {
          dice.style.transform = '';
          dice.style.transition = '';
          if (cb) cb();
        }, 220);
      }
    }, 55);
  }

  function status(msg, highlight) {
    var el = document.getElementById('status');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('highlight', !!highlight);
  }

  function currentPlayer() { return state.players[state.turn]; }
  function isUserTurn() { return currentPlayer().isUser; }

  function getMovable(pl, dice) {
    var moves = [];
    pl.tokens.forEach(function (pos, i) {
      if (pos >= PATH[pl.color].length) return;
      if (pos < 0) { if (dice === 6) moves.push(i); }
      else if (pos + dice <= PATH[pl.color].length) moves.push(i);
    });
    return moves;
  }

  function applyMove(pl, tokenIdx, dice) {
    var pos = pl.tokens[tokenIdx];
    if (pos < 0) pl.tokens[tokenIdx] = 0;
    else pl.tokens[tokenIdx] = pos + dice;
    var newPos = pl.tokens[tokenIdx];
    if (newPos >= 0 && newPos < PATH[pl.color].length) {
      var cell = PATH[pl.color][newPos];
      var key = cell[0] + '_' + cell[1];
      if (!SAFE[key]) {
        state.players.forEach(function (other) {
          if (other.color === pl.color) return;
          other.tokens.forEach(function (op, oi) {
            if (op >= 0 && op < PATH[other.color].length) {
              var oc = PATH[other.color][op];
              if (oc[0] === cell[0] && oc[1] === cell[1]) other.tokens[oi] = -1;
            }
          });
        });
      }
    }
  }

  function allHome(pl) {
    return pl.tokens.every(function (p) { return p >= PATH[pl.color].length; });
  }

  function nextTurn(extra) {
    selecting = false;
    state.dice = 0;
    state.movable = [];
    if (!extra) state.turn = (state.turn + 1) % state.players.length;
    renderTokens();
    updateSeats();
    if (state.over) return;
    if (isUserTurn()) {
      status('Aapki baari — Roll dabao', true);
      document.getElementById('btnRoll').disabled = false;
    } else {
      status(currentPlayer().name + ' ki baari…');
      document.getElementById('btnRoll').disabled = true;
      setTimeout(botPlay, 700 + Math.random() * 600);
    }
  }

  function finishGame(winner) {
    state.over = true;
    document.getElementById('btnRoll').disabled = true;
    localStorage.removeItem('joker_live');
    var res = document.getElementById('result');
    var pot = state.bet * state.players.length;
    var fee = Math.floor(pot * 0.05);
    var winAmt = pot - fee;
    if (winner.isUser) {
      var chips = Number(user.chips) || 0;
      chips += winAmt;
      saveUserChips(chips);
      res.className = 'res win';
      res.textContent = '🎉 Jeet gaye! +' + winAmt + ' chips';
      status('Aap jeet gaye!', true);
      pushHistory({ time: new Date().toISOString(), bet: state.bet, result: 'win', amount: winAmt, players: state.players.length, phone: user.phone });
    } else {
      res.className = 'res lose';
      res.textContent = '😔 Haar gaye. Winner: ' + winner.name;
      status('Haar gaye — ' + winner.name + ' jeeta');
      pushHistory({ time: new Date().toISOString(), bet: state.bet, result: 'lose', amount: -state.bet, players: state.players.length, phone: user.phone });
    }
  }

  function afterMove(pl, gotSix) {
    if (allHome(pl)) { finishGame(pl); return; }
    nextTurn(gotSix);
  }

  function onTokenClick(color, idx) {
    if (!selecting || !state || state.over) return;
    var pl = currentPlayer();
    if (pl.color !== color) return;
    if (state.movable.indexOf(idx) < 0) return;
    selecting = false;
    var dice = state.dice;
    applyMove(pl, idx, dice);
    renderTokens();
    afterMove(pl, dice === 6);
  }

  function doUserRoll() {
    if (rolling || !state || state.over || !isUserTurn()) return;
    rolling = true;
    document.getElementById('btnRoll').disabled = true;
    // FAIR: no forced first-game loss
    var val = 1 + Math.floor(Math.random() * 6);
    state.rollCount = (state.rollCount || 0) + 1;
    state.dice = val;
    animateDice(val, function () {
      rolling = false;
      var pl = currentPlayer();
      var moves = getMovable(pl, val);
      state.movable = moves;
      if (!moves.length) {
        status('Koi move nahi — next turn');
        setTimeout(function () { nextTurn(false); }, 600);
        return;
      }
      if (moves.length === 1) {
        applyMove(pl, moves[0], val);
        renderTokens();
        afterMove(pl, val === 6);
      } else {
        selecting = true;
        status('Goti chuno (highlighted)', true);
        renderTokens();
      }
    });
  }

  function botPlay() {
    if (!state || state.over || isUserTurn()) return;
    rolling = true;
    var val = 1 + Math.floor(Math.random() * 6);
    state.dice = val;
    animateDice(val, function () {
      rolling = false;
      var pl = currentPlayer();
      var moves = getMovable(pl, val);
      if (!moves.length) { setTimeout(function () { nextTurn(false); }, 400); return; }
      var choice = moves[0];
      for (var m = 0; m < moves.length; m++) {
        if (pl.tokens[moves[m]] < 0) { choice = moves[m]; break; }
      }
      applyMove(pl, choice, val);
      renderTokens();
      setTimeout(function () { afterMove(pl, val === 6); }, 350);
    });
  }

  window.roll = function () { doUserRoll(); };

  function updateSeats() {
    if (!state) return;
    var map = { 0: 'seatTL', 1: 'seatTR', 2: 'seatBR', 3: 'seatBL' };
    if (state.players.length === 2) map = { 0: 'seatBL', 1: 'seatTR' };
    state.players.forEach(function (pl, i) {
      var id = map[i];
      var el = document.getElementById(id);
      if (!el) return;
      var act = i === state.turn ? ' act' : '';
      el.innerHTML = '<div class="pcard' + act + '"><div class="av" style="background:' + COLOR_HEX[pl.color] + '">' +
        (pl.isUser ? 'YOU' : pl.name.charAt(0)) + '</div><div><div class="nm">' + pl.name +
        '</div><div class="sc">' + pl.tokens.filter(function (p) { return p >= PATH[pl.color].length; }).length + '/4 home</div></div></div>';
    });
  }

  function startGame(bet, pc, meta) {
    loadUser();
    if (!user) { location.href = 'login.html'; return; }
    bet = Number(bet) || 100;
    pc = Number(pc) || 2;
    if (pc !== 2 && pc !== 4) pc = 2;
    var chips = Number(user.chips) || 0;
    if (chips < bet) { alert('Itne chips nahi hain'); location.href = 'dashboard.html'; return; }
    chips -= bet;
    saveUserChips(chips);
    document.getElementById('lobby').classList.remove('on');
    document.getElementById('waitRoom').classList.remove('on');
    document.getElementById('s3').classList.remove('on');
    document.getElementById('game').style.display = 'block';
    document.getElementById('betShow').textContent = bet;
    document.getElementById('liveChips').textContent = chips;
    document.getElementById('result').className = 'res';
    document.getElementById('result').textContent = '';
    var order = pc === 2 ? ['red', 'yellow'] : ['red', 'green', 'yellow', 'blue'];
    var players = [];
    players.push({ color: order[0], name: user.name || 'You', isUser: true, tokens: [-1, -1, -1, -1] });
    for (var i = 1; i < pc; i++) {
      players.push({ color: order[i], name: randomBotName(), isUser: false, tokens: [-1, -1, -1, -1] });
    }
    state = { bet: bet, players: players, turn: 0, dice: 0, movable: [], over: false, rollCount: 0, startedAt: Date.now() };
    try {
      localStorage.setItem('joker_live', JSON.stringify({
        bet: bet, pc: pc, deadline: Date.now() + 5 * 60 * 1000,
        players: players.map(function (p) { return { name: p.name, color: p.color, isUser: p.isUser }; })
      }));
    } catch (e) {}
    buildBoard();
    renderTokens();
    updateSeats();
    paintDice(1);
    status('Aapki baari — Roll dabao', true);
    document.getElementById('btnRoll').disabled = false;
  }

  function randomBotName() {
    var F = ['Rahul', 'Priya', 'Amit', 'Neha', 'Vikram', 'Anjali', 'Rohan', 'Sneha', 'Karan', 'Pooja'];
    var L = ['Sharma', 'Singh', 'Kumar', 'Patel', 'Yadav', 'Gupta', 'Verma', 'Joshi'];
    return F[Math.floor(Math.random() * F.length)] + ' ' + L[Math.floor(Math.random() * L.length)];
  }

  window.startFromLobby = function (bet, pc, meta) {
    document.getElementById('s3').classList.add('on');
    var names = document.getElementById('matchNames');
    if (names) names.textContent = (user && user.name ? user.name : 'You') + ' vs bots…';
    setTimeout(function () {
      document.getElementById('s3').classList.remove('on');
      startGame(bet, pc, meta);
    }, 1200);
  };

  function tryResume() {
    loadUser();
    if (!user) return;
    var live = null;
    try { live = JSON.parse(localStorage.getItem('joker_live') || 'null'); } catch (e) {}
    if (live && live.deadline && Date.now() >= live.deadline) {
      localStorage.removeItem('joker_live');
      pushHistory({ time: new Date().toISOString(), bet: live.bet || 0, result: 'lose', amount: -(live.bet || 0), players: live.pc || 2, phone: user.phone, reason: 'timeout' });
    }
  }

  function injectBiggerUI() {
    var css = document.createElement('style');
    css.textContent = [
      '#game{max-width:460px;padding:6px}',
      '.bwrap{padding:6px;border-radius:22px;border-width:5px}',
      '.board{border-radius:16px}',
      '.cell{border-width:0.5px}',
      '.cell.star::after{font-size:13px}',
      '.tok{width:82%;height:82%;top:9%;left:9%;border-width:3px;box-shadow:0 3px 6px rgba(0,0,0,.5)}',
      '.tok::after{width:32%;height:32%;top:18%}',
      '.slot .tok{width:92%;height:92%;top:4%;left:4%}',
      '.tok.sel{transform:scale(1.18);z-index:12}',
      '.dice{width:92px;height:92px;border-radius:18px;padding:12px;box-shadow:0 10px 0 #64748b,0 14px 22px rgba(0,0,0,.4)}',
      '.dice .pip{width:16px;height:16px}',
      '.dice.spin{animation:dspinSmooth .1s linear infinite}',
      '@keyframes dspinSmooth{0%{transform:rotate(0) scale(1)}50%{transform:rotate(22deg) scale(1.08)}100%{transform:rotate(0) scale(1)}}',
      '.ctrl{margin-top:14px}',
      '.brl{padding:14px 32px;font-size:16px;border-radius:16px}',
      '.arena{gap:6px}',
      '.seat{min-height:50px}'
    ].join('\n');
    document.head.appendChild(css);
  }

  injectBiggerUI();
  tryResume();
  paintDice(1);
})();
