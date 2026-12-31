/* theme toggle + copy buttons, shared by the hack pages */
(function(){
  var root=document.documentElement, btn=document.getElementById("themeToggle");
  var SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
  var MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
  function cur(){ return root.getAttribute("data-theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"); }
  function paint(){ btn.innerHTML=cur()==="dark"?SUN:MOON; }
  btn.addEventListener("click",function(){ var n=cur()==="dark"?"light":"dark"; root.setAttribute("data-theme",n); try{ localStorage.setItem("joc-theme",n); }catch(e){} paint(); });
  paint();
  document.addEventListener("click",function(e){
    var b=e.target.closest("[data-copy]"); if(!b) return;
    var v=b.getAttribute("data-copy");
    function ok(){ b.textContent="Copied"; setTimeout(function(){ b.textContent="Copy"; },1400); }
    function old(){ var t=document.createElement("textarea"); t.value=v; document.body.appendChild(t); t.select(); try{ if(document.execCommand("copy")) ok(); }catch(x){} t.remove(); }
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(ok,old); else old();
  });
})();
