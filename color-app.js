// ---- App State ----
    const ROUND_DURATION = 30;
    let balance = 0;
    const _lsUser = (function(){ try { return JSON.parse(localStorage.getItem('joker_user')||'null'); } catch(e){ return null; } })();
    if (!_lsUser || !_lsUser.phone) { location.href = 'login.html'; }
    else { balance = Number(_lsUser.chips) || 0; }

    let activeTab = 'Parity';
    let countdown = ROUND_DURATION;
    let timerInterval = null;
    const categories = ['Parity', 'Sapre', 'Bcone', 'Emerd'];
    const state = {};

    function initState() {
      const today = '20270101';
      categories.forEach((cat, idx) => {
        const basePeriod = parseInt(today + '000', 10) + (idx * 100) + 10;
        const history = [];
        for (let i = 1; i <= 6; i++) {
          const num = Math.floor(Math.random() * 10);
          history.push({
            period: String(basePeriod - i),
            price: String(31000 + Math.floor(Math.random() * 900)),
            number: num,
            colors: getColorsForNumber(num)
          });
        }
        state[cat] = { currentPeriod: basePeriod, history, bets: [] };
      });
    }

    function getColorsForNumber(num) {
      if (num === 0) return ['Red', 'Violet'];
      if (num === 5) return ['Green', 'Violet'];
      if ([1, 3, 7, 9].includes(num)) return ['Green'];
      return ['Red'];
    }

    const balanceDisplay = document.getElementById('balance-display');
    const periodDisplay = document.getElementById('period-display');
    const countdownDisplay = document.getElementById('countdown-display');
    const statusText = document.getElementById('status-text');
    const bettingControls = document.getElementById('betting-controls');
    const recordTitle = document.getElementById('record-title');
    const recordTbody = document.getElementById('record-tbody');
    const activeBetsBox = document.getElementById('active-bets-box');
    const activeBetsList = document.getElementById('active-bets-list');
    const activeBetsTotal = document.getElementById('active-bets-total');
    const betModal = document.getElementById('bet-modal');
    const betModalHeader = document.getElementById('bet-modal-header');
    const betModalTitle = document.getElementById('bet-modal-title');
    const qtyDisplay = document.getElementById('qty-display');
    const totalBetDisplay = document.getElementById('total-bet-display');
    let selectedBet = { type: 'color', value: 'Green', amount: 10, qty: 1 };

    function updateBalanceUI() {
      balanceDisplay.textContent = Math.floor(balance);
      try {
        var u = JSON.parse(localStorage.getItem('joker_user') || 'null');
        if (u && u.phone) {
          u.chips = Math.max(0, Math.floor(balance));
          localStorage.setItem('joker_user', JSON.stringify(u));
          var users = JSON.parse(localStorage.getItem('joker_users') || '{}');
          if (!users[u.phone]) users[u.phone] = { name: u.name || 'Player', chips: 0 };
          users[u.phone].chips = u.chips;
          localStorage.setItem('joker_users', JSON.stringify(users));
        }
      } catch (e) {}
    }

    function updateCountdownUI() {
      const secs = String(countdown).padStart(2, '0');
      countdownDisplay.textContent = `00 : ${secs}`;
      if (countdown <= 5) {
        countdownDisplay.classList.add('text-red-500');
        bettingControls.classList.add('bet-disabled');
        statusText.innerHTML = `<span class="w-2 h-2 rounded-full bg-red-500"></span> Locked (drawing soon...)`;
        statusText.className = 'text-red-500 font-medium flex items-center gap-1';
      } else {
        countdownDisplay.classList.remove('text-red-500');
        bettingControls.classList.remove('bet-disabled');
        statusText.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Open for predictions`;
        statusText.className = 'text-emerald-600 font-medium flex items-center gap-1';
      }
    }

    function renderActiveTab() {
      const catState = state[activeTab];
      periodDisplay.textContent = catState.currentPeriod;
      recordTitle.textContent = `${activeTab} Record`;
      recordTbody.innerHTML = '';
      catState.history.forEach(row => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 transition';
        const numColor = row.colors.includes('Green') ? 'text-[#1e8e3e]' : 'text-[#f4511e]';
        const dotsHtml = row.colors.map(c => {
          const cls = c === 'Green' ? 'dot-green' : c === 'Red' ? 'dot-red' : 'dot-violet';
          return `<span class="inline-block w-3 h-3 rounded-full ${cls} shadow-sm"></span>`;
        }).join(' ');
        tr.innerHTML = `
          <td class="py-2.5 px-2 font-mono text-xs text-slate-600">${row.period}</td>
          <td class="py-2.5 px-2 font-mono text-xs text-slate-600">${row.price}</td>
          <td class="py-2.5 px-2 font-bold text-sm ${numColor}">${row.number}</td>
          <td class="py-2.5 px-2 flex items-center justify-center gap-1.5">${dotsHtml}</td>
        `;
        recordTbody.appendChild(tr);
      });
      if (catState.bets.length === 0) {
        activeBetsBox.classList.add('hidden');
      } else {
        activeBetsBox.classList.remove('hidden');
        const total = catState.bets.reduce((sum, b) => sum + b.total, 0);
        activeBetsTotal.textContent = `Total: ₹${total.toFixed(2)}`;
        activeBetsList.innerHTML = catState.bets.map(b => `
          <span class="bg-white border border-amber-200 px-2 py-0.5 rounded-md text-slate-700 font-medium">
            ${b.type === 'color' ? b.value : '#' + b.value}: ₹${b.total}
          </span>
        `).join('');
      }
    }

    function showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      const toast = document.createElement('div');
      const bgMap = {
        success: 'bg-emerald-600 text-white',
        error: 'bg-red-600 text-white',
        info: 'bg-slate-800 text-white',
        win: 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white border border-emerald-400',
        loss: 'bg-gradient-to-r from-orange-600 to-red-500 text-white border border-red-400'
      };
      toast.className = `toast-animate px-4 py-3 rounded-xl shadow-xl text-sm font-medium text-center pointer-events-auto ${bgMap[type] || bgMap.info}`;
      toast.innerHTML = message;
      container.appendChild(toast);
      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
      }, 3200);
    }

    // ---- House edge ~10%: per-user win/loss control ----
    var HOUSE_EDGE = 0.10;
    var RTP = 1 - HOUSE_EDGE;

    function colorStatsKey() {
      try {
        var u = JSON.parse(localStorage.getItem('joker_user') || 'null');
        if (u && u.phone) return 'ls_color_stats_' + String(u.phone);
      } catch (e) {}
      return 'ls_color_stats_guest';
    }

    function loadColorStats() {
      try {
        var s = JSON.parse(localStorage.getItem(colorStatsKey()) || '{}');
        return {
          wagered: Number(s.wagered) || 0,
          paid: Number(s.paid) || 0,
          rounds: Number(s.rounds) || 0,
          wins: Number(s.wins) || 0
        };
      } catch (e) {
        return { wagered: 0, paid: 0, rounds: 0, wins: 0 };
      }
    }

    function saveColorStats(st) {
      try { localStorage.setItem(colorStatsKey(), JSON.stringify(st)); } catch (e) {}
    }

    function payoutForNumber(bets, winningNumber) {
      var winningColors = getColorsForNumber(winningNumber);
      var totalWon = 0;
      bets.forEach(function (bet) {
        if (bet.type === 'number') {
          if (parseInt(bet.value, 10) === winningNumber) totalWon += bet.total * 9;
        } else if (bet.type === 'color') {
          if (bet.value === 'Green') {
            if (winningNumber === 5) totalWon += bet.total * 1.5;
            else if (winningColors.indexOf('Green') >= 0) totalWon += bet.total * 2;
          } else if (bet.value === 'Red') {
            if (winningNumber === 0) totalWon += bet.total * 1.5;
            else if (winningColors.indexOf('Red') >= 0) totalWon += bet.total * 2;
          } else if (bet.value === 'Violet') {
            if (winningColors.indexOf('Violet') >= 0) totalWon += bet.total * 4.5;
          }
        }
      });
      return totalWon;
    }

    function pickControlledNumber(bets) {
      if (!bets || !bets.length) return Math.floor(Math.random() * 10);

      var periodBet = 0;
      for (var i = 0; i < bets.length; i++) periodBet += bets[i].total;

      var st = loadColorStats();
      var wageredAfter = st.wagered + periodBet;
      var targetPaid = wageredAfter * RTP;
      var room = targetPaid - st.paid;
      var userRtp = st.wagered > 50 ? (st.paid / st.wagered) : RTP;
      var deepLoss = st.wagered >= 150 && userRtp < 0.60;
      var mildLoss = st.wagered >= 80 && userRtp < 0.78;
      var userAhead = st.wagered >= 80 && userRtp > (RTP + 0.04);
      var bigBet = periodBet >= 200;
      var midBet = periodBet >= 80 && periodBet < 200;

      var candidates = [];
      for (var n = 0; n <= 9; n++) {
        var pay = payoutForNumber(bets, n);
        var score = 0;

        if (pay === 0) score += 28;
        if (pay > 0 && pay <= periodBet * 1.15) score += 12;
        if (pay > periodBet * 1.15 && pay <= periodBet * 2.2) score += 4;
        if (pay > periodBet * 2.2) score -= 35;
        if (pay > periodBet * 4) score -= 70;
        if (pay > periodBet * 7) score -= 120;

        if (pay <= Math.max(0, room) + periodBet * 0.08) score += 22;
        if (pay > room + periodBet * 0.35) score -= 40;

        if (bigBet) {
          if (pay === 0) score += 40;
          if (pay > periodBet * 0.5) score -= 50;
        } else if (midBet) {
          if (pay === 0) score += 18;
          if (pay > periodBet * 2) score -= 30;
        } else {
          if (pay > 0 && pay <= periodBet * 2.1) score += 10;
        }

        if (deepLoss) {
          if (pay > 0 && pay <= periodBet * 2.0) score += 28;
          if (pay === 0) score -= 8;
        } else if (mildLoss) {
          if (pay > 0 && pay <= periodBet * 1.6) score += 12;
        }

        if (userAhead) {
          if (pay === 0) score += 32;
          if (pay > periodBet) score -= 40;
        }

        score += Math.random() * 14;
        candidates.push({ n: n, pay: pay, score: score });
      }

      candidates.sort(function (a, b) { return b.score - a.score; });
      var top = candidates.slice(0, 4);
      var sum = 0;
      for (var t = 0; t < top.length; t++) sum += Math.max(1, top[t].score + 8);
      var r = Math.random() * sum;
      var acc = 0;
      for (var j = 0; j < top.length; j++) {
        acc += Math.max(1, top[j].score + 8);
        if (r <= acc) return top[j].n;
      }
      return top[0].n;
    }

    function resolveRound(cat) {
      const catState = state[cat];
      const winningNumber = pickControlledNumber(catState.bets);
      const winningColors = getColorsForNumber(winningNumber);
      const simulatedPrice = String(31000 + Math.floor(Math.random() * 999));
      let totalWon = 0;
      let totalBet = 0;
      const hadBets = catState.bets.length > 0;
      totalWon = payoutForNumber(catState.bets, winningNumber);
      catState.bets.forEach(bet => { totalBet += bet.total; });
      if (totalWon > 0) {
        balance += totalWon;
        updateBalanceUI();
      }
      if (hadBets) {
        var st = loadColorStats();
        st.wagered = (Number(st.wagered) || 0) + totalBet;
        st.paid = (Number(st.paid) || 0) + totalWon;
        st.rounds = (Number(st.rounds) || 0) + 1;
        if (totalWon > 0) st.wins = (Number(st.wins) || 0) + 1;
        saveColorStats(st);
      }
      try {
        var u = JSON.parse(localStorage.getItem('joker_user')||'{}');
        if (hadBets && u && u.phone) {
          var delta = totalWon - totalBet;
          var hist = JSON.parse(localStorage.getItem('joker_history')||'[]');
          if (!Array.isArray(hist)) hist = [];
          hist.unshift({
            time: new Date().toISOString(),
            phone: u.phone,
            result: totalWon > 0 ? 'win' : 'lose',
            bet: totalBet,
            chipsChange: delta,
            players: 1,
            game: 'color',
            period: String(catState.currentPeriod)
          });
          localStorage.setItem('joker_history', JSON.stringify(hist.slice(0, 80)));
        }
      } catch (e) {}
      catState.history.unshift({
        period: String(catState.currentPeriod),
        price: simulatedPrice,
        number: winningNumber,
        colors: winningColors
      });
      if (catState.history.length > 15) catState.history.pop();
      if (cat === activeTab) {
        if (hadBets) {
          if (totalWon > 0) {
            showToast(`🎉 <strong>YOU WON ₹${totalWon.toFixed(2)}!</strong><br/>Result: <b>${winningNumber}</b> (${winningColors.join(' + ')})`, 'win');
          } else {
            showToast(`Result: <b>${winningNumber}</b> (${winningColors.join(' + ')})<br/>Better luck next period! (-₹${totalBet.toFixed(2)})`, 'loss');
          }
        } else {
          showToast(`${cat} #${catState.currentPeriod}: <b>${winningNumber}</b> (${winningColors.join(' + ')})`, 'info');
        }
      }
      catState.currentPeriod += 1;
      catState.bets = [];
      renderActiveTab();
    }

    function startTimer() {
      if (timerInterval) clearInterval(timerInterval);
      timerInterval = setInterval(() => {
        countdown -= 1;
        if (countdown <= 0) {
          resolveRound(activeTab);
          countdown = ROUND_DURATION;
        }
        updateCountdownUI();
      }, 1000);
    }

    function openBetModal(type, value) {
      if (countdown <= 5) {
        showToast('Betting is locked for the final 5 seconds.', 'error');
        return;
      }
      selectedBet = { type, value, amount: 10, qty: 1 };
      qtyDisplay.textContent = '1';
      updateAmountButtons(10);
      updateTotalBet();
      if (type === 'color') {
        betModalTitle.textContent = `Join ${value}`;
        const headerBg = value === 'Green' ? 'bg-[#1e8e3e]' : value === 'Violet' ? 'bg-[#6f42c1]' : 'bg-[#f4511e]';
        betModalHeader.className = `${headerBg} text-white px-5 py-3.5 flex items-center justify-between`;
      } else {
        betModalTitle.textContent = `Select Number ${value}`;
        betModalHeader.className = `bg-[#0d8cf0] text-white px-5 py-3.5 flex items-center justify-between`;
      }
      betModal.classList.remove('hidden');
      betModal.classList.add('flex');
    }

    function closeBetModal() {
      betModal.classList.add('hidden');
      betModal.classList.remove('flex');
    }

    function updateAmountButtons(selectedAmount) {
      document.querySelectorAll('.amount-btn').forEach(btn => {
        const amt = parseInt(btn.dataset.amount, 10);
        if (amt === selectedAmount) {
          btn.className = 'amount-btn py-2 rounded-lg border-2 border-[#0d8cf0] bg-blue-50 text-[#0d8cf0] font-bold text-sm transition';
        } else {
          btn.className = 'amount-btn py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition';
        }
      });
    }

    function updateTotalBet() {
      const total = selectedBet.amount * selectedBet.qty;
      totalBetDisplay.textContent = `₹ ${total.toFixed(2)}`;
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach(b => {
          b.className = 'tab-btn py-3 text-sm font-medium text-slate-500 border-b-2 border-transparent hover:text-slate-700 transition';
        });
        btn.className = 'tab-btn py-3 text-sm font-semibold text-[#0d8cf0] border-b-2 border-[#0d8cf0] transition';
        renderActiveTab();
      });
    });

    document.querySelectorAll('.bet-trigger').forEach(btn => {
      btn.addEventListener('click', () => {
        openBetModal(btn.dataset.betType, btn.dataset.betValue);
      });
    });

    document.querySelectorAll('.amount-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedBet.amount = parseInt(btn.dataset.amount, 10);
        updateAmountButtons(selectedBet.amount);
        updateTotalBet();
      });
    });

    document.getElementById('qty-minus').addEventListener('click', () => {
      if (selectedBet.qty > 1) {
        selectedBet.qty -= 1;
        qtyDisplay.textContent = selectedBet.qty;
        updateTotalBet();
      }
    });
    document.getElementById('qty-plus').addEventListener('click', () => {
      if (selectedBet.qty < 50) {
        selectedBet.qty += 1;
        qtyDisplay.textContent = selectedBet.qty;
        updateTotalBet();
      }
    });

    document.getElementById('confirm-bet-btn').addEventListener('click', () => {
      const total = selectedBet.amount * selectedBet.qty;
      if (total > balance) {
        showToast('Chips kam hain. Deposit karke balance badhao.', 'error');
        return;
      }
      balance -= total;
      updateBalanceUI();
      state[activeTab].bets.push({
        type: selectedBet.type,
        value: selectedBet.value,
        amount: selectedBet.amount,
        qty: selectedBet.qty,
        total
      });
      closeBetModal();
      renderActiveTab();
      showToast(`Bet placed: <b>${selectedBet.type === 'color' ? selectedBet.value : '#' + selectedBet.value}</b> (₹${total.toFixed(2)})`, 'success');
    });

    document.getElementById('close-bet-modal').addEventListener('click', closeBetModal);
    document.getElementById('cancel-bet-btn').addEventListener('click', closeBetModal);

    document.getElementById('recharge-btn').addEventListener('click', () => {
      location.href = 'dashboard.html';
    });

    document.getElementById('refresh-balance-btn').addEventListener('click', () => {
      updateBalanceUI();
      showToast('Balance refreshed.', 'info');
    });

    document.getElementById('instant-result-btn').addEventListener('click', () => {
      resolveRound(activeTab);
      countdown = ROUND_DURATION;
      updateCountdownUI();
    });

    const rulesModal = document.getElementById('rules-modal');
    document.getElementById('rules-btn').addEventListener('click', () => {
      rulesModal.classList.remove('hidden');
      rulesModal.classList.add('flex');
    });
    const closeRules = () => {
      rulesModal.classList.add('hidden');
      rulesModal.classList.remove('flex');
    };
    document.getElementById('close-rules-modal').addEventListener('click', closeRules);
    document.getElementById('close-rules-btn').addEventListener('click', closeRules);

    const winView = document.getElementById('win-view');
    const placeholderView = document.getElementById('placeholder-view');
    const placeholderTitle = document.getElementById('placeholder-title');
    const placeholderIcon = document.getElementById('placeholder-icon');

    function switchBottomTab(tabName) {
      if (tabName === 'Home' || tabName === 'My') {
        location.href = 'dashboard.html';
        return;
      }
      if (tabName === 'Search') {
        location.href = 'games.html';
        return;
      }
      document.querySelectorAll('.nav-btn').forEach(b => {
        const isActive = b.dataset.nav === tabName;
        b.classList.toggle('text-[#0d8cf0]', isActive);
        b.classList.toggle('text-slate-500', !isActive);
        b.querySelector('span').classList.toggle('font-semibold', isActive);
      });
      if (tabName === 'Win') {
        winView.classList.remove('hidden');
        placeholderView.classList.add('hidden');
      } else {
        winView.classList.add('hidden');
        placeholderView.classList.remove('hidden');
        placeholderTitle.textContent = tabName;
        placeholderIcon.innerHTML = `<span class="text-xl font-bold">${tabName[0]}</span>`;
      }
    }

    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchBottomTab(btn.dataset.nav));
    });

    initState();
    updateBalanceUI();
    renderActiveTab();
    updateCountdownUI();
    startTimer();
