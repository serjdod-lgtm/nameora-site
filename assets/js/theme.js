/* Runs before paint to avoid a light/dark flash. No network requests. */
(function(){
  var theme='light';
  try { theme=localStorage.getItem('nameora.theme') || 'light'; } catch(e) {}
  if(theme!=='dark' && theme!=='light') theme='light';
  document.documentElement.dataset.theme=theme;
  document.documentElement.style.colorScheme=theme;
})();
