/* Custom amount for Color — integer only */
(function(){
  function wire(){
    var custom=document.getElementById('custom-amount');
    if(!custom){
      var box=document.querySelector('.amount-btn')&&document.querySelector('.amount-btn').parentElement;
      if(!box)return false;
      ['1000','5000'].forEach(function(v){
        if(box.querySelector('[data-amount="'+v+'"]'))return;
        var b=document.createElement('button');
        b.type='button';b.setAttribute('data-amount',v);
        b.className='amount-btn py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold text-sm';
        b.textContent='\u20b9'+(v==='1000'?'1k':'5k');
        box.appendChild(b);
      });
      var inp=document.createElement('input');
      inp.id='custom-amount';inp.type='number';inp.min='1';inp.max='9999999';inp.step='1';inp.inputMode='numeric';inp.placeholder='Custom \u20b9';
      inp.className='py-2 px-2 rounded-lg border border-slate-300 text-slate-800 font-bold text-sm text-center';
      box.appendChild(inp);
      custom=inp;
    }
    if(custom.dataset.wired)return true;
    custom.dataset.wired='1';
    function apply(n){
      n=Math.floor(Math.max(1,Math.min(9999999,Number(n)||1)));
      try{
        if(typeof selectedBet!=='undefined')selectedBet.amount=n;
        if(typeof updateAmountButtons==='function')updateAmountButtons(0);
        if(typeof updateModalTotal==='function')updateModalTotal();
      }catch(e){}
      return n;
    }
    custom.addEventListener('change',function(){
      var n=apply(parseInt(this.value,10));this.value=String(n);
    });
    custom.addEventListener('input',function(){
      var n=parseInt(this.value,10);
      if(!isNaN(n)&&n>=1)apply(n);
    });
    document.querySelectorAll('.amount-btn').forEach(function(btn){
      if(btn.dataset.customWired)return;
      btn.dataset.customWired='1';
      btn.addEventListener('click',function(){
        var n=parseInt(btn.getAttribute('data-amount'),10);
        if(!isNaN(n)){
          apply(n);
          var ci=document.getElementById('custom-amount');if(ci)ci.value='';
        }
      });
    });
    return true;
  }
  var n=0,t=setInterval(function(){if(wire()||++n>50)clearInterval(t)},250);
})();
