(function(){
  function read(k,fb){try{var v=localStorage.getItem(k);if(v==null)return fb;return JSON.parse(v)}catch(e){return fb}}
  function write(k,v){localStorage.setItem(k,JSON.stringify(v))}
  function ensureScript(src,cb){
    if(document.querySelector('script[src*="game-control"]')){if(cb)cb();return}
    var s=document.createElement('script');s.src=src;s.onload=function(){if(cb)cb()};document.head.appendChild(s);
  }
  function ensureTabs(){
    var tabs=document.querySelector('.tabs');
    if(!tabs)return;
    if(!document.querySelector('[data-t="risk"]')){
      var html='<button class="tab" data-t="risk" onclick="showTab(\'risk\')">Risk Control</button>';
      var first=tabs.querySelector('[data-t="games"]')||tabs.querySelector('[data-t="money"]');
      if(first)first.insertAdjacentHTML('afterend',html);
      else tabs.insertAdjacentHTML('beforeend',html);
    }
    if(!document.querySelector('[data-t="control"]')){
      var h2='<button class="tab" data-t="control" onclick="showTab(\'control\')">Ludo Force</button>'+
        '<button class="tab" data-t="support" onclick="showTab(\'support\')">Support</button>'+
        '<button class="tab" data-t="chat" onclick="showTab(\'chat\')">Chat</button>';
      var maint=tabs.querySelector('[data-t="maint"]');
      if(maint)maint.insertAdjacentHTML('beforebegin',h2);
      else tabs.insertAdjacentHTML('beforeend',h2);
    }
  }
  function ensurePanels(){
    var panel=document.getElementById('panel');
    if(!panel)return;
    if(!document.getElementById('tab-risk')){
      var risk=
      '<div class="panel" id="tab-risk">'+
      '<div class="card"><h2>Pool Protection (Real users)</h2>'+
      '<p class="muted">Admin test users ke deposit pool me count nahi. Real users total win deposit se zyada nahi le sakte.</p>'+
      '<div class="stats" id="poolStats"></div>'+
      '<label>Max payout ratio (of real deposits)</label>'+
      '<select id="poolRatio"><option value="0.7">70%</option><option value="0.8" selected>80%</option><option value="0.85">85%</option><option value="0.9">90%</option></select>'+
      '<button class="go" style="width:100%;margin-top:8px" onclick="savePoolSettings()">Save Pool Settings</button>'+
      '<p id="poolMsg" class="muted"></p></div>'+
      '<div class="card"><h2>Per-Game Controllers</h2>'+
      '<p class="muted">Strong = house edge high. Soft = user zyada jeete. Force = lock results.</p>'+
      '<div id="gameCtrlList"></div>'+
      '<button class="go" style="width:100%;margin-top:12px" onclick="saveAllGameControls()">Save All Game Controls</button>'+
      '<p id="gameCtrlMsg" class="muted"></p></div>'+
      '<div class="card"><h2>Mark Admin / Test User</h2>'+
      '<p class="muted">In users ka deposit pool me nahi jata.</p>'+
      '<label>Phone (10 digit)</label><input id="adminMarkPhone" placeholder="98xxxxxxxx">'+
      '<button class="go" style="width:100%;margin-top:8px" onclick="markAdminUser(true)">Mark as Admin User</button>'+
      '<button class="ok" style="width:100%;margin-top:8px;padding:12px;border:none;border-radius:12px;font-weight:700;cursor:pointer" onclick="markAdminUser(false)">Mark as Real User</button>'+
      '<p id="adminMarkMsg" class="muted"></p>'+
      '<div id="adminUserList" style="margin-top:12px"></div></div></div>';
      panel.insertAdjacentHTML('beforeend',risk);
    }
    if(!document.getElementById('tab-control')){
      var html=
      '<div class="panel" id="tab-control"><div class="card"><h2>Ludo Quick Force</h2>'+
      '<label>Force result</label><select id="ludoForce"><option value="auto">Auto</option><option value="user_win">User always WIN</option><option value="bot_win">Bot always WIN</option></select>'+
      '<button class="go" style="width:100%;margin-top:8px" onclick="saveLudoControl()">Save</button><p id="ludoCtrlMsg" class="muted"></p></div></div>'+
      '<div class="panel" id="tab-support"><div class="card"><h2>Customer Support</h2>'+
      '<label>WhatsApp</label><input id="supWa" placeholder="9198xxxxxxxx">'+
      '<label>Message</label><input id="supWaMsg" placeholder="Hello">'+
      '<label>Email</label><input id="supEmail" type="email">'+
      '<label>Mobile</label><input id="supPhone">'+
      '<label>Name</label><input id="supName">'+
      '<button class="go" style="width:100%;margin-top:8px" onclick="saveSupportDetails()">Save Support</button><p id="supMsg" class="muted"></p></div></div>'+
      '<div class="panel" id="tab-chat"><div class="card"><h2>Support Tickets</h2><div id="ticketList"></div></div>'+
      '<div class="card" id="ticketReplyBox" style="display:none"><h2>Reply</h2><div id="ticketMeta" class="muted"></div>'+
      '<label>Reply</label><input id="ticketReply"><button class="go" style="width:100%;margin-top:8px" onclick="sendTicketReply()">Send</button><p id="ticketMsg" class="muted"></p></div></div>';
      panel.insertAdjacentHTML('beforeend',html);
    }
  }
  function gameRowHtml(name,g){
    var modes='<option value="strong"'+(g.mode==='strong'?' selected':'')+'>Strong (House ~22%)</option>'+
      '<option value="normal"'+(g.mode==='normal'?' selected':'')+'>Normal (~38%)</option>'+
      '<option value="medium"'+(g.mode==='medium'?' selected':'')+'>Medium (~48%)</option>'+
      '<option value="soft"'+(g.mode==='soft'?' selected':'')+'>Soft (User ~58%)</option>';
    var force='<option value="auto"'+(g.force==='auto'?' selected':'')+'>Auto</option>'+
      '<option value="user_win"'+(g.force==='user_win'?' selected':'')+'>Force USER win</option>'+
      '<option value="house_win"'+(g.force==='house_win'||g.force==='bot_win'?' selected':'')+'>Force HOUSE win</option>';
    return '<div class="card" style="background:#0b1120;margin-bottom:10px" data-gname="'+name+'">'+'
      <h2 style="text-transform:capitalize">'+name+'</h2>'+
      '<label>Mode</label><select class="gc-mode">'+modes+'</select>'+
      '<label>User win probability %</label><input class="gc-pct" type="number" min="5" max="90" value="'+(g.userWinPct||30)+'">'+'
      <label>Force</label><select class="gc-force">'+force+'</select>'+
      '<label>Max win multiplier (vs bet)</label><input class="gc-mult" type="number" min="1" max="20" value="'+(g.maxMult||5)+'">'+'
      <label><input type="checkbox" class="gc-on"'+(g.enabled!==false?' checked':'')+'> Game enabled</label></div>';
  }
  window.renderRiskPanel=function(){
    if(!window.GameControl)return;
    var c=GameControl.load();
    var pool=GameControl.poolRoom();
    var ps=document.getElementById('poolStats');
    if(ps){ps.innerHTML='<div class="stat"><div class="n">'+Math.floor(pool.deposits).toLocaleString()+'</div><div class="l">Real deposits</div></div><div class="stat"><div class="n">'+Math.floor(pool.paid).toLocaleString()+'</div><div class="l">Real wins paid</div></div><div class="stat"><div class="n">'+Math.floor(pool.room).toLocaleString()+'</div><div class="l">Room left</div></div><div class="stat"><div class="n">'+(pool.tight?'TIGHT':'OK')+'</div><div class="l">Pool status</div></div>'}
    var pr=document.getElementById('poolRatio');if(pr)pr.value=String(c.pool.maxPayRatio||0.8);
    var box=document.getElementById('gameCtrlList');
    if(box){
      box.innerHTML='';
      ['ludo','color','snake'].forEach(function(name){
        var g=c.games[name]||GameControl.DEFAULT_GAMES[name];
        box.insertAdjacentHTML('beforeend',gameRowHtml(name,g));
      });
      box.querySelectorAll('.gc-mode').forEach(function(sel){
        sel.onchange=function(){
          var card=sel.closest('[data-gname]');
          var mode=sel.value;
          var pct=card.querySelector('.gc-pct');
          if(GameControl.MODES[mode]&&pct)pct.value=GameControl.MODES[mode].userWinPct;
        };
      });
    }
    renderAdminUsers();
  };
  window.savePoolSettings=function(){
    if(!window.GameControl)return;
    var c=GameControl.load();
    c.pool.maxPayRatio=parseFloat(document.getElementById('poolRatio').value)||0.8;
    GameControl.save(c);
    document.getElementById('poolMsg').textContent='Pool ratio saved';
    renderRiskPanel();
  };
  window.saveAllGameControls=function(){
    if(!window.GameControl)return;
    var c=GameControl.load();
    document.querySelectorAll('#gameCtrlList [data-gname]').forEach(function(card){
      var name=card.getAttribute('data-gname');
      c.games[name]={
        mode:card.querySelector('.gc-mode').value,
        userWinPct:parseInt(card.querySelector('.gc-pct').value,10)||30,
        force:card.querySelector('.gc-force').value,
        maxMult:parseFloat(card.querySelector('.gc-mult').value)||5,
        enabled:card.querySelector('.gc-on').checked
      };
      if(name==='ludo'){
        var f=c.games.ludo.force;
        write('ls_ludo_control',{force:f==='house_win'?'bot_win':f,updatedAt:new Date().toISOString()});
      }
    });
    GameControl.save(c);
    document.getElementById('gameCtrlMsg').textContent='All game controls saved';
    renderRiskPanel();
  };
  window.markAdminUser=function(asAdmin){
    var ph=(document.getElementById('adminMarkPhone').value||'').replace(/\D/g,'').slice(-10);
    if(ph.length!==10){document.getElementById('adminMarkMsg').textContent='Valid 10-digit phone';return}
    var users=read('joker_users',{});
    if(!users[ph])users[ph]={name:'AdminTest',chips:0};
    users[ph].isAdmin=!!asAdmin;
    users[ph].category=asAdmin?'admin':'real';
    write('joker_users',users);
    var list=read('ls_admin_phones',[]);if(!Array.isArray(list))list=[];
    if(asAdmin){if(list.indexOf(ph)<0)list.push(ph)}else list=list.filter(function(x){return x!==ph});
    write('ls_admin_phones',list);
    document.getElementById('adminMarkMsg').textContent=asAdmin?(ph+' = Admin user'):(ph+' = Real user');
    renderAdminUsers();
    if(typeof renderUsers==='function')renderUsers();
    renderRiskPanel();
  };
  function renderAdminUsers(){
    var box=document.getElementById('adminUserList');if(!box)return;
    var users=read('joker_users',{});
    var html='';
    Object.keys(users).forEach(function(ph){
      if(users[ph].isAdmin||users[ph].category==='admin'){
        html+='<div class="row"><div class="meta"><span class="badge b-blue">ADMIN</span> '+(users[ph].name||'')+' · '+ph+' · chips '+(users[ph].chips||0)+'</div></div>';
      }
    });
    box.innerHTML=html||'<div class="empty">No admin-marked users</div>';
  }
  function enhanceMoneyScreenshots(){
    setInterval(function(){
      var depsEl=document.getElementById('deps');if(!depsEl)return;
      var a=read('joker_deposits',[]),b=read('ludosikka_deposits',[]);
      var map={},deps=[];
      [a,b].forEach(function(list){(Array.isArray(list)?list:[]).forEach(function(d){var k=d.id||(d.phone+'-'+d.amount+'-'+d.time);if(!map[k]){map[k]=1;deps.push(d)}})});
      depsEl.querySelectorAll('.row').forEach(function(row,i){
        if(row.querySelector('.shot-img'))return;
        var d=deps[i];if(!d||!d.shot)return;
        var img=document.createElement('img');
        img.className='shot-img';img.src=d.shot;
        img.style.cssText='max-width:100%;max-height:140px;border-radius:10px;margin-top:8px;display:block;background:#fff';
        var meta=row.querySelector('.meta');if(meta)meta.appendChild(img);
      });
    },1500);
  }
  window.saveLudoControl=function(){
    var f=document.getElementById('ludoForce').value;
    write('ls_ludo_control',{force:f,updatedAt:new Date().toISOString()});
    if(window.GameControl){
      var c=GameControl.load();
      if(!c.games.ludo)c.games.ludo=JSON.parse(JSON.stringify(GameControl.DEFAULT_GAMES.ludo));
      c.games.ludo.force=f==='bot_win'?'house_win':f;
      GameControl.save(c);
    }
    document.getElementById('ludoCtrlMsg').textContent='Saved: '+f;
  };
  window.saveSupportDetails=function(){
    var wa=(document.getElementById('supWa').value||'').replace(/\D/g,'');
    var msg=(document.getElementById('supWaMsg').value||'').trim();
    var email=(document.getElementById('supEmail').value||'').trim();
    var phone=(document.getElementById('supPhone').value||'').replace(/\D/g,'');
    var name=(document.getElementById('supName').value||'').trim()||'Ludo Sikka Support';
    write('ls_support',{wa:wa,msg:msg||'Hello'});
    var pay=read('ls_payment',{});pay.supportEmail=email;pay.supportPhone=phone||wa;pay.name=name||pay.name;write('ls_payment',pay);write('joker_pay',pay);
    document.getElementById('supMsg').textContent='Saved';
    if(window.LSCloud&&LSCloud.savePay)LSCloud.savePay(pay).catch(function(){});
  };
  var _activeTicket=null;
  window.renderTickets=function(){
    var list=read('joker_support_tickets',[]);if(!Array.isArray(list))list=[];
    var box=document.getElementById('ticketList');if(!box)return;
    if(!list.length){box.innerHTML='<div class="empty">No tickets</div>';return}
    box.innerHTML='';
    list.slice(0,50).forEach(function(t){
      var row=document.createElement('div');row.className='row';
      var st=t.status||'open';var badge=st==='replied'?'b-green':'b-blue';
      row.innerHTML='<div class="meta"><span class="badge '+badge+'">'+st+'</span> <b>'+(t.issue||'Support')+'</b><br><span class="muted">📱 '+(t.phone||'-')+'</span></div>';
      var btn=document.createElement('button');btn.className='ok';btn.textContent='Reply';
      btn.onclick=function(){_activeTicket=t;document.getElementById('ticketReplyBox').style.display='block';document.getElementById('ticketMeta').textContent=(t.name||'')+' · '+(t.phone||'');document.getElementById('ticketReply').value=t.reply||''};
      row.appendChild(btn);box.appendChild(row);
    });
  };
  window.sendTicketReply=function(){
    if(!_activeTicket)return;
    var txt=(document.getElementById('ticketReply').value||'').trim();
    if(!txt){document.getElementById('ticketMsg').textContent='Reply likho';return}
    var list=read('joker_support_tickets',[]);
    var item=list.find(function(x){return x.id===_activeTicket.id});
    if(item){item.reply=txt;item.status='replied';item.repliedAt=new Date().toISOString()}
    write('joker_support_tickets',list);
    document.getElementById('ticketMsg').textContent='Reply saved';
    renderTickets();
  };
  var _show=window.showTab;
  window.showTab=function(id){
    if(_show)_show(id);
    else{
      document.querySelectorAll('.panel').forEach(function(p){p.classList.remove('on')});
      document.querySelectorAll('.tab').forEach(function(t){t.classList.toggle('on',t.getAttribute('data-t')===id)});
      var el=document.getElementById('tab-'+id);if(el)el.classList.add('on');
    }
    if(id==='risk')renderRiskPanel();
    if(id==='chat')renderTickets();
    if(id==='control'||id==='support')loadQuick();
  };
  function loadQuick(){
    var c=read('ls_ludo_control',{});
    var sel=document.getElementById('ludoForce');if(sel)sel.value=c.force||'auto';
    var s=read('ls_support',{});var pay=read('ls_payment',{});
    var el=document.getElementById('supWa');if(el)el.value=s.wa||'';
    el=document.getElementById('supWaMsg');if(el)el.value=s.msg||'';
    el=document.getElementById('supEmail');if(el)el.value=pay.supportEmail||'';
    el=document.getElementById('supPhone');if(el)el.value=pay.supportPhone||'';
    el=document.getElementById('supName');if(el)el.value=pay.name||'';
  }
  var _ru=window.renderUsers;
  window.renderUsers=function(){
    if(_ru)_ru();
    var users=read('joker_users',{});
    document.querySelectorAll('#userList .row').forEach(function(row){
      var meta=row.querySelector('.meta');if(!meta)return;
      var txt=meta.textContent||'';
      Object.keys(users).forEach(function(ph){
        if((users[ph].isAdmin||users[ph].category==='admin')&&txt.indexOf(ph)>=0){
          if(meta.innerHTML.indexOf('ADMIN')<0)meta.innerHTML='<span class="badge b-blue">ADMIN</span> '+meta.innerHTML;
        }
      });
    });
  };
  function boot(){
    ensureTabs();ensurePanels();enhanceMoneyScreenshots();
    ensureScript('js/game-control.js?v=1',function(){loadQuick();if(sessionStorage.getItem('ls_admin_ok')==='1')renderRiskPanel()});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,200)});
  else setTimeout(boot,200);
})();
