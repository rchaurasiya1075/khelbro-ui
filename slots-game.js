(function(){
  const SYMBOLS=[
    {id:'seven',html:'<span class="sym-seven">7</span>',weight:4,payouts:{3:8,4:22,5:70}},
    {id:'star',html:'⭐',weight:7,payouts:{3:4,4:12,5:35}},
    {id:'bell',html:'🔔',weight:10,payouts:{3:3,4:9,5:28}},
    {id:'grapes',html:'🍇',weight:14,payouts:{3:2.5,4:7,5:18}},
    {id:'lemon',html:'🍋',weight:16,payouts:{3:1.5,4:4.5,5:12}},
    {id:'orange',html:'🍊',weight:16,payouts:{3:1.5,4:4,5:10}},
    {id:'plum',html:'🫐',weight:20,payouts:{3:1.2,4:3,5:8}},
    {id:'cherry',html:'🍒',weight:20,payouts:{3:1.2,4:3,5:8}}
  ];
  const POOL=[];SYMBOLS.forEach(function(s){for(var i=0;i<s.weight;i++)POOL.push(s)});
  const PAYLINES=[[0,0,0,0,0],[1,1,1,1,1],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,2,2],[2,2,1,0,0]];
  var currentBet=10,balance=0,lastWin=0,isSpinning=false,autoSpin=false,soundOn=true,grid=[[],[],[],[],[]];
  var MIN_BET=1,MAX_BET=999999;
  var jackpots={grand:200,major:100,minor:30,mini:10};
  var audioCtx=null;
  function getCtx(){if(!audioCtx){var AC=window.AudioContext||window.webkitAudioContext;if(AC)audioCtx=new AC()}if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume().catch(function(){});return audioCtx}
  function tone(f,d,t,v){if(!soundOn)return;t=t||'sine';v=v||0.1;var c=getCtx();if(!c)return;var o=c.createOscillator(),g=c.createGain();o.type=t;o.frequency.value=f;g.gain.setValueAtTime(v,c.currentTime);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+d);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+d)}
  var sfx={spin:function(){tone(320+Math.random()*140,0.04,'square',0.03)},stop:function(){tone(140,0.08,'triangle',0.12)},win:function(){[523,659,784].forEach(function(f,i){setTimeout(function(){tone(f,0.16,'triangle',0.12)},i*80)})}};
  function randSym(){return POOL[Math.floor(Math.random()*POOL.length)]}
  function initReels(){var frame=document.getElementById('reels-frame');frame.innerHTML='';for(var c=0;c<5;c++){var col=document.createElement('div');col.className='reel-col';col.id='reel-'+c;grid[c]=[];for(var r=0;r<3;r++){var s=randSym();grid[c][r]=s;var cell=document.createElement('div');cell.className='symbol-cell';cell.id='cell-'+c+'-'+r;cell.innerHTML=s.html;col.appendChild(cell)}frame.appendChild(col)}}
  function updateUI(){document.getElementById('balance-val').textContent=balance.toFixed(2);document.getElementById('win-val').textContent=lastWin.toFixed(2);var bv=document.getElementById('bet-val');if(bv){if(bv.tagName==='INPUT')bv.value=currentBet;else bv.textContent=currentBet;}document.getElementById('jp-grand').textContent=jackpots.grand.toFixed(2);document.getElementById('jp-major').textContent=jackpots.major.toFixed(2);document.getElementById('jp-minor').textContent=jackpots.minor.toFixed(2);document.getElementById('jp-mini').textContent=jackpots.mini.toFixed(2);try{if(window.LSChips){LSChips.saveChips(balance);var hc=document.getElementById('ls-hdr-chips');if(hc)hc.textContent=Math.floor(balance)}}catch(e){}}
  function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
  async function spin(){
    if(isSpinning)return;var bet=Math.max(MIN_BET,Math.min(MAX_BET,Number(currentBet)||MIN_BET));currentBet=bet;if(balance<bet){document.getElementById('status-bar').textContent='Chips kam hain';autoSpin=false;return}
    isSpinning=true;document.getElementById('spin-btn').disabled=true;document.querySelectorAll('.symbol-cell').forEach(function(e){e.classList.remove('win-highlight')});
    balance-=bet;lastWin=0;jackpots.grand+=bet*0.05;jackpots.major+=bet*0.02;updateUI();document.getElementById('status-bar').textContent='Spinning...';
    for(var c=0;c<5;c++)document.getElementById('reel-'+c).classList.add('spinning');
    var outcome=[];
    var allowWin=true;
    if(window.GameControl&&GameControl.slotsAllowWin){
      try{var u=JSON.parse(localStorage.getItem('joker_user')||'null');allowWin=GameControl.slotsAllowWin(bet,u&&u.phone||'')}catch(e){allowWin=Math.random()<0.28}
    }
    for(var i=0;i<5;i++){outcome.push([randSym(),randSym(),randSym()]);}
    if(!allowWin){
      try{
        if(outcome[1][1].id===outcome[0][1].id){
          var alt=SYMBOLS.find(function(x){return x.id!==outcome[0][1].id});
          if(alt)outcome[1][1]=alt;
        }
      }catch(e){}
    }
    await sleep(400);
    for(var c=0;c<5;c++){document.getElementById('reel-'+c).classList.remove('spinning');for(var r=0;r<3;r++){grid[c][r]=outcome[c][r];document.getElementById('cell-'+c+'-'+r).innerHTML=outcome[c][r].html}sfx.stop();await sleep(160)}
    var totalWin=0;var wins={};
    PAYLINES.forEach(function(line){var syms=line.map(function(r,c){return grid[c][r]});var target=syms.find(function(s){return s.id!=='seven'})||syms[0];if(target.id==='star')target=syms[0];var match=0;for(var c=0;c<5;c++){var s=syms[c];if(s.id===target.id||(target.id!=='star'&&s.id==='seven'))match++;else break}if(match>=3){totalWin+=bet*(target.payouts[match]||0);for(var c=0;c<match;c++)wins[c+'-'+line[c]]=1}});
    Object.keys(wins).forEach(function(k){var el=document.getElementById('cell-'+k);if(el)el.classList.add('win-highlight')});
    if(totalWin>0){balance+=totalWin;lastWin=totalWin;sfx.win();document.getElementById('status-bar').textContent='Win +'+totalWin.toFixed(2)}
    else document.getElementById('status-bar').textContent='No match';
    try{if(window.LSChips)LSChips.pushHistory({game:'slots',result:totalWin>0?'win':'lose',bet:bet,amount:+(totalWin-bet).toFixed(2)})}catch(e){}
    updateUI();isSpinning=false;document.getElementById('spin-btn').disabled=false;
    if(autoSpin)setTimeout(function(){if(autoSpin&&!isSpinning)spin()},totalWin>0?1200:500);
  }
  document.getElementById('spin-btn').addEventListener('click',spin);
  document.getElementById('bet-minus').addEventListener('click',function(){currentBet=Math.max(MIN_BET,(Number(currentBet)||MIN_BET)-5);updateUI()});
  document.getElementById('bet-plus').addEventListener('click',function(){currentBet=Math.min(MAX_BET,(Number(currentBet)||MIN_BET)+5);updateUI()});
  var betInput=document.getElementById('bet-val');
  if(betInput&&betInput.tagName==='INPUT'){
    betInput.addEventListener('change',function(){var n=parseInt(this.value,10);if(isNaN(n)||n<MIN_BET)n=MIN_BET;if(n>MAX_BET)n=MAX_BET;currentBet=n;updateUI()});
    betInput.addEventListener('input',function(){var n=parseInt(this.value,10);if(!isNaN(n)&&n>=MIN_BET)currentBet=Math.min(MAX_BET,n)});
  }
  document.getElementById('recharge-btn').addEventListener('click',function(e){e.preventDefault();if(window.LSDeposit)LSDeposit.open();else if(window.openDeposit)openDeposit();});
  document.getElementById('auto-btn').addEventListener('click',function(){autoSpin=!autoSpin;document.getElementById('auto-btn').classList.toggle('active',autoSpin);document.getElementById('auto-btn').textContent=autoSpin?'Stop Auto':'Auto Spin';if(autoSpin&&!isSpinning)spin()});
  document.getElementById('sound-btn').addEventListener('click',function(e){soundOn=!soundOn;e.target.textContent=soundOn?'🔊 Sound ON':'🔇 Sound OFF'});
  var modal=document.getElementById('paytable-modal');
  document.getElementById('paytable-btn').addEventListener('click',function(){modal.classList.remove('hidden');modal.classList.add('flex')});
  document.getElementById('close-paytable').addEventListener('click',function(){modal.classList.add('hidden');modal.classList.remove('flex')});
  document.getElementById('got-it-btn').addEventListener('click',function(){modal.classList.add('hidden');modal.classList.remove('flex')});
  (function boot(){var u=window.LSChips&&LSChips.requireAuth();if(!u)return;balance=LSChips.getChips();var hc=document.getElementById('ls-hdr-chips');if(hc)hc.textContent=Math.floor(balance);initReels();updateUI()})();
})();
