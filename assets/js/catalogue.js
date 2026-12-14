/* Catalogue search, filters, sorting, pagination and favorites. */
import {state,$,$$,t,icon,escapeHTML,localized,nameURL,normalize,card,copyText,toast,updateFavoriteUI,setGender,entryKey} from './core.js?v=20261214-1';
const PAGE_SIZE=12;
const COUNTRIES=['german','french','spanish','italian'];
const MEANINGS=['nature','light','strength','virtue','love','joy','faith','royalty','wisdom','beauty','peace','other'];
let kind='',page=1,initialized=false;
function baseNames() {
  let names=state.names.filter(n=>n.gender===state.gender);
  if(kind==='girl'||kind==='boy'||kind==='unisex') names=names.filter(n=>n.gender===kind);
  if(kind==='unique'||kind==='popular') return [];
  if(kind==='favorites') names=names.filter(n=>state.favorites.has(entryKey(n)));
  return names;
}
function values() { return {q:$('#name-search')?.value.trim()||'',gender:$('#gender-filter')?.value||'all',origin:$('#origin-filter')?.value||'all',meaning:$('#meaning-filter')?.value||'all',sort:$('#sort-filter')?.value||'az'}; }
function filtered() {
  const v=values(); const query=normalize(v.q);
  let names=baseNames().filter(n=>{
    if(v.gender!=='all'&&n.gender!==v.gender) return false;
    if(query) { const haystack=normalize([n.name,n.id,localized(n.meaning)].join(' ')); if(!haystack.includes(query)) return false; }
    return true;
  });
  const collator=new Intl.Collator(state.lang,{sensitivity:'base',numeric:true});
  names.sort((a,b)=>collator.compare(a.name,b.name)*(v.sort==='za'?-1:1));
  return names;
}
function updateURL() {
  const url=new URL(location.href), v=values();
  for(const key of ['q','gender','origin','meaning','sort','page']) url.searchParams.delete(key);
  if(v.q) url.searchParams.set('q',v.q); if(v.gender!=='all'&&kind!=='girl'&&kind!=='boy'&&kind!=='unisex') url.searchParams.set('gender',v.gender); if(v.origin!=='all') url.searchParams.set('origin',v.origin); if(v.meaning!=='all') url.searchParams.set('meaning',v.meaning); if(v.sort!=='az') url.searchParams.set('sort',v.sort); if(page>1) url.searchParams.set('page',String(page));
  history.replaceState(null,'',url.pathname+url.search+url.hash);
}
function renderPagination(total) {
  const nav=$('#pagination'); if(!nav) return; const pages=Math.ceil(total/PAGE_SIZE); nav.hidden=pages<=1; if(pages<=1) return;
  const numbers=new Set([1,pages,page-1,page,page+1]); if(page<3) {numbers.add(2);numbers.add(3);} if(page>pages-2) {numbers.add(pages-1);numbers.add(pages-2);}
  const sorted=[...numbers].filter(n=>n>=1&&n<=pages).sort((a,b)=>a-b); let last=0; let html=`<button type="button" data-page-number="${page-1}" ${page===1?'disabled':''} aria-label="${t('search.previous')}">${icon('chevron-right','icon-sm')}<span class="sr-only">${t('search.previous')}</span></button>`;
  html=html.replace('class="icon icon-sm"','class="icon icon-sm previous-icon"');
  for(const n of sorted) { if(last&&n-last>1) html+='<span aria-hidden="true">…</span>'; html+=`<button type="button" data-page-number="${n}" class="${n===page?'active':''}" ${n===page?'aria-current="page"':''} aria-label="${t('search.page',{page:n,total:pages})}">${n}</button>`; last=n; }
  html+=`<button type="button" data-page-number="${page+1}" ${page===pages?'disabled':''} aria-label="${t('search.next')}">${icon('chevron-right','icon-sm')}<span class="sr-only">${t('search.next')}</span></button>`; nav.innerHTML=html;
  $$('[data-page-number]',nav).forEach(button=>button.addEventListener('click',()=>{if(button.disabled)return; page=Number(button.dataset.pageNumber); render(); $('#catalogue-names').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}));
}
function emptyState() {
  if(kind==='unique'||kind==='popular') {
    return `<div class="empty-state"><p>${t('popularity.unavailable')}</p><a class="button button-primary" href="${document.body.dataset.prefix||''}name-meanings.html">${t('browse.all')}${icon('arrow-right')}</a></div>`;
  }
  const isFavorites=kind==='favorites'&&state.favorites.size===0;
  return `<div class="empty-state">${icon(isFavorites?'heart':'search')}<h2>${t(isFavorites?'favorites.emptyTitle':'search.emptyTitle')}</h2><p>${t(isFavorites?'favorites.empty':'search.empty')}</p><a class="button button-primary" href="${document.body.dataset.prefix||''}name-meanings.html">${t('browse.all')}${icon('arrow-right')}</a></div>`;
}
function catalogueCard(name) {
  return card(name,COUNTRIES.includes(kind)?kind:'');
}
function render() {
  const names=filtered(); const total=names.length; const pages=Math.max(1,Math.ceil(total/PAGE_SIZE)); page=Math.min(page,pages);
  $('#result-count').textContent=t('search.results',{count:total});
  $('#catalogue-names').innerHTML=total?names.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE).map(catalogueCard).join(''):emptyState();
  renderPagination(total); updateFavoriteUI(); updateURL();
}
function populateOptions() {
  const origin=$('#origin-filter'), meaning=$('#meaning-filter'); const originValue=origin.value||'all', meaningValue=meaning.value||'all';
  const codes=[];
  origin.innerHTML=`<option value="all">${t('search.allOrigins')}</option>`+codes.map(code=>`<option value="${code}">${t(`origin.${code}`)}</option>`).join(''); origin.value=codes.includes(originValue)?originValue:'all';
  meaning.innerHTML=`<option value="all">${t('search.allMeanings')}</option>`+MEANINGS.map(code=>`<option value="${code}">${t(`meaningCategory.${code}`)}</option>`).join(''); meaning.value=MEANINGS.includes(meaningValue)?meaningValue:'all';
}
function parseURL() {
  const params=new URLSearchParams(location.search); $('#name-search').value=params.get('q')||''; const sort=params.get('sort'); if(['az','za'].includes(sort)) $('#sort-filter').value=sort; page=Math.max(1,Number(params.get('page'))||1);
  const gender=params.get('gender'); if(!['girl','boy','unisex'].includes(kind)&&['girl','boy'].includes(gender)) setGender(gender);
  $('#gender-filter').value=state.gender;
  if(['girl','boy','unisex'].includes(kind)) $('#gender-filter').disabled=true;
}
function favoriteList() { return state.names.filter(n=>n.gender===state.gender&&state.favorites.has(entryKey(n))).map(n=>`${n.name} — ${localized(n.meaning)}\n${new URL(nameURL(n),location.href).href}`).join('\n\n'); }
async function copyFavorites() {
  const list=favoriteList(); if(!list) {toast(t('favorites.emptyList'));return;}
  const text=`Nameora — ${t('page.favorites.title')}\n\n${list}`; if(await copyText(text)) toast(t('favorites.copySuccess')); else window.prompt(t('share.copyFallback'),text);
}
async function shareFavorites() {
  const list=favoriteList(); if(!list) {toast(t('favorites.emptyList'));return;}
  const text=`Nameora — ${t('page.favorites.title')}\n\n${list}`;
  if(navigator.share) { try { await navigator.share({title:`Nameora — ${t('page.favorites.title')}`,text}); toast(t('favorites.shareSuccess')); return; } catch(e) { if(e.name==='AbortError')return; } }
  if(await copyText(text)) toast(t('favorites.copySuccess')); else toast(t('favorites.shareFail'));
}
export function renderHomeCards() {
  const target=$('#home-names'); if(!target) return;
  const names=state.names.filter(n=>n.gender===state.gender).slice(0,4);
  target.innerHTML=names.length?names.map(n=>card(n)).join(''):emptyState(); updateFavoriteUI();
  $$('[data-count]').forEach(el=>{const n=Number(el.dataset.count); const count=n===1?state.names.filter(x=>x.gender==='girl').length:n===2?state.names.filter(x=>x.gender==='boy').length:n===3?state.names.filter(x=>x.gender==='unisex').length:state.names.filter(x=>x.categories.includes('rare')).length; el.textContent=n===4?t('count.rare'):t('count.names',{count});});
}
export function initCatalogue() {
  if(initialized) return; initialized=true; kind=document.body.dataset.page;
  if(kind==='home') {
    renderHomeCards();
    for(const event of ['nameora:language','nameora:tradition','nameora:gender']) document.addEventListener(event,renderHomeCards); return;
  }
  if(!$('#catalogue-names')) return;
  $('#origin-filter').closest('.field').hidden=true;
  $('#meaning-filter').closest('.field').hidden=true;
  $('#gender-filter option[value="all"]').hidden=true;
  $('#gender-filter option[value="unisex"]').hidden=true;
  $('#sort-filter option[value="origin"]').hidden=true;
  populateOptions(); parseURL(); render();
  $('#search-form').addEventListener('submit',e=>e.preventDefault());
  $('#name-search').addEventListener('input',()=>{page=1;render();});
  $('#gender-filter').addEventListener('change',()=>setGender($('#gender-filter').value));
  ['origin-filter','meaning-filter','sort-filter'].forEach(id=>$('#'+id).addEventListener('change',()=>{page=1;render();}));
  $('#clear-filters').addEventListener('click',()=>{$('#name-search').value='';$('#origin-filter').value='all';$('#meaning-filter').value='all';$('#sort-filter').value='az';$('#gender-filter').value=state.gender;page=1;render();});
  $('#copy-favorites')?.addEventListener('click',copyFavorites); $('#share-favorites')?.addEventListener('click',shareFavorites);
  document.addEventListener('nameora:language',()=>{populateOptions();render();});
  document.addEventListener('nameora:favorites',()=>{if(kind==='favorites')render();});
  for(const event of ['nameora:tradition','nameora:gender']) document.addEventListener(event,()=>{$('#gender-filter').value=state.gender;page=1;render();});
}
