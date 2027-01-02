/** Apply GameControl to games that still use local RNG */
(function () {
  'use strict';
  function phone() {
    try {
      var u = JSON.parse(localStorage.getItem('joker_user') || 'null');
      return u && u.phone ? u.phone : '';
    } catch (e) { return ''; }
  }

  // Crash: override global generateCrashPoint if present later via monkey after load
  window.__gcCrashPoint = function () {
    if (window.GameControl && GameControl.crashPoint) return GameControl.crashPoint(phone());
    var HOUSE = 0.12, r = Math.random();
    if (r < HOUSE) return 1.00;
    return Math.max(1.01, Math.floor(((1 - HOUSE) / (1 - r)) * 100) / 100);
  };

  window.__gcJackpotIdx = function (outcomes, bet) {
    if (window.GameControl && GameControl.jackpotIndex) return GameControl.jackpotIndex(outcomes, bet, phone());
    var pool = [];
    (outcomes || []).forEach(function (o) {
      var w = Math.max(1, Number(o.weight) || 1);
      for (var i = 0; i < w; i++) pool.push(o.idx);
    });
    if (!pool.length) return 0;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  window.__gcRouletteNum = function (calcWinFn) {
    if (window.GameControl && GameControl.rouletteNumber) return GameControl.rouletteNumber(calcWinFn, phone());
    return Math.floor(Math.random() * 37);
  };

  window.__gcSlotsAllowWin = function (bet) {
    if (window.GameControl && GameControl.slotsAllowWin) return GameControl.slotsAllowWin(bet, phone());
    return Math.random() < 0.3;
  };
})();
