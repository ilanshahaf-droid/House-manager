// Runs in <head> before the page is drawn (kept out of the HTML so the page can forbid inline scripts).
// 1) dark / light colour scheme from the saved choice, so there is no white flash
try{ var m=localStorage.getItem('theme_mode')||(localStorage.getItem('theme')==='dark'?'dark':'light'); if(m==='dark'||(m==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches)) document.querySelector('meta[name="color-scheme"]').content='dark'; }catch(e){}
// 2) the Google fonts load without holding up the first paint, then switch on
(function(){ var l = document.getElementById('fontsCss'); if(!l) return;
  function on(){ l.media = 'all'; }
  if(l.sheet) on(); else l.addEventListener('load', on); })();
