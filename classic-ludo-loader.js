(function(){
  var parts = [];
  window.__ludoPart = function(i, s){ parts[i]=s; if(parts.filter(Boolean).length===3){ var code=parts.join(''); var el=document.createElement('script'); el.text=code; document.body.appendChild(el); } };
})();
