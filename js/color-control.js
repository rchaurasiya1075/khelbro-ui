(function(){
  function install(){
    if(!window.GameControl){
      var s=document.createElement('script');
      s.src='js/game-control.js?v=1';
      s.onload=function(){setTimeout(install,50)};
      document.head.appendChild(s);
      return;
    }
    if(typeof pickControlledNumber!=='function'){
      setTimeout(install,150);
      return;
    }
    var _payout=typeof payoutForNumber==='function'?payoutForNumber:null;
    window.pickControlledNumber=function(bets){
      if(!bets||!bets.length)return Math.floor(Math.random()*10);
      var periodBet=0;
      for(var i=0;i<bets.length;i++)periodBet+=Number(bets[i].total)||0;
      var candidates=[];
      for(var n=0;n<=9;n++){
        var pay=_payout?_payout(bets,n):0;
        var score=Math.random()*12;
        if(pay===0)score+=25;
        if(pay>0&&pay<=periodBet*1.2)score+=8;
        if(pay>periodBet*3)score-=50;
        candidates.push({n:n,pay:pay,score:score});
      }
      var phone='';
      try{phone=(JSON.parse(localStorage.getItem('joker_user')||'{}').phone)||''}catch(e){}
      return GameControl.filterColorWin(bets,candidates,phone);
    };
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(install,400)});
  else setTimeout(install,400);
})();
