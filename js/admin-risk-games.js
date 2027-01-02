/** Expand Risk Control list to all games */
(function () {
  var GAMES = ['ludo', 'color', 'crash', 'jackpot', 'roulette', 'slots', 'snake'];
  var _rr = window.renderRiskPanel;
  window.renderRiskPanel = function () {
    if (typeof _rr === 'function') _rr();
    var box = document.getElementById('gameCtrlList');
    if (!box || !window.GameControl) return;
    var c = GameControl.load();
    // rebuild full list if missing games
    var have = {};
    box.querySelectorAll('[data-gname]').forEach(function (el) {
      have[el.getAttribute('data-gname')] = 1;
    });
    var need = GAMES.filter(function (g) { return !have[g]; });
    if (!need.length && box.querySelectorAll('[data-gname]').length >= 6) return;
    // full rebuild
    function row(name, g) {
      g = g || { mode: 'strong', userWinPct: 25, force: 'auto', maxMult: 5, enabled: true };
      var modes = ['strong', 'normal', 'medium', 'soft'].map(function (m) {
        return '<option value="' + m + '"' + (g.mode === m ? ' selected' : '') + '>' + m + '</option>';
      }).join('');
      var force = ['auto', 'user_win', 'house_win'].map(function (f) {
        var sel = (g.force === f || (f === 'house_win' && g.force === 'bot_win')) ? ' selected' : '';
        return '<option value="' + f + '"' + sel + '>' + f + '</option>';
      }).join('');
      return '<div class="gc-card" data-gname="' + name + '"><h3>' + name + '</h3>' +
        '<label>Mode</label><select class="gc-mode">' + modes + '</select>' +
        '<label>User win %</label><input class="gc-pct" type="number" min="5" max="90" value="' + (g.userWinPct || 25) + '">' +
        '<label>Force</label><select class="gc-force">' + force + '</select>' +
        '<label>Max mult</label><input class="gc-mult" type="number" min="1" max="50" value="' + (g.maxMult || 5) + '">' +
        '<label><input type="checkbox" class="gc-on"' + (g.enabled !== false ? ' checked' : '') + '> Enabled</label></div>';
    }
    box.innerHTML = '';
    GAMES.forEach(function (name) {
      var g = (c.games && c.games[name]) || (GameControl.DEFAULT_GAMES && GameControl.DEFAULT_GAMES[name]) || { mode: 'strong', userWinPct: 25, force: 'auto', maxMult: 5, enabled: true };
      box.insertAdjacentHTML('beforeend', row(name, g));
    });
  };
  // ensure script tag loads after admin main
  setTimeout(function () {
    if (sessionStorage.getItem('ls_admin_ok') === '1' && typeof renderRiskPanel === 'function') renderRiskPanel();
  }, 400);
})();
