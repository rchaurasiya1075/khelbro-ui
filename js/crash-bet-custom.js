/* Custom bet limits for Crash — load after crash-game.js */
(function(){
  var MAX=9999999, MIN=1;
  function patch(){
    if(typeof window._manAmt!=='function')return false;
    if(window._manAmt._custom)return true;
    var origMan=window._manAmt, origAdj=window._adjAmt;
    window._manAmt=function(id,v){
      origMan(id,v);
      try{
        if(typeof panels!=='undefined'&&panels[id]){
          var n=parseFloat(v);
          if(isNaN(n))n=100;
          n=Math.max(MIN,Math.min(MAX,n));
          panels[id].amount=n;
          var el=document.getElementById('amount-input-'+id);
          if(el){el.max=MAX;el.min=MIN;el.step=1;el.value=n.toFixed(2);}
        }
      }catch(e){}
    };
    window._manAmt._custom=true;
    window._adjAmt=function(id,d){
      origAdj(id,d);
      try{
        if(typeof panels!=='undefined'&&panels[id]){
          panels[id].amount=Math.max(MIN,Math.min(MAX,panels[id].amount));
          var el=document.getElementById('amount-input-'+id);
          if(el){el.max=MAX;el.min=MIN;el.step=1;el.value=panels[id].amount.toFixed(2);}
        }
      }catch(e){}
    };
    document.querySelectorAll('input[id^="amount-input-"]').forEach(function(el){
      el.min=MIN;el.max=MAX;el.step=1;
    });
    return true;
  }
  var n=0,t=setInterval(function(){if(patch()||++n>40)clearInterval(t)},200);
})();
