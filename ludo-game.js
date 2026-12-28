(function(){

  (function uiBoost(){
    var css=document.createElement('style');
    css.textContent=''
      +'#game{max-width:min(560px,100%) !important}'
      +'#game.board-lg{max-width:min(760px,100%) !important}'
      +'.tok{width:94% !important;height:94% !important;top:3% !important;left:3% !important}'
      +'.slot .tok{width:96% !important;height:96% !important;top:2% !important;left:2% !important}'
      +'.dice{width:108px !important;height:108px !important;border-radius:22px !important}'
      +'.dice .pip{width:20px !important;height:20px !important}'
      +'.dice.spin{animation:dspinSmooth .42s linear infinite !important}'
      +'@keyframes dspinSmooth{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'
      +'#sizeToggle{background:#1e2740;color:#fff;border:1px solid #475569;border-radius:10px;padding:7px 10px;font-weight:800;font-size:12px;cursor:pointer}';
    document.head.appendChild(css);
    setInterval(function(){
      var gi=document.querySelector('#game .gi');
      if(!gi||document.getElementById('sizeToggle')) return;
      var b=document.createElement('button');
      b.id='sizeToggle'; b.type='button';
      var g=document.getElementById('game');
      function paint(){ b.textContent=g.classList.contains('board-lg')?'Board: Bada':'Board: Normal'; }
      if(localStorage.getItem('ludo_board')==='lg') g.classList.add('board-lg');
      b.onclick=function(){ g.classList.toggle('board-lg'); localStorage.setItem('ludo_board', g.classList.contains('board-lg')?'lg':'sm'); paint(); };
      paint(); gi.appendChild(b);
    },400);
  })();

  var s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/gh/rchaurasiya1075/khelbro-ui@7c3de3de763a18068364dd178777ea99a76fb3d0/ludo-game.js';
  document.head.appendChild(s);
})();
