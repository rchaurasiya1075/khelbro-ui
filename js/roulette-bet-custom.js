/* Custom chip amount for Roulette — integer only */
(function(){
  function wire(){
    var row=null;
    document.querySelectorAll('.chip-btn').forEach(function(b){if(!row)row=b.parentElement});
    if(!row)return false;
    if(!document.getElementById('custom-chip')){
      ['200','500','1000'].forEach(function(v){
        if(row.querySelector('[data-chip="'+v+'"]'))return;
        var b=document.createElement('button');
        b.type='button';b.className='chip-btn';b.setAttribute('data-chip',v);
        b.textContent=v==='1000'?'1k':v;
        b.style.background=v==='200'?'#7c3aed':(v==='500'?'#be185d':'#0f766e');
        b.style.color='#fff';
        row.appendChild(b);
      });
      var inp=document.createElement('input');
      inp.id='custom-chip';inp.type='number';inp.min='1';inp.max='9999999';inp.step='1';inp.inputMode='numeric';inp.placeholder='Custom';
      inp.style.cssText='width:64px;height:40px;border-radius:12px;border:2px solid #475569;background:#0f172a;color:#fff;font-weight:800;font-size:12px;text-align:center';
      row.appendChild(inp);
    }
    var custom=document.getElementById('custom-chip');
    if(!custom||custom.dataset.wired)return true;
    custom.dataset.wired='1';
    function setChip(n){
      n=Math.floor(Math.max(1,Math.min(9999999,Number(n)||1)));
      try{selectedChip=n}catch(e){window.selectedChip=n}
      return n;
    }
    custom.addEventListener('change',function(){
      var n=setChip(parseInt(this.value,10));this.value=String(n);
      document.querySelectorAll('.chip-btn').forEach(function(b){b.classList.remove('selected')});
    });
    custom.addEventListener('input',function(){
      var n=parseInt(this.value,10);
      if(!isNaN(n)&&n>=1)setChip(n);
    });
    document.querySelectorAll('.chip-btn').forEach(function(btn){
      if(btn.dataset.customWired)return;
      btn.dataset.customWired='1';
      btn.addEventListener('click',function(){
        var v=setChip(Number(btn.getAttribute('data-chip')));
        document.querySelectorAll('.chip-btn').forEach(function(b){b.classList.remove('selected')});
        btn.classList.add('selected');
        var ci=document.getElementById('custom-chip');if(ci)ci.value='';
      });
    });
    return true;
  }
  var n=0,t=setInterval(function(){if(wire()||++n>50)clearInterval(t)},250);
})();
