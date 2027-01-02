const WEDGES = [
      /* House-heavy: ~65% loss/break-even, rare big wins */
      { label: '0x',            type: 'mult',    val: 0,     color: '#1e1b2e', text: '#94a3b8', weight: 38 },
      { label: '0.5x',          type: 'mult',    val: 0.5,   color: '#475569', text: '#e2e8f0', weight: 26 },
      { label: '1x',            type: 'mult',    val: 1,     color: '#2563eb', text: '#fff',    weight: 14 },
      { label: '1.5x',          type: 'mult',    val: 1.5,   color: '#0d9488', text: '#fff',    weight: 8  },
      { label: '2x',            type: 'mult',    val: 2,     color: '#0284c7', text: '#fff',    weight: 6  },
      { label: '3x',            type: 'mult',    val: 3,     color: '#ea580c', text: '#fff',    weight: 3  },
      { label: '5x',            type: 'mult',    val: 5,     color: '#7c3aed', text: '#fff',    weight: 2  },
      { label: '10x',           type: 'mult',    val: 10,    color: '#be185d', text: '#fff',    weight: 1  },
      { label: '20x',           type: 'mult',    val: 20,    color: '#dc2626', text: '#fef08a', weight: 1  },
      { label: 'JACKPOT MINI',  type: 'jackpot', jp: 'mini', color: '#16a34a', text: '#fef08a', weight: 2  },
      { label: 'JACKPOT MAJOR', type: 'jackpot', jp: 'major',color: '#9333ea', text: '#fef08a', weight: 1  },
      { label: 'GRAND',         type: 'jackpot', jp: 'grand',color: '#ca8a04', text: '#1a0624', weight: 1  }
    ];

    const SLICE_ANGLE = (Math.PI * 2) / WEDGES.length;
    const WEIGHTED_INDICES = [];
    WEDGES.forEach((w, i) => {
      for (let k = 0; k < w.weight; k++) WEIGHTED_INDICES.push(i);
    });

    let balance = 0;
    let selectedBet = 50;

    function syncBalanceFromChips(){
      try{
        if(window.LSChips){
          balance = Math.floor(Number(LSChips.getChips())||0);
          var el=document.getElementById('ls-hdr-chips');
          if(el) el.textContent=String(balance);
        }
      }catch(e){}
      updateUI();
    }
    function saveBalanceToChips(){
      try{
        if(window.LSChips){
          LSChips.saveChips(Math.floor(balance));
          var el=document.getElementById('ls-hdr-chips');
          if(el) el.textContent=String(Math.floor(balance));
        }
      }catch(e){}
    }
    function getSelectedBet(){
      var inp=document.getElementById('bet-input');
      var n=inp?parseInt(inp.value,10):selectedBet;
      if(isNaN(n)||n<10) n=10;
      n=Math.floor(n);
      if(n>balance) n=Math.max(10, Math.floor(balance));
      selectedBet=n;
      if(inp) inp.value=String(n);
      return n;
    }

    let lastWin = 0;
    let jackpots = { mini: 250.00, minor: 1000.00, major: 5000.00, grand: 25000.00 };
    let history = ['0x', '0.5x', '1x', '0x', '0.5x', '2x'];
    let wheelAngle = 0;
    let isSpinning = false;
    let autoSpin = false;
    let soundOn = true;
    let bulbPhase = 0;

    let audioCtx = null;
    function getCtx() {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function playTone(freq, dur, type = 'sine', vol = 0.1, endFreq = null) {
      if (!soundOn) return;
      const ctx = getCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    }

    const sfx = {
      pegTick: () => playTone(1250 + Math.random() * 250, 0.032, 'triangle', 0.08, 420),
      click: () => playTone(560, 0.04, 'sine', 0.06),
      win: () => [523, 659, 784].forEach((f, i) => setTimeout(() => playTone(f, 0.18, 'triangle', 0.12), i * 85)),
      jackpot: () => [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => setTimeout(() => playTone(f, 0.28, 'triangle', 0.15), i * 95)),
      lose: () => playTone(210, 0.3, 'sawtooth', 0.06, 120)
    };

    const canvas = document.getElementById('wheel-canvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    const pointerWrap = document.getElementById('pointer-wrap');
    const balanceDisplay = document.getElementById('balance-display');
    const lastWinDisplay = document.getElementById('last-win-display');
    const statusBar = document.getElementById('status-bar');
    const historyStrip = document.getElementById('history-strip');
    const spinBtn = document.getElementById('spin-btn');
    const autoBtn = document.getElementById('auto-btn');
    const winOverlay = document.getElementById('win-overlay');
    const winOverlayTitle = document.getElementById('win-overlay-title');
    const winOverlaySub = document.getElementById('win-overlay-sub');
    const winOverlayAmount = document.getElementById('win-overlay-amount');

    function drawWheel() {
      if (!canvas || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const R = w * 0.46;
      ctx.clearRect(0, 0, w, h);
      const bezelGrad = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R * 1.03);
      bezelGrad.addColorStop(0, '#451a03');
      bezelGrad.addColorStop(0.45, '#facc15');
      bezelGrad.addColorStop(0.78, '#a16207');
      bezelGrad.addColorStop(1, '#290d02');
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.03, 0, Math.PI * 2);
      ctx.fillStyle = bezelGrad;
      ctx.fill();
      const bulbCount = 24;
      for (let i = 0; i < bulbCount; i++) {
        const a = (i / bulbCount) * Math.PI * 2;
        const bx = cx + Math.cos(a) * (R * 0.965);
        const by = cy + Math.sin(a) * (R * 0.965);
        const isLit = (i + bulbPhase) % 2 === 0;
        ctx.beginPath();
        ctx.arc(bx, by, isLit ? 6.5 : 5, 0, Math.PI * 2);
        ctx.fillStyle = isLit ? '#fef9c3' : '#713f12';
        if (isLit) { ctx.shadowColor = '#fde047'; ctx.shadowBlur = 12; }
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(wheelAngle);
      WEDGES.forEach((wedge, i) => {
        const startA = i * SLICE_ANGLE;
        const endA = startA + SLICE_ANGLE;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, R * 0.895, startA, endA);
        ctx.closePath();
        ctx.fillStyle = wedge.color;
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.save();
        ctx.rotate(startA + SLICE_ANGLE / 2);
        ctx.fillStyle = wedge.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.font = wedge.label.length > 6 ? '900 14px Inter, sans-serif' : '900 22px Orbitron, sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 4;
        ctx.fillText(wedge.label, R * 0.81, 0);
        ctx.restore();
      });
      for (let i = 0; i < WEDGES.length; i++) {
        const a = i * SLICE_ANGLE;
        const px = Math.cos(a) * (R * 0.89);
        const py = Math.sin(a) * (R * 0.89);
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
      const hubOuter = ctx.createRadialGradient(cx - 10, cy - 10, 6, cx, cy, R * 0.21);
      hubOuter.addColorStop(0, '#ffffff';
      hubOuter.addColorStop(0.5, '#facc15');
      hubOuter.addColorStop(1, '#713f12');
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = hubOuter;
      ctx.fill();
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 3;
      ctx.stroke();
      const hubInner = ctx.createRadialGradient(cx - 6, cy - 6, 4, cx, cy, R * 0.14);
      hubInner.addColorStop(0, '#581c87';
      hubInner.addColorStop(1, '#1e062c');
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = hubInner;
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = '900 13px Bungee, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('WIN', cx, cy + 1);
    }

    setInterval(() => { bulbPhase = (bulbPhase + 1) % 2; drawWheel(); }, 360);

    function updateUI() {
      if (balanceDisplay) balanceDisplay.textContent = String(Math.floor(balance));
      if (lastWinDisplay) lastWinDisplay.textContent = `₹${Math.floor(lastWin)}`;
      var jpMini = document.getElementById('jp-mini');
      var jpMinor = document.getElementById('jp-minor');
      var jpMajor = document.getElementById('jp-major');
      var jpGrand = document.getElementById('jp-grand');
      if (jpMini) jpMini.textContent = `₹${jackpots.mini.toFixed(2)}`;
      if (jpMinor) jpMinor.textContent = `₹${jackpots.minor.toFixed(2)}`;
      if (jpMajor) jpMajor.textContent = `₹${jackpots.major.toFixed(2)}`;
      if (jpGrand) jpGrand.textContent = `₹${jackpots.grand.toFixed(2)}`;
      if (historyStrip) historyStrip.innerHTML = history.slice(0, 12).map(label => {
        let cls = 'bg-slate-800 text-slate-300 border-slate-600';
        if (label === 'GRAND') cls = 'bg-amber-500/25 text-amber-300 border-amber-400';
        else if (label === 'MAJOR' || label === '20x' || label === '10x') cls = 'bg-purple-500/25 text-purple-200 border-purple-400';
        else if (label === 'MINI' || label === '5x' || label === '3x') cls = 'bg-emerald-500/25 text-emerald-300 border-emerald-400';
        else if (label === '2x' || label === '1.5x') cls = 'bg-sky-500/25 text-sky-200 border-sky-400';
        else if (label === '0x' || label === '0.5x') cls = 'bg-slate-700 text-slate-400 border-slate-500';
        return `<span class="shrink-0 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cls}">${label}</span>`;
      }).join('');
    }

    function showWinBanner(title, sub, amountText) {
      if (!winOverlay) return;
      if (winOverlayTitle) winOverlayTitle.textContent = title;
      if (winOverlaySub) winOverlaySub.textContent = sub;
      if (winOverlayAmount) winOverlayAmount.textContent = amountText;
      winOverlay.classList.remove('hidden', 'win-pop-anim');
      void winOverlay.offsetWidth;
      winOverlay.classList.add('win-pop-anim');
      setTimeout(() => winOverlay.classList.add('hidden'), 2450);
    }

    function launchConfetti(count = 160) {
      const c = document.getElementById('confetti-canvas');
      if (!c) return;
      const cx = c.getContext('2d');
      c.width = window.innerWidth;
      c.height = window.innerHeight;
      const colors = ['#facc15', '#4ade80', '#38bdf8', '#c084fc', '#fb7185', '#ffffff'];
      const parts = Array.from({ length: count }, () => ({
        x: c.width / 2 + (Math.random() - 0.5) * 160,
        y: c.height * 0.35,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 10,
        size: 6 + Math.random() * 7,
        col: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * 360
      }));
      let f = 0;
      (function anim() {
        cx.clearRect(0, 0, c.width, c.height);
        parts.forEach(p => {
          p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.rot += 7;
          cx.save();
          cx.translate(p.x, p.y);
          cx.rotate((p.rot * Math.PI) / 180);
          cx.fillStyle = p.col;
          cx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.55);
          cx.restore();
        });
        if (++f < 140) requestAnimationFrame(anim);
        else cx.clearRect(0, 0, c.width, c.height);
      })();
    }

    function spinWheel() {
      if (isSpinning) return;
      if (balance < selectedBet) {
        if (statusBar) statusBar.textContent = 'Chips kam! Deposit karo.';
        autoSpin = false;
        if (autoBtn) { autoBtn.classList.remove('active'); autoBtn.textContent = 'Auto Spin'; }
        return;
      }
      isSpinning = true;
      if (spinBtn) spinBtn.disabled = true;
      selectedBet = getSelectedBet();
      if (balance < selectedBet) { if (statusBar) statusBar.textContent = 'Chips kam! Deposit karo.'; isSpinning=false; if (spinBtn) spinBtn.disabled=false; return; }
      balance -= selectedBet;
      saveBalanceToChips();
      lastWin = 0;
      jackpots.mini += selectedBet * 0.02;
      jackpots.minor += selectedBet * 0.03;
      jackpots.major += selectedBet * 0.05;
      jackpots.grand += selectedBet * 0.08;
      updateUI();
      if (statusBar) statusBar.textContent = 'Spinning... Good luck!';
      let winIdx;
      if (window.GameControl && GameControl.jackpotIndex) {
        var outcomes = WEDGES.map(function(w,i){
          var pay=0;
          if(w.type==='mult') pay=selectedBet*(w.val||0);
          else if(w.jp==='mini') pay=jackpots.mini;
          else if(w.jp==='major') pay=jackpots.major;
          else if(w.jp==='grand') pay=jackpots.grand;
          return {idx:i,pay:pay,weight:w.weight||1};
        });
        var ph=''; try{var u=JSON.parse(localStorage.getItem('joker_user')||'null'); if(u) ph=u.phone||'';}catch(e){}
        winIdx = GameControl.jackpotIndex(outcomes, selectedBet, ph);
      } else {
        winIdx = WEIGHTED_INDICES[Math.floor(Math.random() * WEIGHTED_INDICES.length)];
      }
      const targetPointerAngle = -Math.PI / 2;
      const wedgeCenterOffset = winIdx * SLICE_ANGLE + SLICE_ANGLE / 2;
      const desiredModAngle = ((targetPointerAngle - wedgeCenterOffset) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const currentModAngle = ((wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let delta = desiredModAngle - currentModAngle;
      if (delta <= 0) delta += Math.PI * 2;
      const extraSpins = (5 + Math.floor(Math.random() * 2)) * Math.PI * 2;
      const startAngle = wheelAngle;
      const endAngle = startAngle + extraSpins + delta;
      const duration = 4500;
      const startTime = performance.now();
      let lastPegStep = Math.floor(wheelAngle / SLICE_ANGLE);
      function step(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const ease = 1 - Math.pow(1 - t, 3.6);
        wheelAngle = startAngle + (endAngle - startAngle) * ease;
        const pegStep = Math.floor(wheelAngle / SLICE_ANGLE);
        if (pegStep !== lastPegStep) {
          lastPegStep = pegStep;
          sfx.pegTick();
          if (pointerWrap) {
            pointerWrap.style.transform = 'translateX(-50%) rotate(-24deg)';
            setTimeout(() => { pointerWrap.style.transform = 'translateX(-50%) rotate(0deg)'; }, 55);
          }
        }
        drawWheel();
        if (t < 1) requestAnimationFrame(step);
        else finishSpin(winIdx);
      }
      requestAnimationFrame(step);
    }

    function finishSpin(winIdx) {
      const wedge = WEDGES[winIdx];
      let winAmount = 0;
      if (wedge.type === 'jackpot') {
        if (wedge.jp === 'mini') {
          winAmount = jackpots.mini; jackpots.mini = 250.00; history.unshift('MINI');
          showWinBanner('🎉 MINI JACKPOT!', 'Progressive Prize', `+₹${Math.floor(winAmount)}`);
        } else if (wedge.jp === 'major') {
          winAmount = jackpots.major; jackpots.major = 5000.00; history.unshift('MAJOR');
          showWinBanner('💎 MAJOR JACKPOT!', 'Progressive Prize', `+₹${Math.floor(winAmount)}`);
        } else {
          winAmount = jackpots.grand; jackpots.grand = 25000.00; history.unshift('GRAND');
          showWinBanner('👑 GRAND JACKPOT!', 'MEGA WINNER!', `+₹${Math.floor(winAmount)}`);
        }
        sfx.jackpot(); launchConfetti(200);
        if (statusBar) statusBar.textContent = `🏆 HIT ${wedge.label}! Won ₹${Math.floor(winAmount)}!`;
      } else {
        winAmount = selectedBet * wedge.val;
        history.unshift(wedge.label);
        if (winAmount > selectedBet) {
          sfx.win();
          if (wedge.val >= 5) { launchConfetti(100); showWinBanner('🔥 BIG WIN!', `Landed on ${wedge.label}`, `+₹${Math.floor(winAmount)}`); }
          if (statusBar) statusBar.textContent = `✨ Landed on ${wedge.label}! Won ₹${Math.floor(winAmount)}`;
        } else if (winAmount === selectedBet) {
          if (statusBar) statusBar.textContent = '1x — break even';
        } else {
          sfx.lose();
          if (statusBar) statusBar.textContent = 'Landed on ' + wedge.label + ' — try again';
        }
      }
      if (history.length > 20) history.pop();
      balance = Math.floor(balance + winAmount);
      saveBalanceToChips();
      try{ if(window.LSChips) LSChips.pushHistory({game:'jackpot',result:winAmount>selectedBet?'win':'lose',bet:selectedBet,amount:winAmount>0?Math.floor(winAmount-selectedBet):-selectedBet}); }catch(e){}
      lastWin = winAmount;
      isSpinning = false;
      if (spinBtn) spinBtn.disabled = false;
      updateUI();
      if (autoSpin) {
        setTimeout(() => { if (autoSpin && !isSpinning) spinWheel(); }, winAmount > selectedBet ? 1500 : 750);
      }
    }

    if (spinBtn) spinBtn.addEventListener('click', spinWheel);

    document.querySelectorAll('.chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        let v = Number(btn.dataset.bet);
        if (v === -1) v = Math.max(10, Math.floor(balance));
        if (isNaN(v) || v < 10) v = 10;
        v = Math.floor(v);
        if (v > balance) v = Math.max(10, Math.floor(balance));
        selectedBet = v;
        const inp = document.getElementById('bet-input');
        if (inp) inp.value = String(v);
        document.querySelectorAll('.chip-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        sfx.click();
      });
    });
    const betInp = document.getElementById('bet-input');
    if (betInp) {
      betInp.addEventListener('change', () => { getSelectedBet(); });
      betInp.addEventListener('blur', () => { getSelectedBet(); });
    }
    const depBtn = document.getElementById('app-deposit-btn');
    if (depBtn) depBtn.addEventListener('click', () => {
      if (window.LSDeposit) LSDeposit.open();
      else if (window.openDeposit) openDeposit();
      else location.href = 'dashboard.html';
    });

    if (autoBtn) autoBtn.addEventListener('click', () => {
      autoSpin = !autoSpin;
      autoBtn.classList.toggle('active', autoSpin);
      autoBtn.textContent = autoSpin ? 'Stop Auto' : 'Auto Spin';
      if (autoSpin && !isSpinning) spinWheel();
    });

    var soundBtn = document.getElementById('sound-btn');
    if (soundBtn) soundBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      var onI = document.getElementById('sound-on-icon');
      var offI = document.getElementById('sound-off-icon');
      if (onI) onI.classList.toggle('hidden', !soundOn);
      if (offI) offI.classList.toggle('hidden', soundOn);
    });

    (function bootChips(){
      try {
        if (window.LSChips) {
          var u = null;
          try { u = LSChips.requireAuth(); } catch (e) {}
          if (u) syncBalanceFromChips();
          else {
            try { balance = Math.floor(Number(LSChips.getChips && LSChips.getChips()) || 0); } catch (e2) {}
            updateUI();
          }
        } else {
          updateUI();
        }
      } catch (e) {
        try { updateUI(); } catch (e3) {}
      }
      try { drawWheel(); } catch (e) { console.error('drawWheel', e); }
    })();
