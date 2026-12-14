/* Nameora application entry point. */
import {initState,initializeHeader,loadTranslations,state,$,toast,t,write,prefix,updateFavoriteUI,applyTranslations,setTradition,setGender,migrateEntrySets} from './core.js?v=20261214-1';
import {initWheel} from './wheel.js?v=20261214-1';
import {initCatalogue} from './catalogue.js?v=20261214-1';
import {initDetail} from './detail.js?v=20261214-1';
import {initSeasonal} from './seasonal.js?v=20261214-1';
import {prepareCatalogues,TRADITIONS} from './catalogue-data.js';
initState(); initializeHeader(); initSeasonal();
const scopedDetail=document.body.dataset.page==='detail'?
  location.pathname.match(/\/names\/(french|english|german|italian|spanish|ukrainian)--([a-z0-9-]+)\.html$/):null;
if(scopedDetail) setTradition(scopedDetail[1]);
if(TRADITIONS.includes(document.body.dataset.page)) setTradition(document.body.dataset.page);
if(['girl','boy'].includes(document.body.dataset.page)) setGender(document.body.dataset.page);
if($('#spin-wheel')) {
  $('#spin-wheel').disabled=true;
  document.querySelectorAll('#name-wheel text').forEach(label=>label.remove());
}
const namePage=!['about','privacy'].includes(document.body.dataset.page);
let translationsLoaded=false, initializationFinished=false, namesLoaded=false, namesLoading=false;
function showTranslationError(error) {
  console.error('Nameora translation error:',error);
  if($('#translation-load-error')) return;
  const panel=document.createElement('section'); panel.id='translation-load-error'; panel.className='empty-state'; panel.setAttribute('role','alert');
  const heading=document.createElement('h2'); heading.textContent='Language files could not be loaded.';
  const message=document.createElement('p'); message.textContent='The page is still available in its original language. Please try again.';
  const retry=document.createElement('button'); retry.type='button'; retry.className='button button-secondary'; retry.textContent='Try again';
  panel.append(heading,message,retry); $('#main')?.prepend(panel);
  retry.addEventListener('click',async()=>{
    retry.disabled=true;
    try {
      const result=await loadTranslations(state.lang);
      if(result.status==='stale') { retry.disabled=false; return; }
      panel.remove();
      if(result.fallback) toast(t('language.fallback'));
      if(namePage) await loadNames();
      else { updateFavoriteUI(); document.documentElement.dataset.ready='true'; }
    } catch(retryError) {
      console.error('Nameora translation retry failed:',retryError);
      retry.disabled=false;
    }
  });
}
function updateNameCounts() {
  const countElements=document.querySelectorAll('[data-name-count]');
  const total=document.querySelector('.trust-item strong');
  const trustItem=total?.closest('.trust-item');
  const available=Array.isArray(state.catalogues[state.tradition]);
  countElements.forEach(el=>{el.hidden=!available;});
  if(trustItem) trustItem.hidden=!available;
  if(!available) return;
  const counts=state.names.reduce((result,name)=>{result[name.gender]=(result[name.gender]||0)+1;return result;},{});
  countElements.forEach(el=>{el.textContent=t('search.results',{count:counts[el.dataset.nameCount]||0});});
  if(total) total.textContent=counts[state.gender]||0;
}
document.addEventListener('nameora:language',()=>{
  translationsLoaded=true;
  updateNameCounts();
  $('#translation-load-error')?.remove();
  const dataError=$('#data-load-error');
  if(dataError) { dataError.querySelector('h2').textContent=t('error'); dataError.querySelector('button').textContent=t('retry'); }
  if(initializationFinished&&namePage&&!namesLoaded) loadNames();
});
document.addEventListener('nameora:language-error',event=>{
  if(!translationsLoaded) showTranslationError(event.detail);
});
try {
  const result=await loadTranslations(state.lang); translationsLoaded=result.status!=='stale';
  if(result.fallback) toast(t('language.fallback'));
} catch(e) { showTranslationError(e); }
initializationFinished=true;
$('#seasonal-toggle')?.setAttribute('aria-checked',String(state.seasonal));
$('#seasonal-toggle')?.addEventListener('click',()=>{
  state.seasonal=!state.seasonal; write('nameora.seasonal',state.seasonal);
  $('#seasonal-toggle').setAttribute('aria-checked',String(state.seasonal));
  toast(t(state.seasonal?'seasonal.on':'seasonal.off'));
  document.dispatchEvent(new CustomEvent('nameora:seasonal'));
});
async function loadNames() {
  if(namesLoading||namesLoaded) return;
  namesLoading=true;
  try {
    const catalogueResponse=await fetch(`${prefix}data/names/catalogues.json`);
    if(!catalogueResponse.ok) throw new Error(`Catalogue data unavailable: HTTP ${catalogueResponse.status}`);
    state.catalogues=prepareCatalogues(await catalogueResponse.json());
    migrateEntrySets();
    if(scopedDetail) {
      const membership=state.catalogues[state.tradition].find(name=>name.id===scopedDetail[2]);
      if(membership) setGender(membership.gender);
    }
    state.names=state.catalogues[state.tradition]; updateNameCounts(); applyTranslations(); updateFavoriteUI();
    if(document.body.dataset.page!=='home') initTraditionControl();
    document.dispatchEvent(new CustomEvent('nameora:data'));
    initCatalogue();
    initDetail();
    if(document.body.dataset.page==='home') initWheel();
    $('#data-load-error')?.remove();
    namesLoaded=true;
    document.documentElement.dataset.ready='true';
  } catch(e) {
    console.error('Nameora data error:',e);
    $('#data-load-error')?.remove();
    const panel=document.createElement('section'); panel.id='data-load-error'; panel.className='empty-state'; panel.setAttribute('role','alert');
    const heading=document.createElement('h2'); heading.textContent=t('error');
    const retry=document.createElement('button'); retry.type='button'; retry.className='button button-secondary'; retry.textContent=t('retry');
    panel.append(heading,retry);
    const target=$('#home-names')||$('#catalogue-names');
    if(target) target.replaceChildren(panel); else $('#main')?.prepend(panel);
    retry.addEventListener('click',loadNames);
    $('#wheel-status') && ($('#wheel-status').textContent=t('error')); $('#spin-wheel') && ($('#spin-wheel').disabled=true);
    document.documentElement.dataset.ready='true';
  } finally { namesLoading=false; }
}
function initTraditionControl() {
  const control=document.createElement('div'); control.className='wheel-tradition container';
  control.innerHTML=`<label for="wheel-tradition"></label><select id="wheel-tradition">${TRADITIONS.map(code=>`<option value="${code}"></option>`).join('')}</select><p></p>`;
  $('#main').prepend(control);
  const select=$('#wheel-tradition');
  function render() { control.querySelector('label').textContent=t('wheel.tradition'); control.querySelector('p').textContent=t('wheel.provisional'); [...select.options].forEach(option=>option.textContent=t(`origin.${option.value}`)); select.value=state.tradition; }
  select.addEventListener('change',()=>{
    setTradition(select.value);
    if(scopedDetail) {
      const name=state.names.find(item=>item.id===scopedDetail[2]&&item.gender===state.gender);
      location.href=name?`${prefix}names/${name.tradition}--${name.id}.html`:`${prefix}name-meanings.html`;
    } else if(TRADITIONS.includes(document.body.dataset.page)) location.href=`${prefix}name-meanings.html`;
  });
  document.addEventListener('nameora:language',render);
  document.addEventListener('nameora:tradition',render);
  render();
}
document.addEventListener('nameora:tradition',()=>{updateNameCounts();updateFavoriteUI();});
document.addEventListener('nameora:gender',updateNameCounts);
if(namePage&&translationsLoaded) await loadNames();
else if(!namePage&&translationsLoaded) { updateFavoriteUI(); document.documentElement.dataset.ready='true'; }
else document.documentElement.dataset.ready='true';
