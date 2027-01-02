/* js/core-chips.js — SHARED only (chips + history). Do NOT put game UI here. */
(function(){
  if(window.LSChips) return;
  function loadUser(){try{return JSON.parse(localStorage.getItem('joker_user')||'null')}catch(e){return null}}
  function saveChips(chips){
    try{
      var u=loadUser(); if(!u||!u.phone)return;
      u.chips=Math.max(0,Math.floor(Number(chips)||0));
      localStorage.setItem('joker_user',JSON.stringify(u));
      var users=JSON.parse(localStorage.getItem('joker_users')||'{}');
      if(users[u.phone]){users[u.phone].chips=u.chips; localStorage.setItem('joker_users',JSON.stringify(users));}
      var hc=document.getElementById('ls-hdr-chips'); if(hc) hc.textContent=String(u.chips);
      var hdr=document.getElementById('hdrChips'); if(hdr) hdr.textContent=String(u.chips);
      var live=document.getElementById('liveChips'); if(live) live.textContent=String(u.chips);
    }catch(e){}
  }
  function getChips(){
    try{
      var u=loadUser(); if(!u)return 0;
      var users=JSON.parse(localStorage.getItem('joker_users')||'{}');
      if(users[u.phone]&&users[u.phone].chips!=null) return Math.floor(Number(users[u.phone].chips)||0);
      return Math.floor(Number(u.chips)||0);
    }catch(e){return 0}
  }
  function pushHistory(rec){
    try{
      var h=JSON.parse(localStorage.getItem('joker_history')||'[]');
      h.unshift(Object.assign({time:new Date().toISOString()},rec));
      localStorage.setItem('joker_history',JSON.stringify(h.slice(0,500)));
    }catch(e){}
  }
  function requireAuth(){
    var u=loadUser();
    if(!u||!u.phone){ location.href='login.html'; return null; }
    try{
      var m=JSON.parse(localStorage.getItem('ls_maintenance')||'{}');
      if(m.all){ alert(m.msg||'Maintenance'); location.href='dashboard.html'; return null; }
    }catch(e){}
    return u;
  }
  window.LSChips={loadUser:loadUser,saveChips:saveChips,getChips:getChips,pushHistory:pushHistory,requireAuth:requireAuth};
})();
