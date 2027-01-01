/* AFK leave: background 5 auto moves then opponent wins */
(function(){
  var AUTO_MS = 25000;
  function settleLoss(bet, pc, phone){
    try{
      var u=JSON.parse(localStorage.getItem('joker_user')||'{}');
      if(!u||!u.phone) return;
      bet=Number(bet)||0;
      u.chips=Math.max(0,(Number(u.chips)||0)-bet);
      localStorage.setItem('joker_user',JSON.stringify(u));
      var users=JSON.parse(localStorage.getItem('joker_users')||'{}');
      if(users[u.phone]){users[u.phone].chips=u.chips;localStorage.setItem('joker_users',JSON.stringify(users));}
      var h=JSON.parse(localStorage.getItem('joker_history')||'[]');
      h.unshift({time:new Date().toISOString(),phone:u.phone,players:pc||2,bet:bet,result:'lose',amount:-bet,reason:'afk5'});
      localStorage.setItem('joker_history',JSON.stringify(h.slice(0,500)));
      localStorage.setItem('joker_live',JSON.stringify({active:false,over:true,settled:true,bet:bet,pc:pc,phone:u.phone}));
      var hc=document.getElementById('hdrChips'); if(hc) hc.textContent=u.chips;
    }catch(e){}
  }

  window.addEventListener('pagehide', function(){
    try{
      var live=JSON.parse(localStorage.getItem('joker_live')||'null');
      if(!live||!live.active||live.over) return;
      var missed=Number(live.missed)||0;
      var left=Math.max(0,5-missed);
      live.afk=true;
      live.afkAt=Date.now();
      live.afkLeft=left;
      live.autoMs=AUTO_MS;
      live.deadline=Date.now()+(left>0?left*AUTO_MS:3000);
      localStorage.setItem('joker_live',JSON.stringify(live));
      if(left<=0) settleLoss(live.bet, live.pc, live.phone);
    }catch(e){}
  }, true);

  document.addEventListener('visibilitychange', function(){
    if(document.visibilityState!=='hidden') return;
    try{
      var live=JSON.parse(localStorage.getItem('joker_live')||'null');
      if(!live||!live.active||live.over) return;
      var missed=Number(live.missed)||0;
      var left=Math.max(0,5-missed);
      live.afk=true; live.afkAt=Date.now(); live.afkLeft=left; live.autoMs=AUTO_MS;
      live.deadline=Date.now()+(left>0?left*AUTO_MS:3000);
      localStorage.setItem('joker_live',JSON.stringify(live));
    }catch(e){}
  });

  function checkAfkOnLoad(){
    try{
      var live=JSON.parse(localStorage.getItem('joker_live')||'null');
      if(!live||!live.active||live.over) return;
      if(!live.afk) return;
      var autoMs=live.autoMs||AUTO_MS;
      var elapsed=Date.now()-(live.afkAt||live.saved||Date.now());
      var extra=Math.floor(elapsed/autoMs);
      var missed=Math.min(5,(Number(live.missed)||0)+extra);
      live.missed=missed;
      if(missed>=5 || (live.deadline && Date.now()>=live.deadline)){
        settleLoss(live.bet, live.pc, live.phone);
        var st=document.getElementById('status');
        if(st) st.textContent='5 auto moves (AFK) — aap haar gaye';
        var res=document.getElementById('result');
        if(res){ res.className='res lose'; res.textContent='AFK leave — opponent jeeta (-'+(live.bet||0)+')'; }
      } else {
        localStorage.setItem('joker_live',JSON.stringify(live));
      }
    }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', checkAfkOnLoad);
  else checkAfkOnLoad();
  setTimeout(checkAfkOnLoad, 800);
})();
