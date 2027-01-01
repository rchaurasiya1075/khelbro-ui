/* Admin Ludo force: user_win / bot_win from ls_ludo_control */
(function(){
  function wrap(){
    if(typeof finishGame!=='function')return false;
    if(finishGame._adminWrapped)return true;
    var orig=finishGame;
    window.finishGame=function(winner){
      try{
        var ctrl=JSON.parse(localStorage.getItem('ls_ludo_control')||'{}');
        if(ctrl.force==='user_win'&&typeof state!=='undefined'&&state&&state.players){
          var u=state.players.find(function(p){return p.isUser});
          if(u)winner=u;
        }else if(ctrl.force==='bot_win'&&typeof state!=='undefined'&&state&&state.players){
          var b=state.players.find(function(p){return !p.isUser});
          if(b)winner=b;
        }
      }catch(e){}
      return orig(winner);
    };
    finishGame._adminWrapped=true;
    return true;
  }
  var n=0,t=setInterval(function(){if(wrap()||++n>40)clearInterval(t)},250);
})();
