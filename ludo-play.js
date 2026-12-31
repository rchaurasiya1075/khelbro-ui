(function(){
  var user = null;
  try { user = JSON.parse(localStorage.getItem('joker_user')); } catch(e) {}
  if (!user || !user.phone) {
    setTimeout(function(){ location.href = 'login.html'; }, 100);
  }
  try {
    var _u = JSON.parse(localStorage.getItem('joker_user')||'{}');
    var _us = JSON.parse(localStorage.getItem('joker_users')||'{}');
    if (_u.phone && _us[_u.phone]) _u.chips = Number(_us[_u.phone].chips)||0;
    var hc = document.getElementById('hdrChips');
    if (hc) hc.textContent = Number(_u.chips)||0;
  } catch(e) {}
  try {
    var _m = JSON.parse(localStorage.getItem('ls_maintenance') || '{}');
    if (_m.all || _m.ludo) {
      alert('Maintenance: ' + (_m.msg || 'Game temporarily closed'));
      location.href = 'dashboard.html';
    }
  } catch(e) {}

  var HEX = {red:'#ef4444',green:'#22c55e',yellow:'#eab308',blue:'#3b82f6'};
  function gameMode(){
    try {
      var s = JSON.parse(localStorage.getItem('ls_game_settings')||'{}');
      return s.mode || 'fair';
    } catch(e){ return 'fair'; }
  }
  function smartDice(){
    var mode = gameMode();
    var r = Math.random();
    if (mode === 'fair') return 1 + Math.floor(Math.random()*6);
    if (mode === 'house') {
      if (r < 0.88) return 1 + Math.floor(Math.random()*6);
      return 1 + Math.floor(Math.random()*6);
    }
    if (r < 0.15) return 6;
    if (r < 0.30) return 1;
    return 2 + Math.floor(Math.random()*4);
  }
  var bet = 100, pc = 2, players = [], cur = 0, dice = 0, canRoll = true, over = false, sixCount = 0, missed = 0, autoThis = false, turnTimer = null, turnLeft = 60;
  window.setPC = function(n){
    pc = n;
    var b2 = document.getElementById('b2'), b4 = document.getElementById('b4');
    if (b2) b2.classList.toggle('on', n===2);
    if (b4) b4.classList.toggle('on', n===4);
  };

  var PATH = [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
  var ENTRY = {red:0,green:13,yellow:26,blue:39};
  var SAFE = [0,8,13,21,26,34,39,47];

  var audioCtx = null;
  function tone(freq, dur, type, vol){
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.06, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + dur);
    } catch(e) {}
  }
  function seq(list, gap, type, vol){ list.forEach(function(f,i){ setTimeout(function(){ tone(f, 0.1, type, vol); }, i*gap); }); }
  function sndDice(){ seq([220,340,180,300,200,380,260], 75, 'square', 0.035); }
  function sndSix(){ seq([660,880,1320], 90, 'triangle', 0.09); }
  function sndStep(){ tone(520, 0.07, 'sine', 0.08); }
  function sndCut(){ seq([900,650,450,300,180,90], 55, 'sawtooth', 0.08); }
  function sndHome(){ seq([523,784,1046], 100, 'triangle', 0.08); }
  function sndWin(){ seq([523,659,784,1046], 110, 'triangle', 0.07); }
  function sndLose(){ seq([220,140], 170, 'sine', 0.05); }
  var DICE_DOTS = {1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  function pips(n){
    var on = DICE_DOTS[n] || [], h = '';
    for (var i=0;i<9;i++) h += '<div class="pip'+(on.indexOf(i)>=0?' on':'')+'"></div>';
    return h;
  }
  function showDice(n){
    var box = document.getElementById('die'+cur);
    if (players[cur]) players[cur].last = n;
    if (box) box.innerHTML = pips(n);
  }
  function animateRoll(done){
    var box = document.getElementById('die'+cur);
    if (!box) { dice = smartDice(); if(done)done(); return; }
    box.classList.remove('spin'); void box.offsetWidth; box.classList.add('spin');
    sndDice();
    var t = setInterval(function(){ showDice(Math.floor(Math.random()*6)+1); }, 90);
    setTimeout(function(){
      clearInterval(t); box.classList.remove('spin');
      dice = smartDice(); showDice(dice); done();
    }, 650);
  }
  function refreshUser(){
    try { user = JSON.parse(localStorage.getItem('joker_user')); } catch(e) { user = null; }
    if (!user || !user.phone) return user;
    var users = {};
    try { users = JSON.parse(localStorage.getItem('joker_users') || '{}'); } catch(e) {}
    if (users[user.phone] && users[user.phone].chips != null) {
      user.chips = Number(users[user.phone].chips) || 0;
      user.name = users[user.phone].name || user.name;
      localStorage.setItem('joker_user', JSON.stringify(user));
    } else {
      user.chips = Number(user.chips) || 0;
    }
    return user;
  }

  window.goMatch = function(){
    refreshUser();
    var chips = Number(user && user.chips) || 0;
    if (chips < bet) { alert('Itne chips nahi hain (need '+bet+')'); return; }
    try { var m=JSON.parse(localStorage.getItem('ls_maintenance')||'{}'); if(m.all||m.ludo){ alert('Maintenance: '+(m.msg||'closed')); return; } } catch(e) {}
    document.getElementById('s2').classList.remove('on');
    document.getElementById('s3').classList.add('on');

    players = [];
    players.push({name:(user && user.name) || 'You', color:'blue', bot:false, tokens:[-1,-1,-1,-1], done:0});
    var cols = pc===2 ? ['green'] : ['red','green','yellow'];
    var shown = cols.map(function(c,i){
      var nm = pc===2 ? 'Bot' : ('Bot ' + (i+1));
      players.push({name:nm, color:c, bot:true, tokens:[-1,-1,-1,-1], done:0});
      return nm;
    });

    var el = document.getElementById('matchNames');
    el.textContent = '';
    var i = 0;
    var t = setInterval(function(){
      if (i < shown.length) {
        el.innerHTML += (el.innerHTML ? ' • ' : '') + shown[i];
        i++;
      } else {
        clearInterval(t);
        setTimeout(beginGame, 800 + Math.random()*500);
      }
    }, 600 + Math.random()*300);
  };

  function beginGame(){
    document.getElementById('s3').classList.remove('on');
    document.getElementById('game').style.display = 'block';
    cur = 0; over = false;
    buildBoard();
    renderToks();
    renderBar();
    status(players[0].bot ? 'Bot playing…' : 'Aapki baari — Roll dice');
    updBtn();
    if (players[0].bot) setTimeout(botTurn, 1000 + Math.random()*600);
  }

  function buildBoard(){
    var b = document.getElementById('board');
    b.innerHTML = '';
    for (var r=0; r<15; r++) for (var c=0; c<15; c++) {
      var d = document.createElement('div');
      d.className = 'cell';
      d.id = 'c'+r+'_'+c;
      if (r<=5 && c<=5) d.classList.add('rh');
      if (r<=5 && c>=9) d.classList.add('gh');
      if (r>=9 && c>=9) d.classList.add('yh');
      if (r>=9 && c<=5) d.classList.add('bh');
      if ((r===6||r===8) && c>=0 && c<=14) d.classList.add('sf');
      if ((c===6||c===8) && r>=0 && r<=14) d.classList.add('sf');
      if (c===7 && r>=1 && r<=5) d.classList.add('pg');
      if (r===7 && c>=9 && c<=13) d.classList.add('py');
      if (c===7 && r>=9 && r<=13) d.classList.add('pb');
      if (r===7 && c>=1 && c<=5) d.classList.add('pr');
      if (r>=6 && r<=8 && c>=6 && c<=8) d.classList.add('ct');
      if (r===7 && c===7) d.classList.add('hub');
      d.style.gridRow = r+1; d.style.gridColumn = c+1;
      b.appendChild(d);
    }
    [['red',1,1],['green',1,10],['yellow',10,10],['blue',10,1]].forEach(function(h){
      var box = document.createElement('div');
      box.className = 'home';
      box.style.gridArea = (h[1]+1)+' / '+(h[2]+1)+' / span 4 / span 4';
      for (var i=0;i<4;i++){ var sl=document.createElement('div'); sl.className='slot '+h[0]; sl.id='y'+h[0]+i; box.appendChild(sl); }
      b.appendChild(box);
    });
    SAFE.forEach(function(si){
      var p = PATH[si];
      if (!p) return;
      var cell = document.getElementById('c'+p[0]+'_'+p[1]);
      if (cell) cell.classList.add('star');
    });
  }

  function cellPos(color, prog){
    if (prog < 0) return null;
    if (prog <= 50) {
      var idx = (ENTRY[color] + prog) % 52;
      return PATH[idx];
    }
    var hs = prog - 51;
    if (color==='red') return [7, 1+hs];
    if (color==='green') return [1+hs, 7];
    if (color==='yellow') return [7, 13-hs];
    if (color==='blue') return [13-hs, 7];
    return null;
  }

  function tokenCell(pi, ti){
    var p = players[pi]; if (!p) return null;
    var prog = p.tokens[ti];
    if (prog < 0) return document.getElementById('y'+p.color+ti);
    var pos = cellPos(p.color, prog);
    if (!pos) return null;
    return document.getElementById('c'+pos[0]+'_'+pos[1]);
  }
  function layoutStacks(){
    document.querySelectorAll('.cell, .slot').forEach(function(c){
      var L = c.querySelectorAll('.tok');
      L.forEach(function(t){ t.style.width=''; t.style.height=''; t.style.left=''; t.style.top=''; t.style.transform=''; });
      if (L.length < 2) return;
      L.forEach(function(t,i){
        t.style.width = t.style.height = '55%';
        t.style.left = (i%2)*45+'%';
        t.style.top = (Math.floor(i/2)%2)*45+'%';
      });
    });
  }
  function renderToks(){
    document.querySelectorAll('.tok').forEach(function(t){ t.remove(); });
    players.forEach(function(p, pi){
      p.tokens.forEach(function(prog, ti){
        var cell = tokenCell(pi, ti);
        if (!cell) return;
        var t = document.createElement('div');
        t.className = 'tok ' + p.color;
        t.dataset.pi = String(pi);
        t.dataset.ti = String(ti);
        t.onclick = function(){ tokClick(pi, ti); };
        cell.appendChild(t);
      });
    });
    layoutStacks();
  }
  function hopToken(pi, ti, done){
    var tok = document.querySelector('.tok[data-pi="'+pi+'"][data-ti="'+ti+'"]');
    var cell = tokenCell(pi, ti);
    if (!tok || !cell) { renderToks(); if (done) done(); return; }
    var from = tok.getBoundingClientRect();
    tok.style.width=''; tok.style.height=''; tok.style.left=''; tok.style.top='';
    cell.appendChild(tok);
    layoutStacks();
    var to = tok.getBoundingClientRect();
    var dx = from.left - to.left, dy = from.top - to.top;
    if (Math.abs(dx) + Math.abs(dy) < 2) { if (done) done(); return; }
    tok.style.transition = 'none';
    tok.style.transform = 'translate('+dx+'px,'+dy+'px)';
    tok.style.zIndex = '20';
    void tok.offsetWidth;
    tok.style.transition = 'transform 0.18s linear';
    tok.style.transform = 'translate(0,0)';
    var finished = false;
    function end(){
      if (finished) return; finished = true;
      tok.style.transition = '';
      tok.style.transform = '';
      tok.style.zIndex = '';
      layoutStacks();
      if (done) done();
    }
    tok.addEventListener('transitionend', end, { once: true });
    setTimeout(end, 220);
  }

  function seatName(p){ return p.bot ? 'Bot' : (p.name||'You').split(' ')[0]; }
  function renderBar(){
    var map = {red:'seatTL', green:'seatTR', blue:'seatBL', yellow:'seatBR'};
    ['seatTL','seatTR','seatBL','seatBR'].forEach(function(id){
      var el = document.getElementById(id);
      if (el) el.innerHTML = '';
    });
    players.forEach(function(p, i){
      var el = document.getElementById(map[p.color]);
      if (!el) return;
      var nm = seatName(p);
      el.innerHTML = '<div class="pcard'+(i===cur?' act':'')+'"><div class="av" style="background:'+HEX[p.color]+'">'+nm.charAt(0)+'</div><div><div class="nm">'+nm+'</div><div class="sc">'+p.done+'/4 home</div></div></div>'
        + '<div class="dice'+(i===cur?' on':'')+'" id="die'+i+'" onclick="rollFor('+i+')">'+pips(p.last||0)+'</div>';
    });
  }

  function status(m, highlight){
    var el = document.getElementById('status');
    el.textContent = m;
    el.className = 'st' + (highlight ? ' highlight' : '');
  }
  function updBtn(){
    var b = document.getElementById('btnRoll');
    if (!b) return;
    var p = players[cur];
    var nm = p ? seatName(p) : '';
    if (over) { b.disabled = true; b.textContent = 'Game over'; return; }
    b.disabled = !p || p.bot || !canRoll;
    b.textContent = nm;
  }

  window.rollFor = function(i){ if (i === cur) window.roll(); };
  window.roll = function(){
    if (!canRoll || over) return;
    if (players[cur] && players[cur].bot) return;
    missed = 0;
    autoThis = false;
    clearTurnTimer();
    canRoll = false;
    var b = document.getElementById('btnRoll');
    if (b) { b.disabled = true; b.textContent = players[cur] ? seatName(players[cur]) : ''; }
    animateRoll(afterRoll);
  };

  function afterRoll(){
    var p = players[cur];
    if (dice === 6) {
      sndSix();
      sixCount++;
      if (sixCount >= 3) {
        status('3 sixes! Turn cancel ho gaya', true);
        sixCount = 0;
        setTimeout(next, 1100);
        return;
      }
    } else sixCount = 0;

    var mov = movable(p, dice);
    if (!mov.length) {
      status((p.bot ? 'Bot ke' : 'Aapke') + ' paas koi move nahi');
      setTimeout(next, 1000 + Math.random()*400);
      return;
    }

    if (p.bot || autoThis) {
      var thinkTime = p.bot ? (900 + Math.random()*1600) : 350;
      status((p.bot ? 'Bot playing' : 'Auto') + (autoThis ? ' ' + missed + '/5' : '') + '…', true);
      setTimeout(function(){
        var choice = smartBotChoice(p, mov, dice);
        autoThis = false;
        doMove(cur, choice, dice);
      }, thinkTime);
    } else if (mov.length === 1) {
      status('Goti chal rahi hai...', true);
      setTimeout(function(){ doMove(cur, mov[0], dice); }, 250);
    } else {
      mov.forEach(function(ti){
        document.querySelectorAll('.tok[data-pi="'+cur+'"][data-ti="'+ti+'"]').forEach(function(t){
          t.classList.add('sel');
        });
      });
      status('Goti chuno', true);
      var b = document.getElementById('btnRoll');
      if (b) b.textContent = 'Goti chuno';
      armTurnTimer();
    }
  }

  function movable(p, d){
    var L = [];
    p.tokens.forEach(function(pg, ti){
      if (pg < 0) { if (d === 6) L.push(ti); }
      else if (pg + d <= 56) L.push(ti);
    });
    return L;
  }

  function danger(p, pos){
    if (pos < 0 || pos > 50) return false;
    var idx = (ENTRY[p.color] + pos) % 52;
    if (SAFE.indexOf(idx) !== -1) return false;
    return players.some(function(op){
      return op !== p && op.tokens.some(function(o){
        if (o < 0 || o > 50) return false;
        var gap = (idx - (ENTRY[op.color] + o) % 52 + 52) % 52;
        return gap >= 1 && gap <= 6 && o + gap <= 50;
      });
    });
  }
  function canCut(p, pos){
    if (pos > 50) return false;
    var idx = (ENTRY[p.color] + pos) % 52;
    if (SAFE.indexOf(idx) !== -1) return false;
    return players.some(function(op){
      return op !== p && op.tokens.some(function(o){
        return o >= 0 && o <= 50 && (ENTRY[op.color] + o) % 52 === idx;
      });
    });
  }
  function smartBotChoice(p, mov, d){
    var best = mov[0], top = -1e9;
    mov.forEach(function(ti){
      var pg = p.tokens[ti], to = pg < 0 ? 0 : pg + d;
      var risk = danger(p, to), s = to;
      if (canCut(p, to)) s += 100000;
      else if (danger(p, pg) && !risk) s += 50000 + pg * 10;
      else if (to === 56 || (pg <= 50 && to > 50)) s += 20000;
      else if (pg < 0) s += 10000;
      else if (to <= 50 && SAFE.indexOf((ENTRY[p.color] + to) % 52) !== -1) s += 5000;
      if (risk) s -= 3000 + to * 10;
      if (s > top) { top = s; best = ti; }
    });
    return best;
  }

  function tokClick(pi, ti){
    if (over || players[cur].bot || pi !== cur || canRoll) return;
    var mov = movable(players[cur], dice);
    if (mov.indexOf(ti) === -1) return;
    document.querySelectorAll('.tok.sel').forEach(function(t){ t.classList.remove('sel'); });
    doMove(pi, ti, dice);
  }

  function doMove(pi, ti, d){
    var p = players[pi];
    var pg = p.tokens[ti];
    var steps = [];
    if (pg < 0) steps = [0];
    else for (var s = pg + 1; s <= pg + d; s++) steps.push(s);
    var k = 0;
    function hop(){
      p.tokens[ti] = steps[k];
      sndStep();
      hopToken(pi, ti, function(){
        k++;
        if (k < steps.length) hop();
        else land(pi, ti, d);
      });
    }
    hop();
  }
  function land(pi, ti, d){
    var p = players[pi];
    if (p.tokens[ti] === 56) { p.done++; sndHome(); }

    var captured = false;
    if (p.tokens[ti] >= 0 && p.tokens[ti] <= 50) {
      var pathIdx = (ENTRY[p.color] + p.tokens[ti]) % 52;
      var isSafe = SAFE.indexOf(pathIdx) !== -1;
      if (!isSafe) {
        var my = cellPos(p.color, p.tokens[ti]);
        players.forEach(function(op, oi){
          if (oi === pi) return;
          op.tokens.forEach(function(opg, oti){
            if (opg < 0 || opg > 50) return;
            var opPos = cellPos(op.color, opg);
            if (opPos && my && opPos[0]===my[0] && opPos[1]===my[1]) {
              op.tokens[oti] = -1;
              captured = true;
              sndCut();
              status((p.bot?'Bot':'Aap') + ' ne goti kaati!', true);
            }
          });
        });
      }
    }

    renderToks();
    renderBar();

    if (p.done >= 4) {
      setTimeout(function(){ endGame(pi); }, 600);
      return;
    }

    saveLive();
    var reached = p.tokens[ti] === 56;
    if (d === 6 || captured || reached) {
      if (d !== 6) sixCount = 0;
      dice = 0;
      canRoll = true;
      status((p.bot?'Bot':(captured?'Aap ne goti kaati':reached?'Goti ghar pahunchi':'6 aaya')) + ', ek aur chance', true);
      updBtn();
      if (p.bot) setTimeout(botTurn, 850 + Math.random()*500);
      else armTurnTimer();
      return;
    }
    next();
  }

  function next(){
    cur = (cur + 1) % players.length;
    canRoll = true;
    dice = 0;
    sixCount = 0;
    renderBar();
    var p = players[cur];
    status(p.bot ? 'Bot playing…' : 'Aapki baari — dice dabao');
    updBtn();
    saveLive();
    if (p.bot && !over) setTimeout(botTurn, 700 + Math.random()*900);
    else armTurnTimer();
  }

  function clearTurnTimer(){
    if (turnTimer) { clearInterval(turnTimer); turnTimer = null; }
  }
  function armTurnTimer(){
    clearTurnTimer();
    var p = players[cur];
    if (over || !p || p.bot) return;
    turnLeft = 60;
    turnTimer = setInterval(function(){
      if (over) { clearTurnTimer(); return; }
      turnLeft--;
      var b = document.getElementById('btnRoll');
      if (b) b.textContent = seatName(players[cur]) + ' ' + turnLeft + 's';
      if (turnLeft <= 0) {
        clearTurnTimer();
        missed++;
        if (missed >= 5) { forfeit(); return; }
        autoUserTurn();
      }
    }, 1000);
  }
  function autoUserTurn(){
    if (over || !players[cur] || players[cur].bot) return;
    autoThis = true;
    if (!canRoll) {
      var mov = movable(players[cur], dice);
      if (mov.length) {
        doMove(cur, smartBotChoice(players[cur], mov, dice), dice);
        return;
      }
    }
    canRoll = false;
    status('Auto chal ' + missed + '/5', true);
    animateRoll(afterRoll);
  }
  function forfeit(){
    clearTurnTimer();
    var wi = 0;
    for (var i=0;i<players.length;i++) if (players[i].bot) { wi = i; break; }
    status('5 baar miss — aap out', true);
    endGame(wi);
  }
  function saveLive(){
    if (over || !players.length) return;
    try {
      localStorage.setItem('joker_live', JSON.stringify({
        phone: user && user.phone,
        bet: bet, pc: pc, players: players, cur: cur, sixCount: sixCount,
        missed: missed, v: 2, saved: Date.now(),
        active: true, over: false, afk: missed>0,
        deadline: Date.now() + 30*60*1000
      }));
    } catch(e) {}
  }
  function restoreLive(saved){
    bet = saved.bet; pc = saved.pc; players = saved.players; cur = saved.cur || 0;
    sixCount = saved.sixCount || 0; missed = saved.missed || 0;
    document.getElementById('s2').classList.remove('on');
    document.getElementById('game').style.display = 'block';
    var bs = document.getElementById('betShow'); if (bs) bs.textContent = bet;
    var lc = document.getElementById('liveChips'); if (lc) lc.textContent = (user && user.chips) || 0;
    buildBoard();
    renderToks();
    renderBar();
    canRoll = true;
    var p = players[cur];
    status(p && p.bot ? 'Bot playing… (resume)' : 'Game resume — aapki baari');
    updBtn();
    if (p && p.bot) setTimeout(botTurn, 600);
    else armTurnTimer();
  }
  function botTurn(){
    if (over || !players[cur] || !players[cur].bot) return;
    status('Bot playing…', true);
    animateRoll(function(){ canRoll = false; setTimeout(afterRoll, 250); });
  }

  function endGame(wi){
    over = true;
    clearTurnTimer();
    localStorage.removeItem('joker_live');
    updBtn();
    var w = players[wi];
    var el = document.getElementById('result');
    refreshUser();
    var pot = bet * players.length;
    var fee = Math.floor(pot * 0.05);
    var winAmt = pot - fee;
    if (w.bot) {
      var chips = Math.max(0, (Number(user.chips)||0) - bet);
      user.chips = chips;
      localStorage.setItem('joker_user', JSON.stringify(user));
      try { var users=JSON.parse(localStorage.getItem('joker_users')||'{}'); if(users[user.phone]){users[user.phone].chips=chips; localStorage.setItem('joker_users',JSON.stringify(users));} } catch(e){}
      var hc=document.getElementById('hdrChips'); if(hc) hc.textContent=chips;
      el.className = 'res lose';
      el.textContent = 'Haar gaye — Bot jeeta (-'+bet+')';
      sndLose();
      var h = []; try { h = JSON.parse(localStorage.getItem('joker_history') || '[]'); } catch(e) {}
      h.unshift({time:new Date().toISOString(), phone:user && user.phone, players:pc, bet:bet, result:'lose', amount:-bet});
      localStorage.setItem('joker_history', JSON.stringify(h.slice(0,500)));
    } else {
      var profit = winAmt - bet;
      var chips = (Number(user.chips)||0) + profit;
      user.chips = chips;
      localStorage.setItem('joker_user', JSON.stringify(user));
      try { var users=JSON.parse(localStorage.getItem('joker_users')||'{}'); if(users[user.phone]){users[user.phone].chips=chips; localStorage.setItem('joker_users',JSON.stringify(users));} } catch(e){}
      var hc=document.getElementById('hdrChips'); if(hc) hc.textContent=chips;
      el.className = 'res win';
      el.textContent = 'Aap jeet gaye! +'+profit+' chips';
      sndWin();
      var h = []; try { h = JSON.parse(localStorage.getItem('joker_history') || '[]'); } catch(e) {}
      h.unshift({time:new Date().toISOString(), phone:user && user.phone, players:pc, bet:bet, result:'win', amount:profit});
      localStorage.setItem('joker_history', JSON.stringify(h.slice(0,500)));
    }
    status('Game Over');
  }

  try {
    var savedGame = JSON.parse(localStorage.getItem('joker_live') || 'null');
    if (savedGame && savedGame.v === 2 && user && savedGame.phone === user.phone && savedGame.players && savedGame.players.length) {
      restoreLive(savedGame);
    }
  } catch(e) {}

})();
