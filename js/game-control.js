/**
 * Shared game risk control – all games + admin
 * localStorage key: ls_game_controls
 */
(function (w) {
  'use strict';
  var KEY = 'ls_game_controls';
  var MODES = {
    strong:  { userWinPct: 22, label: 'Strong (House)' },
    normal:  { userWinPct: 38, label: 'Normal' },
    medium:  { userWinPct: 48, label: 'Medium' },
    soft:    { userWinPct: 58, label: 'Soft (User)' }
  };
  var DEFAULT_GAMES = {
    ludo:     { mode: 'strong', userWinPct: 22, force: 'auto', enabled: true, maxMult: 4 },
    color:    { mode: 'strong', userWinPct: 25, force: 'auto', enabled: true, maxMult: 5 },
    snake:    { mode: 'strong', userWinPct: 25, force: 'auto', enabled: true, maxMult: 4 },
    crash:    { mode: 'strong', userWinPct: 28, force: 'auto', enabled: true, maxMult: 20 },
    jackpot:  { mode: 'strong', userWinPct: 18, force: 'auto', enabled: true, maxMult: 5 },
    roulette: { mode: 'strong', userWinPct: 28, force: 'auto', enabled: true, maxMult: 6 },
    slots:    { mode: 'strong', userWinPct: 28, force: 'auto', enabled: true, maxMult: 12 }
  };

  function read(k, fb) {
    try { var v = localStorage.getItem(k); if (v == null) return fb; return JSON.parse(v); } catch (e) { return fb; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function defaults() {
    return {
      version: 3,
      pool: { maxPayRatio: 0.80, reservePct: 0.15 },
      games: JSON.parse(JSON.stringify(DEFAULT_GAMES)),
      updatedAt: null
    };
  }

  function load() {
    var c = read(KEY, null);
    if (!c || typeof c !== 'object') c = defaults();
    if (!c.games) c.games = JSON.parse(JSON.stringify(DEFAULT_GAMES));
    Object.keys(DEFAULT_GAMES).forEach(function (g) {
      if (!c.games[g]) c.games[g] = JSON.parse(JSON.stringify(DEFAULT_GAMES[g]));
    });
    if (!c.pool) c.pool = { maxPayRatio: 0.80, reservePct: 0.15 };
    return c;
  }

  function save(c) {
    c.updatedAt = new Date().toISOString();
    write(KEY, c);
    return c;
  }

  function phoneOf() {
    try {
      var u = JSON.parse(localStorage.getItem('joker_user') || 'null');
      return u && u.phone ? String(u.phone).replace(/\D/g, '').slice(-10) : '';
    } catch (e) { return ''; }
  }

  function isAdminUser(phone) {
    if (!phone) phone = phoneOf();
    if (!phone) return false;
    var ph = String(phone).replace(/\D/g, '').slice(-10);
    var users = read('joker_users', {});
    var u = users[ph] || users[phone] || users[String(phone)];
    if (u && (u.isAdmin || u.demo || u.category === 'admin')) return true;
    var list = read('ls_admin_phones', []);
    if (Array.isArray(list) && list.indexOf(ph) >= 0) return true;
    return false;
  }

  function realDepositsTotal() {
    var deps = read('joker_deposits', []);
    var extra = read('ludosikka_deposits', []);
    var map = {}, total = 0;
    function add(d) {
      if (!d || d.status !== 'approved') return;
      if (d.demo || d.kind === 'demo') return;
      var ph = String(d.phone || '').replace(/\D/g, '').slice(-10);
      if (isAdminUser(ph)) return;
      var k = d.id || (ph + '-' + d.amount + '-' + d.time);
      if (map[k]) return;
      map[k] = 1;
      total += Number(d.amount) || 0;
    }
    (Array.isArray(deps) ? deps : []).forEach(add);
    (Array.isArray(extra) ? extra : []).forEach(add);
    return total;
  }

  function realWinsPaid() {
    var h = read('joker_history', []);
    if (!Array.isArray(h)) return 0;
    var paid = 0;
    h.forEach(function (g) {
      if (!g) return;
      if (isAdminUser(g.phone)) return;
      var amt = Number(g.amount) || Number(g.chipsChange) || 0;
      if (amt > 0) paid += amt;
    });
    return paid;
  }

  function poolRoom() {
    var c = load();
    var dep = realDepositsTotal();
    var paid = realWinsPaid();
    var maxPay = dep * (Number(c.pool.maxPayRatio) || 0.8);
    var room = Math.max(0, maxPay - paid);
    return { deposits: dep, paid: paid, maxPay: maxPay, room: room, tight: room < dep * 0.05 && dep > 0 };
  }

  function getGame(name) {
    var c = load();
    var g = (c.games && c.games[name]) || DEFAULT_GAMES[name] || DEFAULT_GAMES.ludo;
    var mode = g.mode || 'strong';
    var pct = g.userWinPct;
    if (pct == null || isNaN(Number(pct))) pct = (MODES[mode] && MODES[mode].userWinPct) || 30;
    return {
      name: name,
      mode: mode,
      userWinPct: Math.max(5, Math.min(90, Number(pct))),
      force: g.force || 'auto',
      enabled: g.enabled !== false,
      maxMult: Number(g.maxMult) || 5
    };
  }

  function allowUserWin(gameName, betTotal, potentialPayout, phone) {
    if (isAdminUser(phone)) return true;
    var g = getGame(gameName);
    if (g.force === 'user_win') return true;
    if (g.force === 'house_win' || g.force === 'bot_win') return false;
    var pool = poolRoom();
    var payout = Number(potentialPayout) || 0;
    var bet = Number(betTotal) || 0;
    if (payout > 0 && pool.deposits > 0 && payout > pool.room) return false;
    if (bet > 0 && payout > bet * g.maxMult) return false;
    var pct = g.userWinPct;
    if (pool.tight) pct = Math.min(pct, 12);
    else if (pool.deposits > 0 && pool.room < pool.deposits * 0.2) pct = Math.min(pct, Math.floor(pct * 0.5));
    return Math.random() * 100 < pct;
  }

  function biasDice(gameName, isUser, phone) {
    var g = getGame(gameName);
    if (isAdminUser(phone)) return 1 + Math.floor(Math.random() * 6);
    if (g.force === 'user_win') {
      if (isUser) return Math.random() < 0.45 ? 6 : (1 + Math.floor(Math.random() * 6));
      return Math.random() < 0.12 ? 6 : (1 + Math.floor(Math.random() * 5));
    }
    if (g.force === 'house_win' || g.force === 'bot_win') {
      if (!isUser) return Math.random() < 0.42 ? 6 : (1 + Math.floor(Math.random() * 6));
      return Math.random() < 0.10 ? 6 : (1 + Math.floor(Math.random() * 5));
    }
    var pct = g.userWinPct / 100;
    if (isUser) {
      var p6 = 0.08 + pct * 0.18;
      return Math.random() < p6 ? 6 : (1 + Math.floor(Math.random() * 5));
    } else {
      var p6b = 0.28 - pct * 0.15;
      return Math.random() < Math.max(0.08, p6b) ? 6 : (1 + Math.floor(Math.random() * 6));
    }
  }

  function filterColorWin(bets, candidates, phone) {
    if (!candidates || !candidates.length) return Math.floor(Math.random() * 10);
    var g = getGame('color');
    var periodBet = 0;
    (bets || []).forEach(function (b) { periodBet += Number(b.total) || 0; });
    if (g.force === 'house_win' || g.force === 'bot_win') {
      candidates.sort(function (a, b) { return a.pay - b.pay; });
      return candidates[0].n;
    }
    if (g.force === 'user_win') {
      candidates.sort(function (a, b) { return b.pay - a.pay; });
      return candidates[0].n;
    }
    var pool = poolRoom();
    var allowed = candidates.filter(function (c) {
      if (isAdminUser(phone)) return true;
      if (c.pay <= 0) return true;
      if (pool.deposits > 0 && c.pay > pool.room) return false;
      if (periodBet > 0 && c.pay > periodBet * g.maxMult) return false;
      return true;
    });
    if (!allowed.length) {
      candidates.sort(function (a, b) { return a.pay - b.pay; });
      return candidates[0].n;
    }
    var wantWin = allowUserWin('color', periodBet, periodBet * 2, phone);
    allowed.forEach(function (c) {
      c.score = (c.score || 0);
      if (c.pay === 0) c.score += wantWin ? 5 : (100 - g.userWinPct);
      else if (c.pay <= periodBet) c.score += wantWin ? g.userWinPct : g.userWinPct * 0.2;
      else c.score += wantWin ? g.userWinPct * 0.5 : -(100 - g.userWinPct);
      if (pool.tight && c.pay > 0) c.score -= 80;
      c.score += Math.random() * 10;
    });
    allowed.sort(function (a, b) { return b.score - a.score; });
    var top = allowed.slice(0, 3);
    return top[Math.floor(Math.random() * top.length)].n;
  }

  function crashPoint(phone) {
    var g = getGame('crash');
    if (isAdminUser(phone)) {
      var r = Math.random();
      if (r < 0.12) return 1.00;
      return Math.max(1.01, Math.floor(((1 - 0.05) / (1 - r)) * 100) / 100);
    }
    if (g.force === 'house_win' || g.force === 'bot_win') {
      return Math.random() < 0.55 ? 1.00 : (1.01 + Math.random() * 1.2);
    }
    if (g.force === 'user_win') {
      return 2.2 + Math.random() * 8;
    }
    var house = 1 - (g.userWinPct / 100) * 0.55;
    house = Math.max(0.08, Math.min(0.45, house));
    var r2 = Math.random();
    if (r2 < house) return 1.00;
    var raw = (1 - house) / (1 - r2);
    var mult = Math.max(1.01, Math.floor(raw * 100) / 100);
    if (mult > g.maxMult) mult = g.maxMult * (0.6 + Math.random() * 0.4);
    var pool = poolRoom();
    if (pool.tight && mult > 2) mult = 1.01 + Math.random() * 0.8;
    return Math.max(1.01, Math.floor(mult * 100) / 100);
  }

  function pickWeightedOutcome(gameName, outcomes, bet, phone) {
    if (!outcomes || !outcomes.length) return 0;
    var g = getGame(gameName);
    phone = phone || phoneOf();
    if (g.force === 'house_win' || g.force === 'bot_win') {
      outcomes.sort(function (a, b) { return (a.pay || 0) - (b.pay || 0); });
      return outcomes[0].idx;
    }
    if (g.force === 'user_win') {
      outcomes.sort(function (a, b) { return (b.pay || 0) - (a.pay || 0); });
      return outcomes[0].idx;
    }
    var pool = poolRoom();
    var list = outcomes.map(function (o) {
      var pay = Number(o.pay) || 0;
      var w = Number(o.weight) || 1;
      if (!isAdminUser(phone)) {
        if (pay > 0 && pool.deposits > 0 && pay > pool.room) w *= 0.02;
        if (bet > 0 && pay > bet * g.maxMult) w *= 0.03;
        if (pay <= 0) w *= (2.2 - g.userWinPct / 100);
        else if (bet > 0 && pay < bet) w *= (1.6 - g.userWinPct / 150);
        else if (bet > 0 && pay <= bet) w *= (0.9 + g.userWinPct / 200);
        else if (bet > 0 && pay <= bet * 2) w *= (0.25 + g.userWinPct / 120);
        else w *= (0.08 + g.userWinPct / 200);
        if (pool.tight && pay > 0) w *= 0.08;
        if (gameName === 'jackpot' && pay > bet * 2) w *= 0.35;
        if (gameName === 'jackpot' && pay > bet * 5) w *= 0.25;
      }
      return { idx: o.idx, w: Math.max(0.01, w), pay: pay };
    });
    var sum = 0;
    list.forEach(function (x) { sum += x.w; });
    var r = Math.random() * sum, acc = 0;
    for (var i = 0; i < list.length; i++) {
      acc += list[i].w;
      if (r <= acc) return list[i].idx;
    }
    return list[list.length - 1].idx;
  }

  function rouletteNumber(betsCalcWinFn, phone) {
    var g = getGame('roulette');
    phone = phone || phoneOf();
    var candidates = [];
    for (var n = 0; n <= 36; n++) {
      var pay = 0;
      try { pay = Number(betsCalcWinFn(n)) || 0; } catch (e) { pay = 0; }
      candidates.push({ idx: n, pay: pay, weight: 1 });
    }
    return pickWeightedOutcome('roulette', candidates, 0, phone);
  }

  function jackpotIndex(outcomes, bet, phone) {
    return pickWeightedOutcome('jackpot', outcomes, bet, phone);
  }

  function slotsAllowWin(bet, phone) {
    return allowUserWin('slots', bet, bet * 3, phone);
  }

  w.GameControl = {
    KEY: KEY, MODES: MODES, DEFAULT_GAMES: DEFAULT_GAMES,
    load: load, save: save, defaults: defaults,
    isAdminUser: isAdminUser, realDepositsTotal: realDepositsTotal, realWinsPaid: realWinsPaid,
    poolRoom: poolRoom, getGame: getGame, allowUserWin: allowUserWin,
    biasDice: biasDice, filterColorWin: filterColorWin,
    crashPoint: crashPoint, pickWeightedOutcome: pickWeightedOutcome,
    rouletteNumber: rouletteNumber, jackpotIndex: jackpotIndex, slotsAllowWin: slotsAllowWin,
    phoneOf: phoneOf
  };
})(window);
