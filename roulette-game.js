(function(){
  var WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  var RED={1:1,3:1,5:1,7:1,9:1,12:1,14:1,16:1,18:1,19:1,21:1,23:1,25:1,27:1,30:1,32:1,34:1,36:1};
  var SLICE=(Math.PI*2)/37;
  function colorOf(n){return n===0?'green':(RED[n]?'red':'black')}
  var balance=0,selectedChip=5,currentBets={},betStack=[],lastBets={},history=[7,22,0,14,31],isSpinning=false,soundOn=true;
  var wheelAngle=0,ballAngle=-Math.PI/2,ballR=0.85,audioCtx=null;
  var canvas=document.getElementById('wheel-canvas'),ctx=canvas.getContext('2d');
  function getCtx(){if(!audioCtx){var AC=window.AudioContext||window.webkitAudioContext;if(AC)audioCtx=new AC()}if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume().catch(function(){});return audioCtx}
  function tone(f,d,t,v){if(!soundOn)return;t=t||'sine';v=v||0.1;var c=getCtx();if(!c)return;var o=c.createOscillator(),g=c.createGain();o.type=t;o.frequency.value=f;g.gain.setValueAtTime(v,c.currentTime);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+d);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+d)}
  var sfx={chip:function(){tone(980,0.04,'triangle',0.09)},click:function(){tone(520,0.03,'sine',0.06)},win:function(){[523,659,784].forEach(function(f,i){setTimeout(function(){tone(f,0.2,'triangle',0.12)},i*80)})},lose:function(){tone(220,0.35,'sawtooth',0.06)}};
  function totalBet(){var s=0;Object.keys(currentBets).forEach(function(k){s+=currentBets[k]});return s}
  function updateUI(){document.getElementById('balance-display').textContent=balance.toFixed(2);document.getElementById('total-bet-display').textContent=totalBet().toFixed(0);renderChips();renderHist();try{if(window.LSChips){LSChips.saveChips(balance);var hc=document.getElementById('ls-hdr-chips');if(hc)hc.textContent=Math.floor(balance)}}catch(e){}}
  function buildGrid(){
    var ph=document.getElementById('grid-numbers-placeholder');ph.innerHTML='';
    for(var row=3;row>=1;row--){for(var col=0;col<12;col++){var num=col*3+row,c=colorOf(num);var cell=document.createElement('div');cell.className='bet-cell';cell.dataset.bet='straight:'+num;cell.innerHTML='<span class="num-pill num-'+c+'">'+num+'</span>';ph.appendChild(cell)}
      var colCell=document.createElement('div');colCell.className='bet-cell font-casino font-bold text-[10px]';colCell.dataset.bet='col:'+row;colCell.textContent='2:1';ph.appendChild(colCell)}
    document.querySelectorAll('.bet-cell').forEach(function(cell){cell.addEventListener('click',function(){placeBet(cell.dataset.bet)})});
  }
  function placeBet(key){if(isSpinning)return;if(balance<selectedChip){document.getElementById('wheel-status').textContent='Chips kam';return}balance-=selectedChip;currentBets[key]=(currentBets[key]||0)+selectedChip;betStack.push({key:key,amount:selectedChip});sfx.chip();updateUI()}
  function renderChips(){document.querySelectorAll('.table-chip').forEach(function(e){e.remove()});Object.keys(currentBets).forEach(function(k){var a=currentBets[k];if(a<=0)return;var cell=document.querySelector('.bet-cell[data-bet="'+k+'"]');if(!cell)return;var chip=document.createElement('div');chip.className='table-chip';chip.style.background='#dc2626';chip.style.color='#fff';chip.textContent=a;cell.appendChild(chip)})}
  function renderHist(){document.getElementById('history-list').innerHTML=history.slice(0,10).map(function(n){var c=colorOf(n);var tc=c==='green'?'text-emerald-400':(c==='red'?'text-red-400':'text-slate-100');return '<div class="w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-extrabold text-xs '+tc+'">'+n+'</div>'}).join('')}
  function calcWin(winNum){
    var ret=0,color=colorOf(winNum);
    Object.keys(currentBets).forEach(function(key){
      var amt=currentBets[key],parts=key.split(':'),type=parts[0],val=Number(parts[1]),won=false,mult=0;
      if(type==='straight'&&val===winNum){won=true;mult=30}
      else if(type==='dozen'&&winNum>=1&&winNum<=36){if(val===1&&winNum<=12){won=true;mult=2.7}if(val===2&&winNum>=13&&winNum<=24){won=true;mult=2.7}if(val===3&&winNum>=25){won=true;mult=2.7}}
      else if(type==='col'&&winNum>=1&&winNum<=36){if(val===1&&winNum%3===1){won=true;mult=2.7}if(val===2&&winNum%3===2){won=true;mult=2.7}if(val===3&&winNum%3===0){won=true;mult=2.7}}
      else if(type==='low'&&winNum>=1&&winNum<=18){won=true;mult=1.9}
      else if(type==='high'&&winNum>=19&&winNum<=36){won=true;mult=1.9}
      else if(type==='even'&&winNum!==0&&winNum%2===0){won=true;mult=1.9}
      else if(type==='odd'&&winNum!==0&&winNum%2===1){won=true;mult=1.9}
      else if(type==='red'&&color==='red'){won=true;mult=1.9}
      else if(type==='black'&&color==='black'){won=true;mult=1.9}
      if(won)ret+=amt*mult;
    });
    return ret;
  }
  function drawWheel(){
    var w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,R=w*0.485;
    ctx.clearRect(0,0,w,h);
    ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fillStyle='#2b0b07';ctx.fill();
    ctx.beginPath();ctx.arc(cx,cy,R*0.96,0,Math.PI*2);ctx.strokeStyle='#e5b94c';ctx.lineWidth=3;ctx.stroke();
    ctx.save();ctx.translate(cx,cy);ctx.rotate(wheelAngle);
    for(var i=0;i<37;i++){
      var num=WHEEL[i],col=colorOf(num),start=i*SLICE-SLICE/2,end=start+SLICE;
      ctx.beginPath();ctx.arc(0,0,R*0.74,start,end);ctx.arc(0,0,R*0.52,end,start,true);ctx.closePath();
      ctx.fillStyle=col==='green'?'#16a34a':(col==='red'?'#d61f26':'#18181b');ctx.fill();
      ctx.strokeStyle='#e5b94c';ctx.lineWidth=1;ctx.stroke();
      ctx.save();ctx.rotate(i*SLICE);ctx.translate(R*0.655,0);ctx.rotate(Math.PI/2);ctx.fillStyle='#fff';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(String(num),0,0);ctx.restore();
    }
    ctx.beginPath();ctx.arc(0,0,R*0.5,0,Math.PI*2);ctx.fillStyle='#c68a3e';ctx.fill();
    ctx.restore();
    var bx=cx+Math.cos(ballAngle)*(R*ballR),by=cy+Math.sin(ballAngle)*(R*ballR);
    ctx.beginPath();ctx.arc(bx,by,7,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
  }
  function spinWheel(){
    if(isSpinning)return;var betSum=totalBet();if(betSum===0){document.getElementById('wheel-status').textContent='Pehle bet lagao';return}
    isSpinning=true;document.getElementById('spin-btn').disabled=true;lastBets={};Object.keys(currentBets).forEach(function(k){lastBets[k]=currentBets[k]});document.getElementById('wheel-status').textContent='Spinning...';
    var winIndex, winNumber;
    if (window.GameControl && GameControl.rouletteNumber) {
      try {
        var ph = '';
        try { var u = JSON.parse(localStorage.getItem('joker_user')||'null'); if (u) ph = u.phone||''; } catch(e){}
        winNumber = GameControl.rouletteNumber(function(n){ return calcWin(n); }, ph);
        winIndex = WHEEL.indexOf(winNumber);
        if (winIndex < 0) winIndex = 0;
      } catch (e) {
        winIndex = Math.floor(Math.random()*37);
        winNumber = WHEEL[winIndex];
      }
    } else {
      winIndex = Math.floor(Math.random()*37);
      winNumber = WHEEL[winIndex];
    }
    var startW=wheelAngle,startB=ballAngle,turns=4+Math.random()*1.5;
    var endW=startW+turns*Math.PI*2;
    var pocket=endW+winIndex*SLICE;
    var endB=pocket-Math.PI*2*6-((pocket-startB)%(Math.PI*2));
    var dur=4200,t0=performance.now();
    function anim(now){
      var t=Math.min(1,(now-t0)/dur),ease=1-Math.pow(1-t,3.2);
      wheelAngle=startW+(endW-startW)*ease;ballAngle=startB+(endB-startB)*ease;
      ballR=t<0.62?0.85:(t<0.82?0.85-((t-0.62)/0.2)*0.24:0.59);
      drawWheel();
      if(t<1)requestAnimationFrame(anim);else finish(winNumber);
    }
    requestAnimationFrame(anim);
  }
  function finish(winNumber){
    history.unshift(winNumber);if(history.length>50)history.pop();
    var betSum=totalBet(),ret=calcWin(winNumber);balance+=ret;
    try{if(window.LSChips)LSChips.pushHistory({game:'roulette',result:ret>=betSum?'win':'lose',bet:betSum,amount:+(ret-betSum).toFixed(2),num:winNumber})}catch(e){}
    if(ret>0){sfx.win();document.getElementById('wheel-status').textContent='Won +'+ret.toFixed(2)+' on '+winNumber}
    else{sfx.lose();document.getElementById('wheel-status').textContent='Landed '+winNumber}
    currentBets={};betStack=[];isSpinning=false;document.getElementById('spin-btn').disabled=false;updateUI();
  }
  document.querySelectorAll('.chip-btn').forEach(function(btn){btn.addEventListener('click',function(){selectedChip=Number(btn.dataset.chip);document.querySelectorAll('.chip-btn').forEach(function(b){b.classList.remove('selected')});btn.classList.add('selected');sfx.click()})});
  document.getElementById('undo-btn').addEventListener('click',function(){if(isSpinning||!betStack.length)return;var last=betStack.pop();currentBets[last.key]-=last.amount;if(currentBets[last.key]<=0)delete currentBets[last.key];balance+=last.amount;updateUI()});
  document.getElementById('clear-btn').addEventListener('click',function(){if(isSpinning)return;balance+=totalBet();currentBets={};betStack=[];updateUI()});
  document.getElementById('rebet-btn').addEventListener('click',function(){if(isSpinning)return;var src=Object.keys(currentBets).length?currentBets:lastBets;var need=0;Object.keys(src).forEach(function(k){need+=src[k]});if(!need||balance<need)return;balance-=need;Object.keys(src).forEach(function(k){currentBets[k]=(currentBets[k]||0)+src[k];betStack.push({key:k,amount:src[k]})});updateUI()});
  document.getElementById('recharge-btn').addEventListener('click',function(){alert('Deposit dashboard se karo');location.href='dashboard.html'});
  document.getElementById('sound-btn').addEventListener('click',function(e){soundOn=!soundOn;e.target.textContent=soundOn?'🔊':'🔇'});
  document.getElementById('spin-btn').addEventListener('click',spinWheel);
  document.getElementById('stats-btn').addEventListener('click',function(){var m=document.getElementById('stats-modal');m.classList.remove('hidden');m.classList.add('flex');document.getElementById('stats-content').innerHTML='<div class="text-center">Last '+history.length+' spins: '+history.slice(0,12).join(', ')+'</div>'});
  document.getElementById('close-stats').addEventListener('click',function(){document.getElementById('stats-modal').classList.add('hidden');document.getElementById('stats-modal').classList.remove('flex')});
  (function boot(){var u=window.LSChips&&LSChips.requireAuth();if(!u)return;balance=LSChips.getChips();var hc=document.getElementById('ls-hdr-chips');if(hc)hc.textContent=Math.floor(balance);buildGrid();drawWheel();updateUI()})();
})();
