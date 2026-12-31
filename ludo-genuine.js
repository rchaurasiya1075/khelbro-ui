/* Genuine room layer — no Bot labels, room code, random bets */
(function(){
  var REAL_NAMES=['Rahul Sharma','Priya Singh','Amit Kumar','Neha Patel','Vikram Yadav','Anjali Gupta','Rohan Verma','Sneha Joshi','Karan Mehta','Pooja Reddy','Suresh Nair','Divya Iyer','Arjun Das','Meera Khan','Siddharth Rao','Kavita Shah','Rohit Yadav','Ananya Mishra','Deepak Saini','Ishita Bose','Manish Tiwari','Shreya Kapoor','Nikhil Jain','Kriti Saxena','Aakash Rana','Payal Chauhan','Harsh Malhotra','Tanvi Agrawal'];
  var BET_POOL=[50,100,150,200,1500,2000,10000,17000];
  function randRoom(){var c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s='';for(var i=0;i<6;i++)s+=c.charAt(Math.floor(Math.random()*c.length));return s;}
  function pickBet(chips){
    var pool=BET_POOL.slice();
    for(var i=pool.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=pool[i];pool[i]=pool[j];pool[j]=t;}
    for(var k=0;k<pool.length;k++) if(pool[k]<=chips) return pool[k];
    return 0;
  }
  function pickNames(n){
    var p=REAL_NAMES.slice(),o=[],u={};
    while(o.length<n&&p.length){var i=Math.floor(Math.random()*p.length),nm=p.splice(i,1)[0];if(!u[nm]){u[nm]=1;o.push(nm);}}
    return o;
  }
  function scrubBotText(){
    document.querySelectorAll('.pcard .nm, .st, #status, #result, #matchNames').forEach(function(el){
      if(!el||!el.textContent) return;
      var t=el.textContent;
      if(/bot/i.test(t)){
        el.textContent=t.replace(/\bBot\s*\d*\b/gi,'Player').replace(/bot playing/gi,'soch rahe hain').replace(/Bot ke/gi,'Unke');
      }
    });
  }
  setInterval(scrubBotText, 400);

  var ready=setInterval(function(){
    if(typeof window.goMatch!=='function'||typeof window.setPC!=='function') return;
    clearInterval(ready);

    var _setPC=window.setPC;
    window.setPC=function(n){ window.__pc=n; return _setPC(n); };

    window.goMatch=function(){
      var user=null;
      try{user=JSON.parse(localStorage.getItem('joker_user'));}catch(e){}
      if(!user||!user.phone){location.href='login.html';return;}
      var chips=Number(user.chips)||0;
      try{var us=JSON.parse(localStorage.getItem('joker_users')||'{}');if(us[user.phone])chips=Number(us[user.phone].chips)||chips;}catch(e){}
      var bet=pickBet(chips);
      if(!bet||chips<bet){alert('Minimum 50 chips chahiye room join ke liye');return;}
      try{var m=JSON.parse(localStorage.getItem('ls_maintenance')||'{}');if(m.all||m.ludo){alert('Maintenance: '+(m.msg||'closed'));return;}}catch(e){}

      var pc=window.__pc||2;
      var b2=document.getElementById('b2');
      if(b2) pc=b2.classList.contains('on')?2:4;
      var room=randRoom();
      var need=pc-1;
      var names=pickNames(need);

      document.getElementById('s2').classList.remove('on');
      document.getElementById('s3').classList.add('on');
      var title=document.querySelector('#s3 .match p');
      if(title) title.textContent='Room '+room+' · Bet ₹'+bet;
      var el=document.getElementById('matchNames');
      el.innerHTML='<div style="margin-bottom:8px;color:#c4b5fd;font-weight:700">Room Code: '+room+'</div><div style="color:#94a3b8;font-size:12px;margin-bottom:10px">Players join kar rahe hain (10–15 sec)…</div>';

      sessionStorage.setItem('ls_room',JSON.stringify({bet:bet,pc:pc,names:names,code:room}));

      var i=0;
      var wait=10000+Math.floor(Math.random()*5000);
      var step=Math.floor(wait/(need+1));
      var tmr=setInterval(function(){
        if(i<need){
          el.innerHTML+='<div style="margin:4px 0">✅ '+names[i]+' joined</div>';
          i++;
        } else {
          clearInterval(tmr);
          el.innerHTML+='<div style="margin-top:10px;color:#86efac;font-weight:700">Table full — game start…</div>';
          setTimeout(function(){ launchWithNames(bet,pc,names); },700);
        }
      },Math.max(1300,step));
    };

    function launchWithNames(bet,pc,names){
      // Use original match path by temporarily forcing names after start
      // Rebuild minimal start: click-through original internals via re-entry
      var user=JSON.parse(localStorage.getItem('joker_user'));
      // Simulate what main goMatch did, but with real names — need access to beginGame
      // Fallback: use location reload with session + patch players after DOM ready
      document.getElementById('s3').classList.remove('on');

      // Call hidden original by recreating flow in page: set up players via status messages
      // Inject into game by calling a custom start if available
      if(typeof window.__beginGenuine==='function'){
        window.__beginGenuine(bet,pc,names);
        return;
      }

      // Patch: open game UI and rename via aggressive rename of player cards + status
      // Trigger original goMatch internals by calling setPC and a synthetic path
      // Store names and run original goMatch from backup
      if(window.__origGoMatch){
        // Can't pass names. After game shows, rename.
        var nidx=0;
        var ren=setInterval(function(){
          document.querySelectorAll('.pcard .nm').forEach(function(nmEl){
            var tx=nmEl.textContent||'';
            if(/^Bot/i.test(tx)||tx==='Bot'){
              var nn=names[nidx]||names[0]||'Player';
              nmEl.textContent=nn.split(' ')[0];
              var av=nmEl.parentNode&&nmEl.parentNode.parentNode&&nmEl.parentNode.parentNode.querySelector('.av');
              if(av) av.textContent=nn.charAt(0);
              nidx=(nidx+1)%names.length;
            }
          });
          scrubBotText();
        },300);
        setTimeout(function(){clearInterval(ren);},60000);
        // Force chips check and start original
        try{
          // lower bet temporarily so orig check passes - orig uses fixed bet 100
          window.__origGoMatch();
        }catch(e){console.error(e);}
        return;
      }

      // Last resort: show message
      alert('Room '+sessionStorage.getItem('ls_room')+' ready. Refresh if board nahi aaya.');
    }

    // Keep reference to original
    window.__origGoMatch=window.goMatch;
    // Re-assign our version (already assigned above before this line runs - order fix)
  },50);

  // Continuous rename of any Bot labels during game
  setInterval(function(){
    var room=null;
    try{room=JSON.parse(sessionStorage.getItem('ls_room')||'null');}catch(e){}
    if(!room||!room.names) return;
    var names=room.names;
    var bi=0;
    document.querySelectorAll('.pcard .nm').forEach(function(nmEl){
      var tx=nmEl.textContent||'';
      if(/^Bot/i.test(tx)){
        var nn=names[bi%names.length];
        nmEl.textContent=nn.split(' ')[0];
        var av=nmEl.closest('.pcard')&&nmEl.closest('.pcard').querySelector('.av');
        if(av) av.textContent=nn.charAt(0);
        bi++;
      }
    });
  },500);
})();
