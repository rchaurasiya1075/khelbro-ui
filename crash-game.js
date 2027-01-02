(function(){
  const WAITING_DURATION=5000, CRASH_PAUSE=2600;
  let balance=0, gameState='WAITING', multiplier=1, crashPoint=2, stateStart=performance.now();
  let flyingElapsed=0, sunAngle=0, propAngle=0, axisOffset=0, soundEnabled=true, audioCtx=null;
  let history=[1.05,1.89,1.47,2.34,7.72,1.18,12.4];
  const panels=[{id:0,tab:'bet',amount:100,status:'idle',betPlaced:0,autoBet:false,autoCashOut:false,autoCashOutTarget:2},{id:1,tab:'bet',amount:50,status:'idle',betPlaced:0,autoBet:false,autoCashOut:false,autoCashOutTarget:2.5}];
  const canvas=document.getElementById('game-canvas');
  const ctx=canvas.getContext('2d');
  const balanceDisplay=document.getElementById('balance-display');
  const historyStrip=document.getElementById('history-strip');
  const waitingOverlay=document.getElementById('waiting-overlay');
  const waitingProgress=document.getElementById('waiting-progress');
  const multiplierText=document.getElementById('multiplier-text');
  const flewAwayLabel=document.getElementById('flew-away-label');
  const multiplierOverlay=document.getElementById('multiplier-overlay');
  const panelsContainer=document.getElementById('panels-container');
  function getAudioCtx(){if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(AC)audioCtx=new AC()}if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume().catch(function(){});return audioCtx}
  function playTone(f,d,t,v,ef){if(!soundEnabled)return;t=t||'sine';v=v||0.08;const c=getAudioCtx();if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=t;o.frequency.setValueAtTime(f,c.currentTime);if(ef)o.frequency.exponentialRampToValueAtTime(ef,c.currentTime+d);g.gain.setValueAtTime(v,c.currentTime);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+d);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+d)}
  const sfx={takeoff:function(){playTone(180,0.35,'sawtooth',0.04,520)},cashout:function(){playTone(880,0.12,'triangle',0.12);setTimeout(function(){playTone(1320,0.22,'triangle',0.12)},85)},crash:function(){playTone(300,0.45,'sawtooth',0.07,55)},click:function(){playTone(600,0.04,'sine',0.05)}};
  function generateCrashPoint(){
    if(window.GameControl&&GameControl.crashPoint){
      try{var u=JSON.parse(localStorage.getItem('joker_user')||'null');return GameControl.crashPoint(u&&u.phone||'')}catch(e){return GameControl.crashPoint('')}
    }
    if(window.__gcCrashPoint)return __gcCrashPoint();
    const HOUSE=0.12,r=Math.random();if(r<HOUSE)return 1.00;const raw=(1-HOUSE)/(1-r);return Math.max(1.01,Math.floor(raw*100)/100)
  }
  function fmt(n){return n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
  function updateBalanceUI(){balanceDisplay.textContent=fmt(balance);try{if(window.LSChips){LSChips.saveChips(balance);const hc=document.getElementById('ls-hdr-chips');if(hc)hc.textContent=Math.floor(balance)}}catch(e){}}
  function renderHistory(){historyStrip.innerHTML=history.slice(0,18).map(function(v){const cls=v<2?'pill-blue':(v<10?'pill-purple':'pill-pink');return '<span class="shrink-0 text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums '+cls+'">'+v.toFixed(2)+'x</span>'}).join('')}
  function showToast(m,payout){const c=document.getElementById('toast-container');const t=document.createElement('div');t.className='toast-anim bg-[#123818]/95 border border-emerald-400/70 rounded-full px-4 py-2 shadow-2xl flex items-center gap-3';t.innerHTML='<div class="text-xs text-emerald-200">Cashed out <strong class="text-white">'+m.toFixed(2)+'x</strong></div><div class="bg-[#28a909] text-white text-xs font-extrabold px-2.5 py-0.5 rounded-full">+'+fmt(payout)+'</div>';c.appendChild(t);setTimeout(function(){t.remove()},2650)}
  function resizeCanvas(){const rect=canvas.parentElement.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=Math.max(1,Math.floor(rect.width*dpr));canvas.height=Math.max(1,Math.floor(rect.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0)}
  window.addEventListener('resize',resizeCanvas);
  function buildPanels(){
    panelsContainer.innerHTML=panels.map(function(p){
      return '<div id="panel-'+p.id+'" class="bet-panel space-y-2.5"><div class="grid grid-cols-12 gap-2.5 items-stretch"><div class="col-span-6 flex flex-col gap-2"><div class="bg-[#111214] border border-[#2e2f33] rounded-full flex items-center justify-between px-1.5 py-1"><button onclick="window._adjAmt('+p.id+',-50)" class="w-7 h-7 rounded-full bg-[#24262a] text-slate-200 font-bold">−</button><input id="amount-input-'+p.id+'" type="number" step="10" min="10" max="50000" value="'+p.amount.toFixed(2)+'" onchange="window._manAmt('+p.id+',this.value)" class="w-full text-center bg-transparent text-white font-bold text-sm outline-none"/><button onclick="window._adjAmt('+p.id+',50)" class="w-7 h-7 rounded-full bg-[#24262a] text-slate-200 font-bold">+</button></div><div class="grid grid-cols-2 gap-1.5"><button onclick="window._setAmt('+p.id+',50)" class="preset-btn">50</button><button onclick="window._setAmt('+p.id+',100)" class="preset-btn">100</button><button onclick="window._setAmt('+p.id+',200)" class="preset-btn">200</button><button onclick="window._setAmt('+p.id+',500)" class="preset-btn">500</button></div></div><div class="col-span-6 flex"><button id="action-btn-'+p.id+'" onclick="window._act('+p.id+')" class="action-btn btn-bet w-full"><span class="text-base uppercase">BET</span><span class="text-sm font-extrabold">'+fmt(p.amount)+'</span></button></div></div></div>';
    }).join('');
    panels.forEach(function(p){updatePanelUI(p.id)});
  }
  window._adjAmt=function(id,d){const p=panels[id];if(p.status==='flying'||p.status==='queued')return;p.amount=Math.max(10,Math.min(50000,p.amount+d));document.getElementById('amount-input-'+id).value=p.amount.toFixed(2);updatePanelUI(id);sfx.click()};
  window._setAmt=function(id,v){const p=panels[id];if(p.status==='flying'||p.status==='queued')return;p.amount=v;document.getElementById('amount-input-'+id).value=p.amount.toFixed(2);updatePanelUI(id);sfx.click()};
  window._manAmt=function(id,v){const p=panels[id],n=parseFloat(v);p.amount=isNaN(n)?100:Math.max(10,Math.min(50000,n));document.getElementById('amount-input-'+id).value=p.amount.toFixed(2);updatePanelUI(id)};
  window._act=function(id){
    const p=panels[id];
    if(p.status==='idle'||p.status==='cashed'){if(balance<p.amount)return;balance-=p.amount;p.betPlaced=p.amount;p.status='queued';updateBalanceUI();sfx.click()}
    else if(p.status==='queued'){balance+=p.betPlaced;p.betPlaced=0;p.status='idle';updateBalanceUI();sfx.click()}
    else if(p.status==='flying'&&gameState==='FLYING')cashOut(id);
    updatePanelUI(id);
  };
  function cashOut(id){
    const p=panels[id];if(p.status!=='flying'||gameState!=='FLYING')return;
    const win=p.betPlaced*multiplier;balance+=win;p.status='cashed';
    try{if(window.LSChips)LSChips.pushHistory({game:'crash',result:'win',bet:p.betPlaced,amount:+(win-p.betPlaced).toFixed(2),mult:+multiplier.toFixed(2)})}catch(e){}
    p.betPlaced=0;updateBalanceUI();updatePanelUI(id);sfx.cashout();showToast(multiplier,win);
  }
  function updatePanelUI(id){
    const p=panels[id],btn=document.getElementById('action-btn-'+id),card=document.getElementById('panel-'+id);if(!btn||!card)return;
    card.classList.remove('state-flying','state-queued');
    if(p.status==='flying'&&gameState==='FLYING'){card.classList.add('state-flying');btn.className='action-btn btn-cashout w-full';btn.innerHTML='<span class="text-xs font-bold uppercase">CASH OUT</span><span class="text-base font-black">'+fmt(p.betPlaced*multiplier)+'</span>'}
    else if(p.status==='queued'){card.classList.add('state-queued');btn.className='action-btn btn-cancel w-full';btn.innerHTML='<span class="text-base uppercase">CANCEL</span><span class="text-[11px]">Cancel bet</span>'}
    else{btn.className='action-btn btn-bet w-full';btn.innerHTML='<span class="text-base uppercase">BET</span><span class="text-sm font-extrabold">'+fmt(p.amount)+'</span>'}
  }
  function drawFrame(now){
    const rect=canvas.parentElement.getBoundingClientRect(),w=rect.width,h=rect.height;
    const elapsed=now-stateStart;
    if(gameState==='WAITING'){sunAngle+=0.002;waitingProgress.style.width=(Math.max(0,1-elapsed/WAITING_DURATION)*100)+'%';if(elapsed>=WAITING_DURATION)startFlying(now);}
    else if(gameState==='FLYING'){flyingElapsed=elapsed/1000;sunAngle+=0.005;propAngle+=0.85;axisOffset+=1.45;multiplier=Math.pow(Math.E,0.098*flyingElapsed);if(multiplier>=crashPoint){multiplier=crashPoint;triggerCrash(now);}else{multiplierText.textContent=multiplier.toFixed(2)+'x';panels.forEach(function(p){if(p.status==='flying'){if(p.autoCashOut&&multiplier>=p.autoCashOutTarget)cashOut(p.id);else updatePanelUI(p.id);}});}}
    else if(gameState==='CRASHED'){if(elapsed>=CRASH_PAUSE)enterWaiting(now);}
    ctx.clearRect(0,0,w,h);
    const g=ctx.createRadialGradient(w*0.5,h*0.5,10,w*0.5,h*0.5,Math.max(w,h)*0.5);
    g.addColorStop(0,gameState==='CRASHED'?'rgba(229,5,57,0.25)':(multiplier>=2?'rgba(168,85,247,0.2)':'rgba(56,189,248,0.15)'));g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const padL=28,padB=26;
    ctx.strokeStyle='rgba(255,255,255,0.14)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(padL,12);ctx.lineTo(padL,h-padB);ctx.lineTo(w-10,h-padB);ctx.stroke();
    if(gameState==='FLYING'){
      const progress=Math.min(1,flyingElapsed/5.5);
      const endX=padL+22+(w-padL-95)*(0.15+0.85*Math.pow(progress,0.82));
      const endY=(h-padB-12)-(h-padB-78)*Math.pow(progress,0.76);
      const ctrlX=padL+(endX-padL)*0.52,ctrlY=h-padB-10;
      const fg=ctx.createLinearGradient(0,endY,0,h-padB);fg.addColorStop(0,'rgba(229,5,57,0.4)');fg.addColorStop(1,'rgba(229,5,57,0.02)');
      ctx.beginPath();ctx.moveTo(padL,h-padB);ctx.quadraticCurveTo(ctrlX,ctrlY,endX,endY);ctx.lineTo(endX,h-padB);ctx.closePath();ctx.fillStyle=fg;ctx.fill();
      ctx.beginPath();ctx.moveTo(padL,h-padB);ctx.quadraticCurveTo(ctrlX,ctrlY,endX,endY);ctx.strokeStyle='#e50539';ctx.lineWidth=3.5;ctx.stroke();
      ctx.fillStyle='#e50539';ctx.beginPath();ctx.arc(endX,endY,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(endX+10,endY,3,0,Math.PI*2);ctx.fill();
    }
    requestAnimationFrame(drawFrame);
  }
  function enterWaiting(now){gameState='WAITING';stateStart=now;multiplier=1;waitingOverlay.classList.remove('hidden');waitingOverlay.classList.add('flex');multiplierOverlay.classList.add('hidden');flewAwayLabel.classList.add('hidden');multiplierText.className='text-5xl sm:text-7xl font-black tracking-tight text-white tabular-nums';panels.forEach(function(p){if(p.status==='cashed'||p.status==='flying')p.status='idle';updatePanelUI(p.id)});updateBalanceUI()}
  function startFlying(now){gameState='FLYING';stateStart=now;flyingElapsed=0;multiplier=1;crashPoint=generateCrashPoint();waitingOverlay.classList.add('hidden');waitingOverlay.classList.remove('flex');multiplierOverlay.classList.remove('hidden');flewAwayLabel.classList.add('hidden');multiplierText.textContent='1.00x';panels.forEach(function(p){if(p.status==='queued')p.status='flying';updatePanelUI(p.id)});sfx.takeoff()}
  function triggerCrash(now){gameState='CRASHED';stateStart=now;history.unshift(crashPoint);if(history.length>25)history.pop();renderHistory();flewAwayLabel.classList.remove('hidden');multiplierText.textContent=crashPoint.toFixed(2)+'x';multiplierText.className='text-5xl sm:text-7xl font-black tracking-tight text-[#e50539] tabular-nums';panels.forEach(function(p){if(p.status==='flying'){try{if(window.LSChips)LSChips.pushHistory({game:'crash',result:'lose',bet:p.betPlaced,amount:-(p.betPlaced),mult:+crashPoint.toFixed(2)})}catch(e){}p.status='idle';p.betPlaced=0}updatePanelUI(p.id)});sfx.crash()}
  document.getElementById('recharge-btn').addEventListener('click',function(e){e.preventDefault();if(window.LSDeposit)LSDeposit.open();else if(window.openDeposit)openDeposit();});
  document.getElementById('sound-btn').addEventListener('click',function(){soundEnabled=!soundEnabled});
  (function boot(){
    const u=window.LSChips&&LSChips.requireAuth();if(!u)return;
    balance=LSChips.getChips();const hc=document.getElementById('ls-hdr-chips');if(hc)hc.textContent=Math.floor(balance);
    resizeCanvas();updateBalanceUI();renderHistory();buildPanels();enterWaiting(performance.now());requestAnimationFrame(drawFrame);
  })();
})();
