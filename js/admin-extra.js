(function(){
  function read(k,fb){try{var v=localStorage.getItem(k);if(v==null)return fb;return JSON.parse(v)}catch(e){return fb}}
  function write(k,v){localStorage.setItem(k,JSON.stringify(v))}
  function ensureTabs(){
    var tabs=document.querySelector('.tabs');
    if(!tabs||document.querySelector('[data-t="control"]'))return;
    var html='<button class="tab" data-t="control" onclick="showTab(\'control\')">Ludo Control</button>'+
      '<button class="tab" data-t="support" onclick="showTab(\'support\')">Support</button>'+
      '<button class="tab" data-t="chat" onclick="showTab(\'chat\')">Chat</button>';
    var maint=tabs.querySelector('[data-t="maint"]');
    if(maint)maint.insertAdjacentHTML('beforebegin',html);
    else tabs.insertAdjacentHTML('beforeend',html);
  }
  function ensurePanels(){
    if(document.getElementById('tab-control'))return;
    var panel=document.getElementById('panel');
    if(!panel)return;
    var html=
    '<div class="panel" id="tab-control"><div class="card"><h2>Ludo Game Control</h2>'+
    '<p class="muted">Next Ludo games ka result force karo.</p>'+
    '<label>Force result</label><select id="ludoForce"><option value="auto">Auto (normal)</option><option value="user_win">User always WIN</option><option value="bot_win">Bot always WIN (user lose)</option></select>'+
    '<label>Note</label><input id="ludoForceNote" placeholder="optional">'+
    '<button class="go" style="width:100%;margin-top:8px" onclick="saveLudoControl()">Save</button><p id="ludoCtrlMsg" class="muted"></p></div></div>'+
    '<div class="panel" id="tab-support"><div class="card"><h2>Customer Support Details</h2>'+
    '<label>WhatsApp (country code)</label><input id="supWa" placeholder="9198xxxxxxxx">'+
    '<label>WhatsApp message</label><input id="supWaMsg" placeholder="Hello">'+
    '<label>Support email</label><input id="supEmail" type="email">'+
    '<label>Support mobile</label><input id="supPhone">'+
    '<label>Display name</label><input id="supName" placeholder="Ludo Sikka Support">'+
    '<button class="go" style="width:100%;margin-top:8px" onclick="saveSupportDetails()">Save Support</button><p id="supMsg" class="muted"></p></div></div>'+
    '<div class="panel" id="tab-chat"><div class="card"><h2>User Support Tickets</h2><p class="muted">User chat se human support maange to ticket yahan aata hai.</p><div id="ticketList"></div></div>'+
    '<div class="card" id="ticketReplyBox" style="display:none"><h2>Reply</h2><div id="ticketMeta" class="muted"></div>'+
    '<label>Admin reply</label><input id="ticketReply"><button class="go" style="width:100%;margin-top:8px" onclick="sendTicketReply()">Send Reply</button><p id="ticketMsg" class="muted"></p></div></div>';
    panel.insertAdjacentHTML('beforeend',html);
  }
  window.saveLudoControl=function(){var f=document.getElementById('ludoForce').value;var note=(document.getElementById('ludoForceNote').value||'').trim();write('ls_ludo_control',{force:f,note:note,updatedAt:new Date().toISOString()});document.getElementById('ludoCtrlMsg').textContent='Saved: '+f};
  window.saveSupportDetails=function(){var wa=(document.getElementById('supWa').value||'').replace(/\D/g,'');var msg=(document.getElementById('supWaMsg').value||'').trim();var email=(document.getElementById('supEmail').value||'').trim();var phone=(document.getElementById('supPhone').value||'').replace(/\D/g,'');var name=(document.getElementById('supName').value||'').trim()||'Ludo Sikka Support';
    write('ls_support',{wa:wa,msg:msg||'Hello'});
    var pay=read('ls_payment',{});pay.supportEmail=email;pay.supportPhone=phone||wa;pay.name=name||pay.name;write('ls_payment',pay);write('joker_pay',pay);
    document.getElementById('supMsg').textContent='Saved';
    if(window.LSCloud&&LSCloud.savePay)LSCloud.savePay(pay).catch(function(){})};
  var _activeTicket=null;
  window.renderTickets=function(){var list=read('joker_support_tickets',[]);if(!Array.isArray(list))list=[];var box=document.getElementById('ticketList');if(!box)return;
    if(!list.length){box.innerHTML='<div class="empty">No tickets — user chat se support maange to yahan aayega</div>';return}
    box.innerHTML='';list.slice(0,50).forEach(function(t){
      var row=document.createElement('div');row.className='row';
      var st=t.status||'open';var badge=st==='replied'?'b-green':'b-blue';
      row.innerHTML='<div class="meta"><span class="badge '+badge+'">'+st+'</span> <b>'+(t.issue||'Support')+'</b><br><span class="muted">📱 '+(t.phone||'-')+' · '+(t.name||'')+'</span>'+(t.reply?'<br><span class="muted">Admin: '+t.reply+'</span>':'')+'</div>';
      var btn=document.createElement('button');btn.className='ok';btn.textContent='Reply';
      btn.onclick=function(){_activeTicket=t;document.getElementById('ticketReplyBox').style.display='block';document.getElementById('ticketMeta').textContent=(t.name||'')+' · '+(t.phone||'');document.getElementById('ticketReply').value=t.reply||''};
      row.appendChild(btn);box.appendChild(row);
    })};
  window.sendTicketReply=function(){if(!_activeTicket)return;var txt=(document.getElementById('ticketReply').value||'').trim();if(!txt){document.getElementById('ticketMsg').textContent='Reply likho';return}
    var list=read('joker_support_tickets',[]);if(!Array.isArray(list))list=[];
    var item=list.find(function(x){return x.id===_activeTicket.id});if(item){item.reply=txt;item.status='replied';item.repliedAt=new Date().toISOString()}
    write('joker_support_tickets',list);document.getElementById('ticketMsg').textContent='Reply saved';renderTickets()};
  function loadAll(){
    var c=read('ls_ludo_control',{});var sel=document.getElementById('ludoForce');if(sel)sel.value=c.force||'auto';
    var n=document.getElementById('ludoForceNote');if(n)n.value=c.note||'';
    var s=read('ls_support',{});var pay=read('ls_payment',{});
    var el=document.getElementById('supWa');if(el)el.value=s.wa||'';
    el=document.getElementById('supWaMsg');if(el)el.value=s.msg||'';
    el=document.getElementById('supEmail');if(el)el.value=pay.supportEmail||'';
    el=document.getElementById('supPhone');if(el)el.value=pay.supportPhone||'';
    el=document.getElementById('supName');if(el)el.value=pay.name||'';
    renderTickets();
  }
  var _show=window.showTab;
  window.showTab=function(id){
    if(_show)_show(id);
    else{
      document.querySelectorAll('.panel').forEach(function(p){p.classList.remove('on')});
      document.querySelectorAll('.tab').forEach(function(t){t.classList.toggle('on',t.getAttribute('data-t')===id)});
      var el=document.getElementById('tab-'+id);if(el)el.classList.add('on');
    }
    if(id==='chat')renderTickets();
    if(id==='control'||id==='support')loadAll();
  };
  function boot(){ensureTabs();ensurePanels();loadAll()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,300)});
  else setTimeout(boot,300);
})();
