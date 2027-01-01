/* Room list helper — works with ludo.html sRooms */
(function(){
  function boot(){
    if(typeof window.renderRooms==='function') return; // main script already has it
    if(!document.getElementById('roomList')) return;
    // If main didn't inject, minimal list only for display; join needs main
    if(typeof window.showRooms!=='function'){
      window.showRooms=function(){
        var s2=document.getElementById('s2'),s3=document.getElementById('s3'),sr=document.getElementById('sRooms');
        if(s2)s2.classList.remove('on');if(s3)s3.classList.remove('on');if(sr)sr.classList.add('on');
      };
    }
    if(typeof window.showCreate!=='function'){
      window.showCreate=function(){
        var sr=document.getElementById('sRooms'),s2=document.getElementById('s2');
        if(sr)sr.classList.remove('on');if(s2)s2.classList.add('on');
      };
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot);
  else setTimeout(boot,100);
})();
