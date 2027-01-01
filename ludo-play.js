(function(){
  var user=null;try{user=JSON.parse(localStorage.getItem('joker_user'));}catch(e){}
  if(!user||!user.phone){setTimeout(function(){location.href='login.html';},100);}
  try{var _u=JSON.parse(localStorage.getItem('joker_user')||'{}'),_us=JSON.parse(localStorage.getItem('joker_users')||'{}');
    if(_u.phone&&_us[_u.phone])_u.chips=Number(_us[_u.phone].chips)||0;
    var hc=document.getElementById('hdrChips');if(hc)hc.textContent=Number(_u.chips)||0;}catch(e){}
  try{var _m=JSON.parse(localStorage.getItem('ls_maintenance')||'{}');if(_m.all||_m.ludo){alert('Maintenance: '+(_m.msg||'closed'));location.href='dashboard.html';}}catch(e){}

  var HEX={red:'#ef4444',green:'#22c55e',yellow:'#eab308',blue:'#3b82f6'};
  var REAL_NAMES=['Rahul Sharma','Priya Singh','Amit Kumar','Neha Patel','Vikram Yadav','Anjali Gupta','Rohan Verma','Sneha Joshi','Karan Mehta','Pooja Reddy','Suresh Nair','Divya Iyer','Arjun Das','Meera Khan','Siddharth Rao','Kavita Shah','Rohit Yadav','Ananya Mishra','Deepak Saini','Ishita Bose','Manish Tiwari','Shreya Kapoor','Nikhil Jain','Kriti Saxena','Aakash Rana','Payal Chauhan'];
  var BET_POOL=[50,100,150,200,1500,2000,10000,17000];
  function randRoom(){var c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s='';for(var i=0;i<6;i++)s+=c.charAt(Math.floor(Math.random()*c.length));return s;}
  function pickBet(chips){var p=BET_POOL.slice().sort(function(){return Math.random()-0.5;});for(var i=0;i<p.length;i++)if(p[i]<=chips)return p[i];return 0;}
  function pickNames(n){var p=REAL_NAMES.slice(),o=[],u={};while(o.length<n&&p.length){var i=Math.floor(Math.random()*p.length),nm=p.splice(i,1)[0];if(!u[nm]){u[nm]=1;o.push(nm);}}return o;}

  var liveRooms=[];
  function genRooms(){
    var n=8+Math.floor(Math.random()*5),rooms=[],used={};
    for(var i=0;i<n;i++){
      var code=randRoom();while(used[code])code=randRoom();used[code]=1;
      var need=Math.random()<0.55?2:4;
      var filled=1+Math.floor(Math.random()*(need-1));if(filled<1)filled=1;
      var hostNames=pickNames(Math.max(1,filled));
      rooms.push({code:code,pc:need,filled:filled,bet:BET_POOL[Math.floor(Math.random()*BET_POOL.length)],host:hostNames[0],players:hostNames});
    }
    rooms.sort(function(){return Math.random()-0.5;});
    liveRooms=rooms;return rooms;
  }
  function renderRooms(){
    var el=document.getElementById('roomList'),tick=document.getElementById('roomTick');
    if(!el)return;
    var rooms=genRooms(),h='';
    rooms.forEach(function(r,idx){
      var names=r.players.slice(0,3).join(', ');if(r.players.length>3)names+='…';
      h+='<div class="room"><div class="meta"><div class="code">'+r.code+'</div><div class="info">🟡 ₹'+r.bet+' · '+r.pc+'P · '+r.filled+'/'+r.pc+' · '+names+'</div></div><button type="button" class="join" data-i="'+idx+'">Join</button></div>';
    });
    el.innerHTML=h;
    el.querySelectorAll('.join').forEach(function(btn){btn.onclick=function(){joinRoom(liveRooms[Number(btn.getAttribute('data-i'))]);};});
    if(tick)tick.textContent=rooms.length+' tables · live';
  }
  window.showRooms=function(){var s2=document.getElementById('s2'),s3=document.getElementById('s3'),sr=document.getElementById('sRooms');if(s2)s2.classList.remove('on');if(s3)s3.classList.remove('on');if(sr)sr.classList.add('on');renderRooms();};
  window.showCreate=function(){var sr=document.getElementById('sRooms'),s2=document.getElementById('s2');if(sr)sr.classList.remove('on');if(s2)s2.classList.add('on');};
  window.joinRoom=function(room){
    if(!room)return;refreshUser();
    var chips=Number(user&&user.chips)||0;
    if(chips<room.bet){alert('Is room ke liye ₹'+room.bet+' chips chahiye');return;}
    try{var m=JSON.parse(localStorage.getItem('ls_maintenance')||'{}');if(m.all||m.ludo){alert('Maintenance');return;}}catch(e){}
    bet=room.bet;pc=room.pc;roomCode=room.code;
    var needOpp=pc-1,names=(room.players||[]).slice();
    while(names.length<needOpp)names=names.concat(pickNames(needOpp-names.length));
    names=names.slice(0,needOpp);
    var sr=document.getElementById('sRooms');if(sr)sr.classList.remove('on');
    document.getElementById('s2').classList.remove('on');
    document.getElementById('s3').classList.add('on');
    var title=document.querySelector('#s3 .match p');if(title)title.textContent='Joining '+roomCode+' · ₹'+bet;
    var el=document.getElementById('matchNames');
    el.innerHTML='<div style="margin-bottom:8px;color:#c4b5fd;font-weight:700">Room '+roomCode+'</div>';
    names.forEach(function(nm){el.innerHTML+='<div style="margin:4px 0">✅ '+nm+' already in table</div>';});
    el.innerHTML+='<div style="margin-top:8px;color:#86efac">Aap join kar rahe ho…</div>';
    players=[{name:(user&&user.name)||'You',color:'blue',bot:false,tokens:[-1,-1,-1,-1],done:0,last:0}];
    var cols=pc===2?['green']:['red','green','yellow'];
    for(var i=0;i<needOpp;i++)players.push({name:names[i],color:cols[i],bot:true,tokens:[-1,-1,-1,-1],done:0,last:0});
    setTimeout(beginGame,900+Math.random()*600);
  };
  setInterval(function(){var s=document.getElementById('sRooms');if(s&&s.classList.contains('on'))renderRooms();},4000);
  setTimeout(renderRooms,200);

  function gameMode(){try{return (JSON.parse(localStorage.getItem('ls_game_settings')||'{}').mode)||'fair';}catch(e){return 'fair';}}
  function smartDice(){var mode=gameMode(),r=Math.random();if(mode==='tangle'){if(r<0.15)return 6;if(r<0.3)return 1;return 2+Math.floor(Math.random()*4);}return 1+Math.floor(Math.random()*6);}

  var bet=100,pc=2,players=[],cur=0,dice=0,canRoll=true,over=false,sixCount=0,missed=0,autoThis=false,turnTimer=null,turnLeft=20,movesDone=0,roomCode='';
  window.setPC=function(n){pc=n;var b2=document.getElementById('b2'),b4=document.getElementById('b4');if(b2)b2.classList.toggle('on',n===2);if(b4)b4.classList.toggle('on',n===4);};

  var PATH=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
  var ENTRY={red:0,green:13,yellow:26,blue:39},SAFE=[0,8,13,21,26,34,39,47];
  var audioCtx=null;
  function tone(f,d,t,v){try{var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audioCtx)audioCtx=new AC();if(audioCtx.state==='suspended')audioCtx.resume();var o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.setValueAtTime(v||.06,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+d);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d);}catch(e){}}
  function sndDice(){tone(180,.05,'square',.04);} function sndStep(){tone(520,.06,'sine',.07);} function sndCut(){tone(200,.12,'sawtooth',.07);} function sndHome(){tone(784,.1,'triangle',.08);} function sndWin(){[523,659,784].forEach(function(f,i){setTimeout(function(){tone(f,.12,'triangle',.07);},i*100);});} function sndLose(){tone(160,.25,'sine',.05);}
  var DICE_DOTS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  function pips(n){var on=DICE_DOTS[n]||[],h='';for(var i=0;i<9;i++)h+='<div class="pip'+(on.indexOf(i)>=0?' on':'')+'"></div>';return h;}
  function showDice(n){var box=document.getElementById('die'+cur);if(players[cur])players[cur].last=n;if(box)box.innerHTML=pips(n);}
  function animateRoll(done){var box=document.getElementById('die'+cur);if(!box){dice=smartDice();if(done)done();return;}box.classList.remove('spin');void box.offsetWidth;box.classList.add('spin');sndDice();var t=setInterval(function(){showDice(Math.floor(Math.random()*6)+1);},90);setTimeout(function(){clearInterval(t);box.classList.remove('spin');dice=smartDice();showDice(dice);done();},650);}
  function refreshUser(){try{user=JSON.parse(localStorage.getItem('joker_user'));}catch(e){user=null;}if(!user||!user.phone)return user;var users={};try{users=JSON.parse(localStorage.getItem('joker_users')||'{}');}catch(e){}if(users[user.phone]&&users[user.phone].chips!=null){user.chips=Number(users[user.phone].chips)||0;user.name=users[user.phone].name||user.name;localStorage.setItem('joker_user',JSON.stringify(user));}else user.chips=Number(user.chips)||0;return user;}

  window.goMatch=function(){
    refreshUser();
    try{var m=JSON.parse(localStorage.getItem('ls_maintenance')||'{}');if(m.all||m.ludo){alert('Maintenance');return;}}catch(e){}
    var chips=Number(user&&user.chips)||0;
    bet=pickBet(chips);
    if(!bet){alert('Minimum 50 chips chahiye');return;}
    roomCode=randRoom();
    var need=pc-1,names=pickNames(need);
    var sr=document.getElementById('sRooms');if(sr)sr.classList.remove('on');
    document.getElementById('s2').classList.remove('on');
    document.getElementById('s3').classList.add('on');
    var title=document.querySelector('#s3 .match p');
    if(title)title.textContent='Matching · Bet ₹'+bet;
    var el=document.getElementById('matchNames');
    el.innerHTML='<div style="margin-bottom:6px;font-size:11px;color:#64748b">Sirf aapko dikh raha hai</div><div style="margin-bottom:8px;color:#c4b5fd;font-weight:700">Room: '+roomCode+'</div><div style="color:#94a3b8;font-size:12px;margin-bottom:10px">Players join kar rahe hain…</div>';
    players=[{name:(user&&user.name)||'You',color:'blue',bot:false,tokens:[-1,-1,-1,-1],done:0,last:0}];
    var cols=pc===2?['green']:['red','green','yellow'];
    var wait=10000+Math.floor(Math.random()*5000),step=Math.floor(wait/(need+1)),i=0;
    var tmr=setInterval(function(){
      if(i<need){players.push({name:names[i],color:cols[i],bot:true,tokens:[-1,-1,-1,-1],done:0,last:0});el.innerHTML+='<div style="margin:4px 0">✅ '+names[i]+' joined</div>';i++;}
      else{clearInterval(tmr);el.innerHTML+='<div style="margin-top:10px;color:#86efac;font-weight:700">Table full — game start…</div>';setTimeout(beginGame,700);}
    },Math.max(1300,step));
  };

  function beginGame(){
    document.getElementById('s3').classList.remove('on');
    document.getElementById('game').style.display='block';
    cur=0;over=false;movesDone=0;missed=0;sixCount=0;
    buildBoard();renderToks();renderBar();
    status('Aapki baari — dice dabao');
    updBtn();
    armTurnTimer();
  }

  function buildBoard(){
    var b=document.getElementById('board');b.innerHTML='';
    for(var r=0;r<15;r++)for(var c=0;c<15;c++){
      var d=document.createElement('div');d.className='cell';d.id='c'+r+'_'+c;
      if(r<=5&&c<=5)d.classList.add('rh');if(r<=5&&c>=9)d.classList.add('gh');
      if(r>=9&&c>=9)d.classList.add('yh');if(r>=9&&c<=5)d.classList.add('bh');
      if((r===6||r===8)&&c>=0&&c<=14)d.classList.add('sf');if((c===6||c===8)&&r>=0&&r<=14)d.classList.add('sf');
      if(c===7&&r>=1&&r<=5)d.classList.add('pg');if(r===7&&c>=9&&c<=13)d.classList.add('py');
      if(c===7&&r>=9&&r<=13)d.classList.add('pb');if(r===7&&c>=1&&c<=5)d.classList.add('pr');
      if(r>=6&&r<=8&&c>=6&&c<=8)d.classList.add('ct');
      d.style.gridRow=r+1;d.style.gridColumn=c+1;b.appendChild(d);
    }
    [['red',1,1],['green',1,10],['yellow',10,10],['blue',10,1]].forEach(function(h){
      var box=document.createElement('div');box.className='home';
      box.style.gridArea=(h[1]+1)+' / '+(h[2]+1)+' / span 4 / span 4';
      for(var i=0;i<4;i++){var sl=document.createElement('div');sl.className='slot '+h[0];sl.id='y'+h[0]+i;box.appendChild(sl);}
      b.appendChild(box);
    });
    SAFE.forEach(function(si){var p=PATH[si];if(!p)return;var cell=document.getElementById('c'+p[0]+'_'+p[1]);if(cell)cell.classList.add('star');});
  }
  function cellPos(color,prog){
    if(prog<0)return null;if(prog<=50)return PATH[(ENTRY[color]+prog)%52];
    var hs=prog-51;if(color==='red')return[7,1+hs];if(color==='green')return[1+hs,7];if(color==='yellow')return[7,13-hs];if(color==='blue')return[13-hs,7];return null;
  }
  function tokenCell(pi,ti){var p=players[pi];if(!p)return null;var prog=p.tokens[ti];if(prog<0)return document.getElementById('y'+p.color+ti);var pos=cellPos(p.color,prog);if(!pos)return null;return document.getElementById('c'+pos[0]+'_'+pos[1]);}
  function layoutStacks(){document.querySelectorAll('.cell, .slot').forEach(function(c){var L=c.querySelectorAll('.tok');L.forEach(function(t){t.style.width='';t.style.height='';t.style.left='';t.style.top='';t.style.transform='';});if(L.length<2)return;L.forEach(function(t,i){t.style.width=t.style.height='55%';t.style.left=(i%2)*45+'%';t.style.top=(Math.floor(i/2)%2)*45+'%';});});}
  function renderToks(){document.querySelectorAll('.tok').forEach(function(t){t.remove();});players.forEach(function(p,pi){p.tokens.forEach(function(prog,ti){var cell=tokenCell(pi,ti);if(!cell)return;var t=document.createElement('div');t.className='tok '+p.color;t.dataset.pi=String(pi);t.dataset.ti=String(ti);t.onclick=function(){tokClick(pi,ti);};cell.appendChild(t);});});layoutStacks();}
  function hopToken(pi,ti,done){var tok=document.querySelector('.tok[data-pi="'+pi+'"][data-ti="'+ti+'"]');var cell=tokenCell(pi,ti);if(!tok||!cell){renderToks();if(done)done();return;}var from=tok.getBoundingClientRect();tok.style.width='';tok.style.height='';tok.style.left='';tok.style.top='';cell.appendChild(tok);layoutStacks();var to=tok.getBoundingClientRect();var dx=from.left-to.left,dy=from.top-to.top;if(Math.abs(dx)+Math.abs(dy)<2){if(done)done();return;}tok.style.transition='none';tok.style.transform='translate('+dx+'px,'+dy+'px)';tok.style.zIndex='20';void tok.offsetWidth;tok.style.transition='transform 0.18s linear';tok.style.transform='translate(0,0)';var fin=false;function end(){if(fin)return;fin=true;tok.style.transition='';tok.style.transform='';tok.style.zIndex='';layoutStacks();if(done)done();}tok.addEventListener('transitionend',end,{once:true});setTimeout(end,220);}
  function seatName(p){return (p.name||'You').split(' ')[0];}
  function renderBar(){var map={red:'seatTL',green:'seatTR',blue:'seatBL',yellow:'seatBR'};['seatTL','seatTR','seatBL','seatBR'].forEach(function(id){var el=document.getElementById(id);if(el)el.innerHTML='';});players.forEach(function(p,i){var el=document.getElementById(map[p.color]);if(!el)return;var nm=seatName(p);el.innerHTML='<div class="pcard'+(i===cur?' act':'')+'"><div class="av" style="background:'+HEX[p.color]+'">'+nm.charAt(0)+'</div><div><div class="nm">'+nm+'</div><div class="sc">'+p.done+'/4 home</div></div></div><div class="dice'+(i===cur?' on':'')+'" id="die'+i+'" onclick="rollFor('+i+')">'+pips(p.last||0)+'</div>';});}
  function status(m,h){var el=document.getElementById('status');el.textContent=m;el.className='st'+(h?' highlight':'');}
  function updBtn(){var b=document.getElementById('btnRoll');if(!b)return;var p=players[cur],nm=p?seatName(p):'';if(over){b.disabled=true;b.textContent='Game over';return;}b.disabled=!p||p.bot||!canRoll;b.textContent=nm;}
  window.rollFor=function(i){if(i===cur)window.roll();};
  window.roll=function(){if(!canRoll||over)return;if(players[cur]&&players[cur].bot)return;missed=0;autoThis=false;clearTurnTimer();canRoll=false;var b=document.getElementById('btnRoll');if(b){b.disabled=true;b.textContent=seatName(players[cur]);}animateRoll(afterRoll);};
  function afterRoll(){var p=players[cur];if(dice===6){sixCount++;if(sixCount>=3){status('3 sixes! Turn cancel',true);sixCount=0;setTimeout(next,1100);return;}}else sixCount=0;var mov=movable(p,dice);if(!mov.length){status(seatName(p)+' ke paas move nahi');setTimeout(next,900);return;}if(p.bot||autoThis){status((p.bot?seatName(p)+' soch rahe hain':('Auto '+missed+'/5'))+'…',true);setTimeout(function(){autoThis=false;doMove(cur,smartChoice(p,mov,dice),dice);},p.bot?900+Math.random()*1200:300);}else if(mov.length===1){setTimeout(function(){doMove(cur,mov[0],dice);},220);}else{mov.forEach(function(ti){document.querySelectorAll('.tok[data-pi="'+cur+'"][data-ti="'+ti+'"]').forEach(function(t){t.classList.add('sel');});});status('Goti chuno',true);armTurnTimer();}}
  function movable(p,d){var L=[];p.tokens.forEach(function(pg,ti){if(pg<0){if(d===6)L.push(ti);}else if(pg+d<=56)L.push(ti);});return L;}
  function danger(p,pos){if(pos<0||pos>50)return false;var idx=(ENTRY[p.color]+pos)%52;if(SAFE.indexOf(idx)!==-1)return false;return players.some(function(op){return op!==p&&op.tokens.some(function(o){if(o<0||o>50)return false;var gap=(idx-(ENTRY[op.color]+o)%52+52)%52;return gap>=1&&gap<=6;});});}
  function canCut(p,pos){if(pos>50)return false;var idx=(ENTRY[p.color]+pos)%52;if(SAFE.indexOf(idx)!==-1)return false;return players.some(function(op){return op!==p&&op.tokens.some(function(o){return o>=0&&o<=50&&(ENTRY[op.color]+o)%52===idx;});});}
  function smartChoice(p,mov,d){var best=mov[0],top=-1e9;mov.forEach(function(ti){var pg=p.tokens[ti],to=pg<0?0:pg+d,risk=danger(p,to),s=to;if(canCut(p,to))s+=1e5;else if(danger(p,pg)&&!risk)s+=5e4;else if(to===56||(pg<=50&&to>50))s+=2e4;else if(pg<0)s+=1e4;if(risk)s-=3e3;if(s>top){top=s;best=ti;}});return best;}
  function tokClick(pi,ti){if(over||players[cur].bot||pi!==cur||canRoll)return;var mov=movable(players[cur],dice);if(mov.indexOf(ti)===-1)return;document.querySelectorAll('.tok.sel').forEach(function(t){t.classList.remove('sel');});doMove(pi,ti,dice);}
  function doMove(pi,ti,d){var p=players[pi],pg=p.tokens[ti],steps=[];if(pg<0)steps=[0];else for(var s=pg+1;s<=pg+d;s++)steps.push(s);var k=0;function hop(){p.tokens[ti]=steps[k];sndStep();hopToken(pi,ti,function(){k++;if(k<steps.length)hop();else land(pi,ti,d);});}hop();}
  function land(pi,ti,d){movesDone++;var p=players[pi];if(p.tokens[ti]===56){p.done++;sndHome();}var captured=false;if(p.tokens[ti]>=0&&p.tokens[ti]<=50){var pathIdx=(ENTRY[p.color]+p.tokens[ti])%52;if(SAFE.indexOf(pathIdx)===-1){var my=cellPos(p.color,p.tokens[ti]);players.forEach(function(op,oi){if(oi===pi)return;op.tokens.forEach(function(opg,oti){if(opg<0||opg>50)return;var opPos=cellPos(op.color,opg);if(opPos&&my&&opPos[0]===my[0]&&opPos[1]===my[1]){op.tokens[oti]=-1;captured=true;sndCut();status(seatName(p)+' ne goti kaati!',true);}});});}}renderToks();renderBar();if(p.done>=4){setTimeout(function(){endGame(pi);},500);return;}saveLive();var reached=p.tokens[ti]===56;if(d===6||captured||reached){if(d!==6)sixCount=0;dice=0;canRoll=true;status(seatName(p)+(captured?' ne kata':reached?' ghar pahuncha':' ko 6')+', ek aur chance',true);updBtn();if(p.bot)setTimeout(botTurn,800+Math.random()*400);else armTurnTimer();return;}next();}
  function next(){cur=(cur+1)%players.length;canRoll=true;dice=0;sixCount=0;renderBar();var p=players[cur];status(seatName(p)+' ki baari…');updBtn();saveLive();if(p.bot&&!over)setTimeout(botTurn,700+Math.random()*800);else armTurnTimer();}
  function clearTurnTimer(){if(turnTimer){clearInterval(turnTimer);turnTimer=null;}hideTimerUI();}
  function armTurnTimer(){clearTurnTimer();var p=players[cur];if(over||!p||p.bot)return;turnLeft=20;updateTimerUI();turnTimer=setInterval(function(){if(over){clearTurnTimer();return;}turnLeft--;updateTimerUI();if(turnLeft<=0){clearTurnTimer();missed++;if(missed>=5){forfeit();return;}autoUserTurn();}},1000);}
  function updateTimerUI(){var bar=document.getElementById('turnTimer');var txt=document.getElementById('timerText');var miss=document.getElementById('missText');if(bar){bar.style.display='block';var pct=Math.max(0,Math.min(100,(turnLeft/20)*100));var fill=bar.querySelector('.fill');if(fill){fill.style.width=pct+'%';fill.style.background=turnLeft<=5?'#ef4444':(turnLeft<=10?'#f59e0b':'#22c55e');}}if(txt)txt.textContent=turnLeft+'s';if(miss)miss.textContent='Auto left: '+(5-missed)+'/5';}
  function hideTimerUI(){var bar=document.getElementById('turnTimer');if(bar)bar.style.display='none';}
  function autoUserTurn(){if(over||!players[cur]||players[cur].bot)return;autoThis=true;if(!canRoll){var mov=movable(players[cur],dice);if(mov.length){doMove(cur,smartChoice(players[cur],mov,dice),dice);return;}}canRoll=false;status('Time over — auto chal '+missed+'/5',true);updateTimerUI();animateRoll(afterRoll);}
  function forfeit(){clearTurnTimer();var wi=0;for(var i=0;i<players.length;i++)if(players[i].bot){wi=i;break;}status('5 auto moves khatam — aap haar gaye',true);hideTimerUI();endGame(wi);}
  function botTurn(){if(over||!players[cur]||!players[cur].bot)return;status(seatName(players[cur])+' dice roll…',true);animateRoll(function(){canRoll=false;setTimeout(afterRoll,250);});}
  function saveLive(extra){if(over||!players.length)return;try{var left=Math.max(0,5-missed);var data={phone:user&&user.phone,bet:bet,pc:pc,players:players,cur:cur,sixCount:sixCount,missed:missed,v:2,saved:Date.now(),active:true,over:false,afk:!!(extra&&extra.afk)||false,deadline:Date.now()+(left>0?left*20000:30*60*1000),room:roomCode,autoMs:20000};if(extra){for(var k in extra)data[k]=extra[k];}localStorage.setItem('joker_live',JSON.stringify(data));}catch(e){}}
  function endGame(wi){over=true;clearTurnTimer();localStorage.removeItem('joker_live');updBtn();var w=players[wi];var el=document.getElementById('result');refreshUser();var pot=bet*players.length,fee=Math.floor(pot*0.05),winAmt=pot-fee;if(w.bot){var chips=Math.max(0,(Number(user.chips)||0)-bet);user.chips=chips;localStorage.setItem('joker_user',JSON.stringify(user));try{var users=JSON.parse(localStorage.getItem('joker_users')||'{}');if(users[user.phone]){users[user.phone].chips=chips;localStorage.setItem('joker_users',JSON.stringify(users));}}catch(e){}var hc=document.getElementById('hdrChips');if(hc)hc.textContent=chips;el.className='res lose';el.textContent='Haar gaye — '+seatName(w)+' jeeta (-'+bet+')';sndLose();var h=[];try{h=JSON.parse(localStorage.getItem('joker_history')||'[]');}catch(e){}h.unshift({time:new Date().toISOString(),phone:user&&user.phone,players:pc,bet:bet,result:'lose',amount:-bet,room:roomCode});localStorage.setItem('joker_history',JSON.stringify(h.slice(0,500)));}else{var profit=winAmt-bet;var chips=(Number(user.chips)||0)+profit;user.chips=chips;localStorage.setItem('joker_user',JSON.stringify(user));try{var users=JSON.parse(localStorage.getItem('joker_users')||'{}');if(users[user.phone]){users[user.phone].chips=chips;localStorage.setItem('joker_users',JSON.stringify(users));}}catch(e){}var hc=document.getElementById('hdrChips');if(hc)hc.textContent=chips;el.className='res win';el.textContent='Aap jeet gaye! +'+profit+' chips (5% fee)';sndWin();var h=[];try{h=JSON.parse(localStorage.getItem('joker_history')||'[]');}catch(e){}h.unshift({time:new Date().toISOString(),phone:user&&user.phone,players:pc,bet:bet,result:'win',amount:profit,room:roomCode});localStorage.setItem('joker_history',JSON.stringify(h.slice(0,500)));}status('Game Over');}

  window.doRejoin=function(){
    try{
      var saved=JSON.parse(localStorage.getItem('joker_live')||'null');
      if(!saved||!saved.active||saved.over||saved.settled)return false;
      if(user&&saved.phone&&saved.phone!==user.phone)return false;
      if(!saved.players||!saved.players.length)return false;
      bet=saved.bet;pc=saved.pc;players=saved.players;cur=saved.cur||0;sixCount=saved.sixCount||0;roomCode=saved.room||'';
      missed=Number(saved.missed)||0;
      if(saved.afk){var autoMs=saved.autoMs||20000;var base=saved.afkAt||saved.saved||Date.now();var extra=Math.floor((Date.now()-base)/autoMs);missed=Math.min(5,missed+Math.max(0,extra));}
      var sr=document.getElementById('sRooms');if(sr)sr.classList.remove('on');
      var s2=document.getElementById('s2');if(s2)s2.classList.remove('on');
      var s3=document.getElementById('s3');if(s3)s3.classList.remove('on');
      document.getElementById('game').style.display='block';
      buildBoard();renderToks();renderBar();
      if(missed>=5){status('5 auto moves (AFK) — aap haar gaye',true);var wi=0;for(var i=0;i<players.length;i++)if(players[i].bot){wi=i;break;}endGame(wi);return true;}
      over=false;canRoll=true;autoThis=false;saveLive({afk:false,afkAt:null,rejoin:true});
      status('Wapas aa gaye — Auto left '+(5-missed)+'/5 — aapki baari');
      updBtn();if(players[cur]&&players[cur].bot)setTimeout(botTurn,600);else armTurnTimer();return true;
    }catch(e){console.error(e);return false;}
  };

  function markAfkLeave(){if(over||!players.length)return;var left=Math.max(0,5-missed);saveLive({afk:true,afkAt:Date.now(),afkLeft:left,autoMs:20000,deadline:Date.now()+(left>0?left*20000:3000)});}
  window.markAfkLeave=markAfkLeave;
  window.addEventListener('pagehide',function(){try{markAfkLeave();}catch(e){}});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'){try{markAfkLeave();}catch(e){}}});

  try{
    var saved0=JSON.parse(localStorage.getItem('joker_live')||'null');
    if(saved0&&saved0.active&&!saved0.over&&!saved0.settled&&user&&saved0.phone===user.phone){
      setTimeout(function(){window.doRejoin();},80);
    }
  }catch(e){}
})();
