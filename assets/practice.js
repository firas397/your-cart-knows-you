(function(){
  var taps=[].slice.call(document.querySelectorAll('.tap')),box=document.getElementById('pc'),res=document.getElementById('res');
  taps.forEach(function(t){t.addEventListener('click',function(){if(!box.classList.contains('show'))t.classList.toggle('flag');});});
  document.getElementById('reveal').addEventListener('click',function(){
    box.classList.add('show');var ok=0;
    taps.forEach(function(t){var trap=!!t.dataset.trap,f=t.classList.contains('flag');t.classList.remove('flag');
      if(trap){t.classList.add('hit');if(f)ok++;}else if(f)t.classList.add('miss');});
    res.textContent='You flagged '+ok+' of 3 traps. Green marks the three traps; red marks anything you flagged that was fine.';
    this.disabled=true;});
  document.getElementById('again').addEventListener('click',function(){location.reload();});
  if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(function(){});
})();
