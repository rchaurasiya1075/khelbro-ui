/* Custom bet limits for Crash — integer only */
(function(){
  var MAX=9999999, MIN=1;
  function toInt(v){var n=parseInt(v,10);if(isNaN(n))n=100;return Math.max(MIN,Math.min(MAX,n));}
  function patch(){
    if(typeof window._manAmt!=='function')return false;
    if(window._manAmt._custom)return true;
    var origMan=window._manAmt, origAdj=window._adjAmt, origSet=window._setAmt;
    window._manAmt=function(id,v){
      var n=toInt(v);
      try{
        if(typeof panels!=='undefined'&&panels[id]){
          panels[id].amount=n;
          var el=document.getElementById('amount-input-'+id);
          if(el){el.max=MAX;el.min=MIN;el.step=1;el.value=String(n);}
          if(typeof updatePanelUI==='function')updatePanelUI(id);
          return;
        }
      }catch(e){}
      origMan(id,n);
    };
    window._manAmt._custom=true;
    window._adjAmt=function(id,d){
      try{
        if(typeof panels!=='undefined'&&panels[id]){
          panels[id].amount=toInt((panels[id].amount||0)+d);
          var el=document.getElementById('amount-input-'+id);
          if(el){el.max=MAX;el.min=MIN;el.step=1;el.value=String(panels[id].amount);}
          if(typeof updatePanelUI==='function')updatePanelUI(id);
          return;
        }
      }catch(e){}
      origAdj(id,d);
    };
    if(typeof origSet==='function'){
      window._setAmt=function(id,v){
        var n=toInt(v);
        try{
          if(typeof panels!=='undefined'&&panels[id]){
            panels[id].amount=n;
            var el=document.getElementById('amount-input-'+id);
            if(el){el.value=String(n);}
            if(typeof updatePanelUI==='function')updatePanelUI(id);
            return;
          }
        }catch(e){}
        origSet(id,n);
      };
    }
    document.querySelectorAll('input[id^="amount-input-"]').forEach(function(el){
      el.min=MIN;el.max=MAX;el.step=1;
      el.value=String(toInt(el.value));
    });
    return true;
  }
  var n=0,t=setInterval(function(){if(patch()||++n>40)clearInterval(t)},200);
})();
