(function(){
  var user=null;try{user=JSON.parse(localStorage.getItem('joker_user'))}catch(e){}
  if(!user||!user.phone){setTimeout(function(){location.href='login.html'},100)}

  var NAMES=['Rahul Sharma','Priya Singh','Amit Kumar','Neha Patel','Vikram Yadav','Anjali Gupta','Rohan Verma','Sneha Joshi','Karan Mehta','Pooja Reddy','Suresh Nair','Divya Iyer','Arjun Das','Meera Khan','Siddharth Rao','Kavita Shah','Deepak Chauhan','Ritu Malhotra','Manish Tiwari','Sonal Agarwal','Harsh Vardhan','Nikita Bansal','Yash Thakur','Isha Kapoor','Aditya Jain','Rani Devi','Gaurav Pandey','Shweta Mishra','Mohit Saxena','Ananya Bose','Farhan Ali','Komal Rana','Vivek Chauhan','Tanvi Desai','Nitin Bhatt','Poonam Rawat','Ajay Chauhan','Simran Kaur','Rakesh Yadav','Nisha Verma','Imran Sheikh','Jyoti Kumari','Saurabh Jha','Ayesha Khan','Pranav Dubey','Lata Singh'];
  var HEX={red:'#ef4444',green:'#22c55e',yellow:'#eab308',blue:'#3b82f6'};
  var bet=100,pc=2,players=[],cur=0,dice=0,canRoll=true,over=false,sixCount=0,missed=0,autoThis=false,turnTimer=null,turnLeft=60;
  var gameStartAt=0, graceUntil=0, leaveArmed=false;
  var LIVE_MS=5*60*1000;
  var PATH=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
  var ENTRY={red:0,green:13,yellow:26,blue:39};
  var SAFE=[0,8,13,21,26,34,39,47];

  var audioCtx=null;
  function tone(f,d,t,v){try{var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audioCtx)audioCtx=new AC();if(audioCtx.state==='suspended')audioCtx.resume();var o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.setValueAtTime(v||.06,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+d);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d)}catch(e){}}
  function sndDice(){tone(160+Math.random()*40,.05,'square',.04)}
  function sndStep(){tone(640,.05,'triangle',.05)}
  function sndCut(){tone(180,.12,'sawtooth',.07);setTimeout(function(){tone(90,.18,'square',.06)},90)}
  function sndWin(){[523,659,784,1046].forEach(function(f,i){setTimeout(function(){tone(f,.16,'triangle',.07)},i*110)})}
  function sndLose(){tone(220,.2,'sine',.05);setTimeout(function(){tone(140,.28,'sine',.05)},160)}
  var DICE_DOTS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  function showDice(n){var box=document.getElementById('dice');if(!box)return;var on=DICE_DOTS[n]||[],html='';for(var i=0;i<9;i++)html+='<div class="pip'+(on.indexOf(i)>=0?' on':'')+'"></div>';box.innerHTML=html}
  showDice(0);

  function fairRoll(){
    var d=1+Math.floor(Math.random()*6);
    if(sixCount>=2 && d===6) d=1+Math.floor(Math.random()*5);
    return d;
  }

  window.setPC=function(n){pc=n;var b2=document.getElementById('b2'),b4=document.getElementById('b4');if(b2)b2.classList.toggle('on',n===2);if(b4)b4.classList.toggle('on',n===4)};
  window.goStep2=function(){
    var custom=document.getElementById('betCustom');
    bet=parseInt(custom?custom.value:100,10)||100;
    if(bet<50){alert('Minimum bet 50 chips');return}
    try{user=JSON.parse(localStorage.getItem('joker_user'))}catch(e){}
    var chips=Number(user&&user.chips)||0;
    if(chips<bet){alert('Itne chips nahi hain!');return}
    var s1=document.getElementById('s1');if(s1)s1.classList.remove('on');
    var s2=document.getElementById('s2');if(s2)s2.classList.add('on');
  };

  window.startFromLobby=function(betAmt,playerCount,roomMeta){
    bet=parseInt(betAmt,10)||100;
    if(bet<50){alert('Minimum bet 50 chips');return}
    try{user=JSON.parse(localStorage.getItem('joker_user'))}catch(e){}
    var chips=Number(user&&user.chips)||0;
    if(chips<bet){alert('Itne chips nahi hain!');return}
    pc=playerCount===4?4:2;
    window._roomMeta=roomMeta||null;
    var s1=document.getElementById('s1');if(s1)s1.classList.remove('on');
    var s2=document.getElementById('s2');if(s2)s2.classList.remove('on');
    var lobby=document.getElementById('lobby');if(lobby)lobby.classList.remove('on');
    var wr=document.getElementById('waitRoom');if(wr)wr.classList.remove('on');
    goMatch();
  };

  window.goMatch=function(){
    var _s2=document.getElementById('s2');if(_s2)_s2.classList.remove('on');
    var _lobby=document.getElementById('lobby');if(_lobby)_lobby.classList.remove('on');
    var _wr=document.getElementById('waitRoom');if(_wr)_wr.classList.remove('on');
    var _s3=document.getElementById('s3');if(_s3)_s3.classList.add('on');
    players=[];
    var used={};
    players.push({name:(user&&user.name)||'You',color:'blue',bot:false,tokens:[-1,-1,-1,-1],done:0});
    var cols=pc===2?['green']:['red','green','yellow'];
    var shown=cols.map(function(c){
      var nm;do{nm=NAMES[Math.floor(Math.random()*NAMES.length)]}while(used[nm]);used[nm]=1;
      players.push({name:nm,color:c,bot:true,tokens:[-1,-1,-1,-1],done:0});
      return nm;
    });
    var el=document.getElementById('matchNames');if(el){el.textContent='';var i=0;
    var t=setInterval(function(){
      if(i<shown.length){el.innerHTML+=(el.innerHTML?' • ':'')+'✅ '+shown[i]+' joined';i++}
      else{clearInterval(t);setTimeout(beginGame,400)}
    },420);}
    else setTimeout(beginGame,400);
  };

  function beginGame(){
    var s3=document.getElementById('s3');if(s3)s3.classList.remove('on');
    document.getElementById('game').style.display='block';
    document.getElementById('betShow').textContent=bet;
    document.getElementById('liveChips').textContent=Number(user&&user.chips)||0;
    cur=0;over=false;sixCount=0;missed=0;gameStartAt=Date.now();graceUntil=Date.now()+5000;leaveArmed=false;
    try{history.pushState({ludoGame:1},'',location.href)}catch(e){}
    buildBoard();renderToks();renderBar();
    status("Your turn — Roll dice");
    updBtn();
    armTurnTimer();
  }

  function buildBoard(){
    var b=document.getElementById('board');b.innerHTML='';
    for(var r=0;r<15;r++)for(var c=0;c<15;c++){
      var d=document.createElement('div');d.className='cell';d.id='c'+r+'_'+c;
      if(r<=5&&c<=5)d.classList.add('rh');if(r<=5&&c>=9)d.classList.add('gh');
      if(r>=9&&c>=9)d.classList.add('yh');if(r>=9&&c<=5)d.classList.add('bh');
      if((r===6||r===8)&&c>=0&&c<=14)d.classList.add('sf');
      if((c===6||c===8)&&r>=0&&r<=14)d.classList.add('sf');
      if(c===7&&r>=1&&r<=5)d.classList.add('pg');if(r===7&&c>=9&&c<=13)d.classList.add('py');
      if(c===7&&r>=9&&r<=13)d.classList.add('pb');if(r===7&&c>=1&&c<=5)d.classList.add('pr');
      if(r>=6&&r<=8&&c>=6&&c<=8)d.classList.add('ct');
      d.style.gridRow=r+1;d.style.gridColumn=c+1;b.appendChild(d);
    }
    [['red',1,1],['green',1,10],['yellow',10,10],['blue',10,1]].forEach(function(h){
      var box=document.createElement('div');box.className='home';
      box.style.gridArea=(h[1]+1)+' / '+(h[2]+1)+' / span 4 / span 4';
      for(var i=0;i<4;i++){var sl=document.createElement('div');sl.className='slot '+h[0];sl.id='y'+h[0]+i;box.appendChild(sl)}
      b.appendChild(box);
    });
    SAFE.forEach(function(si){var p=PATH[si];if(!p)return;var cell=document.getElementById('c'+p[0]+'_'+p[1]);if(cell)cell.classList.add('star')});
  }
  function cellPos(color,prog){
    if(prog<0)return null;
    if(prog<=50){return PATH[(ENTRY[color]+prog)%52]}
    var hs=prog-51;
    if(color==='red')return[7,1+hs];if(color==='green')return[1+hs,7];
    if(color==='yellow')return[7,13-hs];if(color==='blue')return[13-hs,7];
    return null;
  }
  function renderToks(){
    document.querySelectorAll('.tok').forEach(function(t){t.remove()});
    players.forEach(function(p,pi){
      p.tokens.forEach(function(prog,ti){
        var cell;if(prog<0)cell=document.getElementById('y'+p.color+ti);
        else{var pos=cellPos(p.color,prog);if(!pos)return;cell=document.getElementById('c'+pos[0]+'_'+pos[1])}
        if(!cell)return;
        var t=document.createElement('div');t.className='tok '+p.color;t.dataset.pi=pi;t.dataset.ti=ti;
        t.onclick=function(){tokClick(pi,ti)};cell.appendChild(t);
      });
    });
  }
  function seatName(p){return p.bot?p.name.split(' ')[0]:(p.name.split(' ')[0]||'You')}
  function renderBar(){
    var map={red:'seatTL',green:'seatTR',blue:'seatBL',yellow:'seatBR'};
    ['seatTL','seatTR','seatBL','seatBR'].forEach(function(id){var el=document.getElementById(id);if(el)el.innerHTML=''});
    players.forEach(function(p,i){
      var el=document.getElementById(map[p.color]);if(!el)return;var nm=seatName(p);
      el.innerHTML='<div class="pcard'+(i===cur?' act':'')+'"><div class="av" style="background:'+HEX[p.color]+'">'+nm.charAt(0)+'</div><div><div class="nm">'+nm+'</div><div class="sc">'+p.done+'/4 home</div></div></div>';
    });
  }
  function status(m,h){var el=document.getElementById('status');if(!el)return;el.textContent=m;el.className='st'+(h?' highlight':'')}
  function updBtn(){var b=document.getElementById('btnRoll'),p=players[cur],nm=p?seatName(p):'';if(!b)return;if(over){b.disabled=true;b.textContent='Game over';return}b.disabled=!p||p.bot||!canRoll;b.textContent=canRoll?nm:'Goti chuno'}

  function gameOn(){
    var g=document.getElementById('game');
    return !!(g && g.style.display!=='none' && players.length && !over);
  }
  function userCommitted(){
    var u=null;
    players.forEach(function(p){if(!p.bot)u=p});
    if(!u)return false;
    return u.tokens.some(function(t){return t>=5});
  }
  function leaveKind(){
    if(!gameOn()) return 'nav';
    if(Date.now()<graceUntil) return 'free';
    if(userCommitted()) return 'pause';
    return 'free';
  }
  function hideLeave(){
    var m=document.getElementById('leaveModal');
    if(m)m.style.display='none';
    leaveArmed=false;
  }
  window.cancelLeave=function(){hideLeave()};
  window.requestLeave=function(){
    var kind=leaveKind();
    if(kind==='nav'){location.href='dashboard.html';return}
    var msg=document.getElementById('leaveMsg');
    var yes=document.getElementById('leaveYes');
    if(!msg||!yes){location.href='dashboard.html';return}
    if(kind==='free'){
      msg.textContent='5 second ke andar, ya jab tak aapki goti 5 step nahi chali, exit pe chips nahi kategi. Bahar jana hai?';
    } else {
      msg.textContent='Game pause ho jayega. 5 minute ke andar wapas join karoge to yahin se continue hoga. 5 minute ke baad aapka LOSS ho jayega. Bahar jana hai?';
    }
    yes.onclick=function(){confirmLeave(kind)};
    document.getElementById('leaveModal').style.display='flex';
    leaveArmed=true;
  };
  function confirmLeave(kind){
    hideLeave();
    if(kind==='pause' && gameOn()){
      parkGame();
      return;
    }
    over=true;clearTurnTimer();
    localStorage.removeItem('joker_live');
    location.href='dashboard.html';
  }
  window.addEventListener('popstate', function(){
    if(!gameOn()) return;
    try{history.pushState({ludoGame:1},'',location.href)}catch(e){}
    window.requestLeave();
  });

  window.roll=function(){
    if(!canRoll||over)return;if(players[cur]&&players[cur].bot)return;
    missed=0;autoThis=false;clearTurnTimer();canRoll=false;
    var b=document.getElementById('btnRoll');if(b)b.disabled=true;
    var box=document.getElementById('dice');if(box)box.classList.add('spin');
    var n=0;var t=setInterval(function(){
      sndDice();showDice(1+Math.floor(Math.random()*6));n++;
      if(n>9){clearInterval(t);if(box)box.classList.remove('spin');
        dice=fairRoll();
        showDice(dice);afterRoll();
      }
    },70);
  };

  function afterRoll(){
    var p=players[cur];
    if(dice===6) sixCount++; else sixCount=0;
    var mov=movable(p,dice);
    if(!mov.length){status((p.bot?p.name.split(' ')[0]:'Aapke')+' paas koi move nahi');setTimeout(next,900);return}
    if(p.bot||autoThis){
      setTimeout(function(){var choice=smartBotChoice(p,mov,dice);autoThis=false;doMove(cur,choice,dice)},p.bot?800+Math.random()*1000:300);
    } else if(mov.length===1){
      setTimeout(function(){doMove(cur,mov[0],dice)},220);
    } else {
      mov.forEach(function(ti){document.querySelectorAll('.tok[data-pi="'+cur+'"][data-ti="'+ti+'"]').forEach(function(t){t.classList.add('sel')})});
      status('Goti chuno',true);updBtn();armTurnTimer();
    }
  }
  function ownBlocks(p,to){
    if(to<0||to>56)return false;
    var dest=cellPos(p.color,to);
    if(!dest)return false;
    for(var i=0;i<p.tokens.length;i++){
      var pg=p.tokens[i];
      if(pg<0||pg===56)continue;
      if(pg===to)return true;
      var op=cellPos(p.color,pg);
      if(op&&op[0]===dest[0]&&op[1]===dest[1])return true;
    }
    return false;
  }
  function movable(p,d){
    var L=[];
    p.tokens.forEach(function(pg,ti){
      if(pg<0){if(d===6 && !ownBlocks(p,0)) L.push(ti)}
      else if(pg+d<=56 && !ownBlocks(p,pg+d)) L.push(ti);
    });
    return L;
  }
  function danger(p,pos){
    if(pos<0||pos>50)return false;var idx=(ENTRY[p.color]+pos)%52;if(SAFE.indexOf(idx)!==-1)return false;
    return players.some(function(op){return op!==p&&op.tokens.some(function(o){if(o<0||o>50)return false;var gap=(idx-(ENTRY[op.color]+o)%52+52)%52;return gap>=1&&gap<=6})});
  }
  function canCut(p,pos){
    if(pos>50)return false;var idx=(ENTRY[p.color]+pos)%52;if(SAFE.indexOf(idx)!==-1)return false;
    return players.some(function(op){return op!==p&&op.tokens.some(function(o){return o>=0&&o<=50&&(ENTRY[op.color]+o)%52===idx})});
  }
  function smartBotChoice(p,mov,d){
    var best=mov[0],top=-1e9;
    mov.forEach(function(ti){
      var pg=p.tokens[ti],to=pg<0?0:pg+d,risk=danger(p,to),s=to;
      if(canCut(p,to)) s+=50000;
      if(to===56) s+=25000;
      if(pg<=50&&to>50) s+=12000;
      if(pg<0) s+=8000;
      if(to<=50&&SAFE.indexOf((ENTRY[p.color]+to)%52)!==-1) s+=4000;
      if(danger(p,pg)&&!risk) s+=15000;
      if(risk) s-=8000;
      if(s>top){top=s;best=ti}
    });
    return best;
  }
  function tokClick(pi,ti){
    if(over||players[cur].bot||pi!==cur||canRoll)return;
    var mov=movable(players[cur],dice);if(mov.indexOf(ti)===-1)return;
    document.querySelectorAll('.tok.sel').forEach(function(t){t.classList.remove('sel')});
    clearTurnTimer();
    doMove(pi,ti,dice);
  }
  function doMove(pi,ti,d){
    var p=players[pi],pg=p.tokens[ti],steps=[];
    if(pg<0)steps=[0];else for(var s=pg+1;s<=pg+d;s++)steps.push(s);
    var k=0;
    function hop(){p.tokens[ti]=steps[k];sndStep();renderToks();k++;if(k<steps.length)setTimeout(hop,160);else land(pi,ti,d)}
    hop();
  }
  function land(pi,ti,d){
    var p=players[pi];
    if(p.tokens[ti]===56) p.done++;
    var captured=false;
    if(p.tokens[ti]>=0&&p.tokens[ti]<=50){
      var pathIdx=(ENTRY[p.color]+p.tokens[ti])%52;
      if(SAFE.indexOf(pathIdx)===-1){
        var my=cellPos(p.color,p.tokens[ti]);
        players.forEach(function(op,oi){
          if(oi===pi)return;
          op.tokens.forEach(function(opg,oti){
            if(opg<0||opg>50)return;
            var opPos=cellPos(op.color,opg);
            if(opPos&&my&&opPos[0]===my[0]&&opPos[1]===my[1]){
              op.tokens[oti]=-1;captured=true;sndCut();
              status(p.name.split(' ')[0]+' ne '+op.name.split(' ')[0]+' ko kata!',true);
            }
          });
        });
      }
    }
    renderToks();renderBar();
    if(p.done>=4){setTimeout(function(){endGame(pi)},500);return}
    var reached=p.tokens[ti]===56;
    if(d===6||captured||reached){
      if(d!==6) sixCount=0;
      dice=0;canRoll=true;
      status(p.name.split(' ')[0]+(captured?' ne goti kaati':reached?' ki goti ghar pahunchi':' ko 6')+', ek aur chance',true);
      updBtn();
      if(p.bot) setTimeout(botTurn,700+Math.random()*400); else armTurnTimer();
      return;
    }
    next();
  }
  function next(){
    cur=(cur+1)%players.length;canRoll=true;dice=0;sixCount=0;showDice(0);renderBar();
    var p=players[cur];status((p.bot?p.name.split(' ')[0]:'You')+"'s turn");updBtn();
    if(p.bot&&!over) setTimeout(botTurn,600+Math.random()*700); else armTurnTimer();
  }
  function clearTurnTimer(){if(turnTimer){clearInterval(turnTimer);turnTimer=null}}
  function armTurnTimer(){
    clearTurnTimer();var p=players[cur];if(over||!p||p.bot)return;
    turnLeft=60;turnTimer=setInterval(function(){
      if(over){clearTurnTimer();return}turnLeft--;
      var b=document.getElementById('btnRoll');if(b)b.textContent=seatName(players[cur])+' '+turnLeft+'s';
      if(turnLeft<=0){clearTurnTimer();missed++;if(missed>=5){forfeit();return}autoUserTurn()}
    },1000);
  }
  function autoUserTurn(){
    if(over||!players[cur]||players[cur].bot)return;autoThis=true;
    if(!canRoll){var mov=movable(players[cur],dice);if(mov.length){doMove(cur,smartBotChoice(players[cur],mov,dice),dice);return} next();return}
    canRoll=false;dice=fairRoll();
    sndDice();showDice(dice);setTimeout(afterRoll,350);
  }
  function forfeit(){clearTurnTimer();status('5 auto chal ke baad aap out, game loss', true);var wi=0;for(var i=0;i<players.length;i++)if(players[i].bot){wi=i;break}endGame(wi)}
  function botTurn(){
    if(over||!players[cur]||!players[cur].bot)return;
    status(players[cur].name.split(' ')[0]+' dice roll...',true);
    var n=0;var t=setInterval(function(){
      sndDice();showDice(1+Math.floor(Math.random()*6));n++;
      if(n>7){clearInterval(t);dice=fairRoll();showDice(dice);canRoll=false;setTimeout(afterRoll,300)}
    },50);
  }
  function readLive(){
    try{return JSON.parse(localStorage.getItem('joker_live')||'null')}catch(e){return null}
  }
  function writeLive(obj){
    localStorage.setItem('joker_live', JSON.stringify(obj));
  }
  function parkGame(){
    clearTurnTimer();
    var snap={
      phone:user&&user.phone,
      bet:bet, pc:pc,
      players:players.map(function(p){return {name:p.name,color:p.color,bot:!!p.bot,tokens:p.tokens.slice(),done:p.done}}),
      cur:cur, dice:dice, canRoll:canRoll, sixCount:sixCount, missed:missed,
      graceUntil:graceUntil,
      savedAt:Date.now(),
      deadline:Date.now()+LIVE_MS
    };
    writeLive(snap);
    over=true;
    var g=document.getElementById('game'); if(g) g.style.display='none';
    var lobby=document.getElementById('lobby'); if(lobby) lobby.classList.add('on');
    paintResume();
  }
  function paintResume(){
    var live=readLive();
    var lobby=document.getElementById('lobby');
    if(!lobby) return;
    var box=document.getElementById('liveBanner');
    if(!live || (user&&live.phone&&live.phone!==user.phone)){
      if(box) box.remove();
      return;
    }
    if(Date.now()>=live.deadline){
      if(box) box.remove();
      settleSavedLoss(live);
      return;
    }
    if(!box){
      box=document.createElement('div');
      box.id='liveBanner';
      box.style.cssText='background:linear-gradient(135deg,#312e81,#1e1b4b);border:1px solid #818cf8;border-radius:16px;padding:14px;margin-bottom:12px';
      lobby.insertBefore(box, lobby.firstChild);
    }
    var left=Math.max(0, live.deadline-Date.now());
    var m=Math.floor(left/60000), s=Math.floor((left%60000)/1000);
    box.innerHTML='<div style="font-weight:800;margin-bottom:4px">Running game</div>'
      +'<div style="font-size:13px;color:#c7d2fe;margin-bottom:10px">5 minute ke andar join karo, warna loss. Bacha: '+m+':'+(s<10?'0':'')+s+'</div>'
      +'<button type="button" id="btnResume" style="width:100%;padding:12px;border:none;border-radius:12px;background:linear-gradient(135deg,#22c55e,#16a34a);color:#fff;font-weight:800">Join & Continue</button>';
    var btn=document.getElementById('btnResume');
    if(btn) btn.onclick=function(){restoreLive();};
    clearInterval(window._liveTick);
    window._liveTick=setInterval(function(){
      var L=readLive();
      if(!L){clearInterval(window._liveTick);return}
      if(Date.now()>=L.deadline){clearInterval(window._liveTick);settleSavedLoss(L);return}
      var el=document.getElementById('liveBanner');
      if(!el || document.getElementById('game').style.display==='block') return;
      paintResume();
    },1000);
  }
  function restoreLive(){
    var live=readLive();
    if(!live) return;
    if(Date.now()>=live.deadline){settleSavedLoss(live);return}
    bet=live.bet; pc=live.pc;
    players=(live.players||[]).map(function(p){return {name:p.name,color:p.color,bot:!!p.bot,tokens:p.tokens.slice(),done:p.done||0}});
    cur=live.cur||0; dice=live.dice||0; canRoll=live.canRoll!==false; sixCount=live.sixCount||0; missed=live.missed||0;
    graceUntil=live.graceUntil||0;
    over=false;
    localStorage.removeItem('joker_live');
    clearInterval(window._liveTick);
    var lobby=document.getElementById('lobby'); if(lobby) lobby.classList.remove('on');
    var s3=document.getElementById('s3'); if(s3) s3.classList.remove('on');
    var wr=document.getElementById('waitRoom'); if(wr) wr.classList.remove('on');
    document.getElementById('game').style.display='block';
    document.getElementById('betShow').textContent=bet;
    document.getElementById('liveChips').textContent=Number(user&&user.chips)||0;
    try{history.pushState({ludoGame:1},'',location.href)}catch(e){}
    buildBoard();renderToks();renderBar();showDice(dice||0);updBtn();
    var p=players[cur];
    status((p&&p.bot?p.name.split(' ')[0]:'You')+"'s turn — game continue");
    if(p&&p.bot) setTimeout(botTurn,600); else armTurnTimer();
  }
  function settleSavedLoss(live){
    localStorage.removeItem('joker_live');
    clearInterval(window._liveTick);
    var box=document.getElementById('liveBanner'); if(box) box.remove();
    bet=Number(live&&live.bet)||bet||100;
    pc=(live&&live.pc)===4?4:2;
    var u;try{u=JSON.parse(localStorage.getItem('joker_user'))}catch(e){u=user||{}}
    var chips=Math.max(0,(Number(u&&u.chips)||0)-bet);
    var bonus=Number(u&&u.bonus)||0;
    if(bonus>chips) bonus=chips;
    u.chips=chips; u.bonus=bonus;
    localStorage.setItem('joker_user', JSON.stringify(u));
    user=u;
    var users={}; try{users=JSON.parse(localStorage.getItem('joker_users')||'{}')}catch(e){}
    if(u.phone&&users[u.phone]){users[u.phone].chips=u.chips;users[u.phone].bonus=u.bonus;localStorage.setItem('joker_users', JSON.stringify(users));}
    var historyArr=[]; try{historyArr=JSON.parse(localStorage.getItem('joker_history')||'[]')}catch(e){}
    historyArr.unshift({time:new Date().toISOString(),bet:bet,players:pc,result:'lose',chipsChange:-bet,note:'timeout'});
    if(historyArr.length>50) historyArr=historyArr.slice(0,50);
    localStorage.setItem('joker_history', JSON.stringify(historyArr));
    var hc=document.getElementById('hdrChips'); if(hc) hc.textContent=u.chips;
    var lc=document.getElementById('liveChips'); if(lc) lc.textContent=u.chips;
    alert('5 minute ho gaye. Aap join nahi kiye, isliye game loss. −'+bet+' chips');
  }
  window.addEventListener('pagehide', function(){
    if(gameOn() && userCommitted() && Date.now()>=graceUntil) parkGame();
  });

  function endGame(wi){
    over=true;clearTurnTimer();localStorage.removeItem('joker_live');updBtn();hideLeave();
    var w=players[wi], userWon=!w.bot;
    var el=document.getElementById('result');
    var u;try{u=JSON.parse(localStorage.getItem('joker_user'))}catch(e){u=user||{}}
    var chips=Number(u&&u.chips)||0;
    var bonus=Number(u&&u.bonus)||0;
    var delta=0;
    if(userWon){
      var gross=bet*(pc===4?4:2), fee=Math.floor(gross*0.05), net=gross-fee;
      chips=chips-bet+net;
      delta=net-bet;
      if(el){el.className='res win';el.innerHTML='🏆 Aap jeet gaye!<br>+'+delta+' chips (5% fee baad)';}
      sndWin();
    } else {
      chips=Math.max(0,chips-bet);
      if(bonus>chips) bonus=chips;
      delta=-bet;
      if(el){el.className='res lose';el.innerHTML='💀 '+(w?w.name.split(' ')[0]:'Opponent')+' jeet gaya<br>−'+bet+' chips';}
      sndLose();
    }
    var historyArr=[];
    try{historyArr=JSON.parse(localStorage.getItem('joker_history')||'[]')}catch(e){}
    historyArr.unshift({time:new Date().toISOString(),bet:bet,players:pc,result:userWon?'win':'lose',chipsChange:delta});
    if(historyArr.length>50) historyArr=historyArr.slice(0,50);
    localStorage.setItem('joker_history', JSON.stringify(historyArr));
    u.chips=Math.max(0,Math.floor(chips));
    u.bonus=Math.max(0,Math.min(bonus,u.chips));
    localStorage.setItem('joker_user', JSON.stringify(u));
    user=u;
    var users={};
    try{users=JSON.parse(localStorage.getItem('joker_users')||'{}')}catch(e){}
    if(u.phone&&users[u.phone]){
      users[u.phone].chips=u.chips;
      users[u.phone].bonus=u.bonus;
      localStorage.setItem('joker_users', JSON.stringify(users));
    }
    var lc=document.getElementById('liveChips');if(lc)lc.textContent=u.chips;
    var hc=document.getElementById('hdrChips');if(hc)hc.textContent=u.chips;
    status('Game Over');
  }

  (function bindLeave(){
    var logo=document.querySelector('.hdr .logo');
    if(logo) logo.onclick=function(ev){ev.preventDefault();window.requestLeave()};
    var back=document.querySelector('.hdr button.bsm');
    if(back) back.onclick=function(ev){ev.preventDefault();window.requestLeave()};
    var dash=document.querySelector('a.dash');
    if(dash){dash.setAttribute('href','#');dash.onclick=function(ev){ev.preventDefault();window.requestLeave()}}
    if(!document.getElementById('leaveModal')){
      var m=document.createElement('div');
      m.id='leaveModal';
      m.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:90;align-items:center;justify-content:center;padding:16px';
      m.innerHTML='<div style="background:#12182a;border:1px solid #334155;border-radius:16px;padding:18px;max-width:340px;width:100%"><div id="leaveMsg" style="font-size:14px;line-height:1.5;margin-bottom:14px"></div><div style="display:flex;gap:8px"><button type="button" id="leaveNo" style="flex:1;padding:12px;border-radius:12px;border:1px solid #334155;background:#1e2740;color:#fff;font-weight:700">Ruko</button><button type="button" id="leaveYes" style="flex:1;padding:12px;border-radius:12px;border:none;background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;font-weight:800">Bahar jao</button></div></div>';
      document.body.appendChild(m);
      document.getElementById('leaveNo').onclick=function(){window.cancelLeave()};
    }
  })();
  paintResume();
})();
