(function(){
  if(window.LSDeposit)return;
  function loadUser(){try{return JSON.parse(localStorage.getItem('joker_user')||'null')}catch(e){return null}}
  function ensureModal(){
    if(document.getElementById('modalDepositShared'))return;
    var d=document.createElement('div');
    d.id='modalDepositShared';
    d.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:9999;align-items:center;justify-content:center;padding:20px';
    d.innerHTML='<div style="background:#12182a;border-radius:20px;padding:22px;width:100%;max-width:360px;border:1px solid #243049;max-height:80vh;overflow-y:auto">'+
      '<h3 style="font-size:17px;margin:0 0 14px;text-align:center;color:#f1f5f9">Deposit Chips</h3>'+
      '<div id="depPayBox" style="text-align:center;margin-bottom:12px;color:#94a3b8;font-size:13px">Loading…</div>'+
      '<label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:6px">Amount (min 100)</label>'+
      '<input id="depAmtShared" type="number" placeholder="100" style="width:100%;padding:12px;border-radius:12px;border:1px solid #243049;background:#0a0e17;color:#fff;font-size:15px;margin-bottom:12px;box-sizing:border-box">'+
      '<label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:6px">Payment screenshot</label>'+
      '<input id="depShotShared" type="file" accept="image/*" style="width:100%;margin-bottom:12px;color:#fff">'+
      '<div style="display:flex;gap:10px">'+
      '<button type="button" id="depCancelShared" style="flex:1;padding:12px;border:none;border-radius:12px;font-weight:700;cursor:pointer;background:#1e2740;color:#fff">Cancel</button>'+
      '<button type="button" id="depSubmitShared" style="flex:1;padding:12px;border:none;border-radius:12px;font-weight:700;cursor:pointer;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff">Submit</button>'+
      '</div></div>';
    document.body.appendChild(d);
    d.addEventListener('click',function(e){if(e.target===d)close()});
    document.getElementById('depCancelShared').onclick=close;
    document.getElementById('depSubmitShared').onclick=submit;
  }
  function paintPay(){
    var box=document.getElementById('depPayBox');
    var pay={};try{pay=JSON.parse(localStorage.getItem('ls_payment')||localStorage.getItem('joker_pay')||'{}')}catch(e){}
    if(!pay||(!pay.upi&&!pay.qr)){box.innerHTML='Admin ne UPI/QR set nahi kiya';return}
    var h='';
    if(pay.qr)h+='<img src="'+pay.qr+'" style="width:160px;height:160px;object-fit:contain;background:#fff;border-radius:12px">';
    h+='<div style="margin-top:8px;color:#e2e8f0"><b>'+(pay.name||'')+'</b><br>'+(pay.upi||'')+'</div>';
    box.innerHTML=h;
    if(window.LSCloud&&LSCloud.loadPay)LSCloud.loadPay().then(function(p){if(p){try{localStorage.setItem('ls_payment',JSON.stringify(p))}catch(e){}paintPay()}});
  }
  function open(){
    var u=loadUser();if(!u||!u.phone){location.href='login.html';return}
    ensureModal();
    document.getElementById('modalDepositShared').style.display='flex';
    paintPay();
  }
  function close(){var m=document.getElementById('modalDepositShared');if(m)m.style.display='none'}
  function shrink(file,cb){var r=new FileReader();r.onload=function(){var img=new Image();img.onload=function(){var c=document.createElement('canvas'),max=800,w=img.width,h=img.height;if(w>max||h>max){var s=Math.min(max/w,max/h);w=Math.round(w*s);h=Math.round(h*s)}c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);cb(c.toDataURL('image/jpeg',0.7))};img.src=r.result};r.readAsDataURL(file)}
  function submit(){
    var u=loadUser();if(!u)return;
    var amt=parseInt(document.getElementById('depAmtShared').value,10)||0;
    var file=document.getElementById('depShotShared').files[0];
    if(amt<100){alert('Min 100');return}if(!file){alert('Screenshot daalo');return}
    shrink(file,function(shot){
      var rec={id:'d'+Date.now(),phone:u.phone,name:u.name||'Player',amount:amt,status:'pending',shot:shot,time:new Date().toISOString()};
      var list=[];try{list=JSON.parse(localStorage.getItem('joker_deposits')||'[]')}catch(e){}
      list.unshift(rec);localStorage.setItem('joker_deposits',JSON.stringify(list));
      try{localStorage.setItem('ludosikka_deposits',JSON.stringify(list))}catch(e){}
      if(window.LSCloud&&LSCloud.addDeposit)LSCloud.addDeposit(rec).catch(function(){});
      close();alert('Deposit request bhej di');
    });
  }
  function wireButtons(){
    ['recharge-btn'].forEach(function(id){
      var el=document.getElementById(id);
      if(el){el.onclick=function(e){e.preventDefault();open()}}
    });
    document.querySelectorAll('[data-open-deposit]').forEach(function(el){
      el.addEventListener('click',function(e){e.preventDefault();open()});
    });
  }
  window.LSDeposit={open:open,close:close};
  window.openDeposit=open;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wireButtons);
  else wireButtons();
})();
