(function(){
  var parts=[], need=4;
  window.__ludoPart=function(i,s){
    parts[i]=s;
    if(parts.filter(Boolean).length===need){
      var el=document.createElement('script');
      el.text=parts.join('');
      document.body.appendChild(el);
    }
  };
})();
