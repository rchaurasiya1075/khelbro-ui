/* AFK helper — settle only after deadline (5 auto window) */
(function(){
  var AUTO_MS = 20000;
  function settleLoss(bet, pc){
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
      var uc=document.getElementById('userChips'); if(uc) uc.textContent=u.chips;
    }catch(e){}
  }
  function checkExpired(){
    try{
      var live=JSON.parse(localStorage.getItem('joker_live')||'null');
      if(!live||!live.active||live.over||live.settled) return;
      if(live.deadline && Date.now()>=live.deadline){
        settleLoss(live.bet, live.pc);
      }
    }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', checkExpired);
  else checkExpired();
  setInterval(checkExpired, 5000);
})();
