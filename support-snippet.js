/* Include from dashboard if needed */
function lsGetSettings(){try{return JSON.parse(localStorage.getItem('ls_settings')||'{}')}catch(e){return{}}}
function lsGetSupport(){try{return JSON.parse(localStorage.getItem('ls_support')||'{}')}catch(e){return{}}}
function lsCheckMaintenance(){var s=lsGetSettings();if(s.maint==='on'){alert(s.maintMsg||'Site maintenance me hai');return true}return false}
function lsOpenSupport(){var s=lsGetSupport();if(!s.wa){alert('Support number abhi set nahi hai');return}var msg=encodeURIComponent(s.msg||'Hello');window.open('https://wa.me/'+s.wa+'?text='+msg,'_blank')}
