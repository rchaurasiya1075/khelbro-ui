(function(){
  function phone(){
    try{return (JSON.parse(localStorage.getItem('joker_user')||'{}').phone)||''}catch(e){return ''}
  }
  function loadGC(cb){
    if(window.GameControl){cb();return}
    var s=document.createElement('script');
    s.src='js/game-control.js?v=1';
    s.onload=cb;
    document.head.appendChild(s);
  }
  function install(){
    loadGC(function(){
      // Patch Math path used by engine: intercept random 1-6 via wrapping when roll happens
      // Prefer patching window if engine exposes - otherwise override at startFromLobby boundary
      var _roll=window.roll;
      if(typeof _roll==='function'){
        // engine uses internal val=1+Math.floor(Math.random()*6)
        // Monkey-patch Math.random during user/bot rolls is fragile.
        // Instead expose helper used if engine checks GameControl
        window.__ludoDice=function(isUser){
          return GameControl.biasDice('ludo',!!isUser,phone());
        };
      }
      window.__ludoDice=function(isUser){
        if(!window.GameControl)return 1+Math.floor(Math.random()*6);
        return GameControl.biasDice('ludo',!!isUser,phone());
      };
    });
  }
  install();
})();
