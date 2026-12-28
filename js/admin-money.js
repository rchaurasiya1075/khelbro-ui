(function(){
  function paintMoney(){
    var box = document.getElementById('ovStats');
    if (!box) return;
    var users = {};
    try { users = JSON.parse(localStorage.getItem('joker_users') || '{}'); } catch (e) {}
    var bal = 0, bonus = 0, win = 0;
    Object.keys(users).forEach(function (ph) {
      var u = users[ph] || {};
      bal += Number(u.chips) || 0;
      bonus += Number(u.bonus) || 0;
      win += Number(u.winAmount) || 0;
    });
    var hist = [];
    try { hist = JSON.parse(localStorage.getItem('joker_history') || '[]'); } catch (e) {}
    if (!win) hist.forEach(function (g) { if (Number(g.chipsChange) > 0) win += Number(g.chipsChange); });
    var deps = [];
    try { deps = JSON.parse(localStorage.getItem('joker_deposits') || '[]'); } catch (e) {}
    var dep = 0;
    deps.forEach(function (d) { if (d.status === 'approved') dep += Number(d.amount) || 0; });
    var el = document.getElementById('moneyStats');
    if (!el || el.parentNode !== box) {
      el = document.createElement('div');
      el.id = 'moneyStats';
      el.style.display = 'contents';
      box.appendChild(el);
    }
    function card(n, l){ return '<div class="stat"><div class="n">'+n+'</div><div class="l">'+l+'</div></div>'; }
    el.innerHTML = card(Object.keys(users).length, 'Total users')
      + card(bal, 'Total balance')
      + card(bonus, 'Total bonus')
      + card(win, 'Win amount')
      + card(dep, 'Deposit amount');
  }
  setInterval(paintMoney, 1000);
})();
