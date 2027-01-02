/* Color Prediction → Admin GameControl */
(function () {
  function phone() {
    try {
      var u = JSON.parse(localStorage.getItem('joker_user') || 'null');
      return u && u.phone ? u.phone : '';
    } catch (e) { return ''; }
  }

  function wrap() {
    if (typeof window.pickControlledNumber !== 'function') return false;
    if (window.__gcColorWrapped) return true;
    var old = window.pickControlledNumber;
    window.pickControlledNumber = function (bets) {
      if (window.GameControl && typeof payoutForNumber === 'function') {
        var candidates = [];
        for (var n = 0; n <= 9; n++) {
          var pay = 0;
          try { pay = payoutForNumber(bets, n) || 0; } catch (e) { pay = 0; }
          candidates.push({ n: n, pay: pay, score: 0 });
        }
        return GameControl.filterColorWin(bets, candidates, phone());
      }
      return old(bets);
    };
    window.__gcColorWrapped = true;
    return true;
  }

  var tries = 0;
  function boot() {
    if (wrap()) return;
    if (++tries < 40) setTimeout(boot, 150);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
