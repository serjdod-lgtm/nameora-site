/* Shared state, persistence and translation helpers. No external dependencies. */
import {TRADITIONS} from './catalogue-data.js';
export const $ = (selector, root=document) => root.querySelector(selector);
export const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
export const prefix = document.body?.dataset.prefix || '';
export const state = { lang:'en', theme:'light', translations:{}, english:{}, names:[], catalogues:{}, tradition:'english', gender:'girl', favorites:new Set(), excluded:new Set(), seasonal:true };
export const LANGUAGES = {en:'English',de:'Deutsch',es:'Español',fr:'Français',it:'Italiano',uk:'Українська'};
const memory = new Map();
let translationRequest=0;
let englishRequest=null;
function stringSet(value) { return new Set(Array.isArray(value)?value.filter(item=>typeof item==='string'):[]); }
function parseStringSet(value) {
  try { return stringSet(JSON.parse(value??'[]')); } catch { return new Set(); }
}
function validTranslations(value) {
  return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length>0&&Object.values(value).every(item=>typeof item==='string');
}
export function read(key, fallback=null) {
  try { const value=localStorage.getItem(key); return value===null ? (memory.has(key)?memory.get(key):fallback) : JSON.parse(value); }
  catch { return memory.has(key)?memory.get(key):fallback; }
}
export function write(key,value) {
  memory.set(key,value);
  try { localStorage.setItem(key,JSON.stringify(value)); } catch { /* In-memory fallback when storage is blocked. */ }
}
export function getText(key) {
  try { const value=localStorage.getItem(key); if(value!==null) return value; } catch {}
  return memory.has(key)?memory.get(key):null;
}
export function setText(key,value) {
  memory.set(key,value);
  try { localStorage.setItem(key,value); } catch {}
}
export function escapeHTML(value='') { return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
export function icon(name,cls='') { return `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`; }
export function t(key,vars={}) {
  let value=state.translations[key] ?? state.english[key] ?? key;
  for(const [k,v] of Object.entries(vars)) value=value.replaceAll(`{${k}}`,String(v));
  return value;
}
export function normalize(value='') { return String(value).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase().replace(/ß/g,'ss').replace(/ø/g,'o').replace(/ł/g,'l').replace(/đ/g,'d').replace(/æ/g,'ae').replace(/œ/g,'oe').trim(); }
export function localized(value,lang=state.lang) { if(typeof value==='string') return value; return value?.[lang] || value?.en || ''; }
export function originLabels(name) { return name.origin.map(code=>t(`origin.${code}`)).join(' · '); }
export function setTradition(value) {
  if(!TRADITIONS.includes(value)) throw new Error(`Invalid naming tradition: ${value}`);
  state.tradition=value; write('nameora.wheelTradition',value);
  if(state.catalogues[value]) state.names=state.catalogues[value];
  document.dispatchEvent(new CustomEvent('nameora:tradition',{detail:value}));
}
export function setGender(value) {
  if(!['girl','boy'].includes(value)) throw new Error(`Invalid gender: ${value}`);
  state.gender=value; write('nameora.gender',value);
  document.dispatchEvent(new CustomEvent('nameora:gender',{detail:value}));
}
export function nameURL(name) { return `${prefix}names/${name.tradition}--${name.id}.html`; }
export function absoluteURL(path) { return new URL(path,location.href).href; }
export function toast(message) {
  const el=$('#toast'); if(!el) return;
  el.textContent=message; el.classList.add('visible'); clearTimeout(toast.timer);
  toast.timer=setTimeout(()=>el.classList.remove('visible'),3200);
}
export function initState() {
  state.lang=getText('nameora.lang') || 'en'; if(!LANGUAGES[state.lang]) state.lang='en';
  state.theme=document.documentElement.dataset.theme || 'light';
  state.favorites=stringSet(read('nameora.favorites',[]));
  state.excluded=stringSet(read('nameora.excluded',[]));
  state.seasonal=read('nameora.seasonal',true)!==false;
  const tradition=read('nameora.wheelTradition','english'); state.tradition=TRADITIONS.includes(tradition)?tradition:'english';
  const gender=read('nameora.gender','girl'); state.gender=['girl','boy'].includes(gender)?gender:'girl';
}
export async function loadTranslations(lang) {
  if(!LANGUAGES[lang]) lang='en';
  const request=++translationRequest;
  if(!Object.keys(state.english).length) {
    if(!englishRequest) {
      englishRequest=(async()=>{
        const response=await fetch(`${prefix}data/translations/en.json?v=20261214-1`);
        if(!response.ok) throw new Error(`English translations unavailable: HTTP ${response.status}`);
        const translations=await response.json();
        if(!validTranslations(translations)) throw new Error('Invalid English translations');
        state.english=translations;
        return translations;
      })().finally(()=>{englishRequest=null;});
    }
    await englishRequest;
  }
  if(request!==translationRequest) return {status:'stale'};
  let activeLang=lang, translations=state.english, usedFallback=false;
  if(lang!=='en') {
    try {
      const response=await fetch(`${prefix}data/translations/${lang}.json?v=20261214-1`);
      if(!response.ok) throw new Error(`HTTP ${response.status}`);
      translations=await response.json();
      if(!validTranslations(translations)) throw new Error('Invalid translation data');
    } catch(error) {
      if(request!==translationRequest) return {status:'stale'};
      console.error(`Nameora ${lang} translations unavailable; using English.`,error);
      activeLang='en'; translations=state.english; usedFallback=true;
    }
  }
  if(request!==translationRequest) return {status:'stale'};
  state.translations=translations; state.lang=activeLang; document.documentElement.lang=activeLang; applyTranslations();
  const locale={en:'en_US',de:'de_DE',es:'es_ES',fr:'fr_FR',it:'it_IT',uk:'uk_UA'}[activeLang]; $('meta[property="og:locale"]')?.setAttribute('content',locale);
  setText('nameora.lang',activeLang);
  $('#language-code').textContent=activeLang.toUpperCase();
  $$('[data-language]').forEach(button=>button.setAttribute('aria-checked',String(button.dataset.language===activeLang)));
  document.dispatchEvent(new CustomEvent('nameora:language',{detail:activeLang}));
  return {status:'applied',lang:activeLang,fallback:usedFallback};
}
export function applyTranslations(root=document) {
  $$('[data-i18n]',root).forEach(el=>{
    let key=el.dataset.i18n; let value=t(key);
    if(key==='detail.story') value=t(key,{name:state.names.find(n=>n.id===$('main')?.dataset.nameId)?.name || ''});
    el.textContent=value;
  });
  $$('[data-i18n-html]',root).forEach(el=>el.innerHTML=t(el.dataset.i18nHtml));
  for(const attr of ['aria','title','placeholder']) {
    $$(`[data-i18n-${attr}]`,root).forEach(el=>el.setAttribute(attr==='aria'?'aria-label':attr,t(el.dataset[`i18n${attr[0].toUpperCase()+attr.slice(1)}`])));
  }
  const themeLabel=state.theme==='dark'?'theme.light':'theme.dark';
  if($('#theme-toggle')) { $('#theme-toggle').setAttribute('aria-label',t(themeLabel)); $('#theme-toggle').title=t(themeLabel); }
  updateMeta();
}
export function updateMeta() {
  const page=document.body.dataset.page; const id=$('main')?.dataset.nameId;
  if(id) {
    const name=state.names.find(n=>n.id===id&&n.gender===state.gender); if(!name) return;
    const values={name:name.name,tradition:t(`origin.${name.tradition}`)};
    document.title=t('meta.catalogueDetailTitle',values);
    $('meta[name="description"]')?.setAttribute('content',t('meta.catalogueDetailDescription',values));
  } else if(page==='home') {
    document.title=t('meta.homeTitle'); $('meta[name="description"]')?.setAttribute('content',t('meta.homeDescription'));
  } else if(state.translations[`page.${page}.title`]) {
    document.title=`${t(`page.${page}.title`)} | Nameora`; $('meta[name="description"]')?.setAttribute('content',t(`page.${page}.description`));
  }
  $('meta[property="og:title"]')?.setAttribute('content',document.title);
  $('meta[name="twitter:title"]')?.setAttribute('content',document.title);
  $('meta[property="og:url"]')?.setAttribute('content',location.origin+location.pathname);
  const image=new URL(`${prefix}assets/images/og-cover.png`,location.href).href; $('meta[property="og:image"]')?.setAttribute('content',image); $('meta[name="twitter:image"]')?.setAttribute('content',image);
  const description=$('meta[name="description"]')?.content;
  if(description) { $('meta[property="og:description"]')?.setAttribute('content',description); $('meta[name="twitter:description"]')?.setAttribute('content',description); }
}
export function setTheme(theme) {
  state.theme=theme; document.documentElement.dataset.theme=theme; document.documentElement.style.colorScheme=theme; setText('nameora.theme',theme); $('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#181e1b':'#285746');
  const label=t(theme==='dark'?'theme.light':'theme.dark');
  if($('#theme-toggle')) { $('#theme-toggle').setAttribute('aria-label',label); $('#theme-toggle').title=label; }
}
export function entryKey(name) { return `${name.tradition}--${name.id}`; }
export function migrateEntrySets() {
  for(const [key,property] of [['nameora.favorites','favorites'],['nameora.excluded','excluded']]) {
    let changed=false;
    for(const id of [...state[property]]) {
      if(id.includes('--')) continue;
      const owner=Object.values(state.catalogues).flat().find(name=>name.id===id&&name.legacyOwner);
      if(owner) { state[property].delete(id); state[property].add(entryKey(owner)); changed=true; }
    }
    if(changed) write(key,[...state[property]]);
  }
}
export function updateFavoriteUI() {
  $$('.favorite-count').forEach(el=>{el.textContent=state.favorites.size; el.hidden=state.favorites.size===0;});
  $$('[data-favorite]').forEach(button=>{
    const entry=state.names.find(n=>n.id===button.dataset.favorite);
    const saved=Boolean(entry&&state.favorites.has(entryKey(entry))); button.classList.toggle('saved',saved); button.setAttribute('aria-pressed',String(saved));
    const name=entry?.name || button.dataset.favorite;
    const label=t(saved?'favorites.remove':'favorites.add');
    button.setAttribute('aria-label',`${label}: ${name}`); button.title=label;
    const text=$('[data-favorite-label]',button); if(text) text.textContent=label;
    if(button.classList.contains('button')) { const span=$('span',button); if(span) span.textContent=label; }
  });
}
export function toggleFavorite(id) {
  const entry=state.names.find(n=>n.id===id); if(!entry) return;
  const key=entryKey(entry), saved=state.favorites.has(key); if(saved) state.favorites.delete(key); else state.favorites.add(key);
  write('nameora.favorites',[...state.favorites]); updateFavoriteUI();
  const name=entry.name; toast(t(saved?'favorites.removed':'favorites.added',{name}));
  document.dispatchEvent(new CustomEvent('nameora:favorites',{detail:id}));
}
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const input=document.createElement('textarea'); input.value=text; input.style.position='fixed'; input.style.opacity='0'; document.body.append(input); input.select();
    let success=false; try { success=document.execCommand('copy'); } catch {} input.remove(); return success;
  }
}
export async function shareName(name) {
  const url=absoluteURL(nameURL(name)); const meaning=localized(name.meaning); const text=`${name.name}${meaning?` — ${meaning}`:''} | Nameora`;
  if(navigator.share) { try { await navigator.share({title:`${name.name} | Nameora`,text,url}); return; } catch(e) { if(e.name==='AbortError') return; } }
  if(await copyText(url)) toast(t('share.success')); else window.prompt(t('share.copyFallback'),url);
}
export function pinName(name) {
  const url=new URL('https://www.pinterest.com/pin/create/button/'); const meaning=localized(name.meaning); url.searchParams.set('url',absoluteURL(nameURL(name))); url.searchParams.set('media',absoluteURL(`${prefix}assets/images/pinterest-cover.png`)); url.searchParams.set('description',`${name.name}${meaning?` — ${meaning}`:''} | Nameora`); window.open(url.href,'_blank','noopener,noreferrer');
}
export function card(name,preferredOrigin='') {
  const saved=state.favorites.has(entryKey(name)); const gender=t(`gender.${name.gender}`); const origin=t(`origin.${name.tradition}`);
  const meaning=localized(name.meaning);
  return `<article class="name-card"><div class="name-card-top"><span class="origin-label"><span class="origin-dot ${name.gender}"></span>${escapeHTML(origin)}</span><button type="button" class="favorite-button ${saved?'saved':''}" data-favorite="${name.id}" aria-pressed="${saved}" aria-label="${escapeHTML(t(saved?'favorites.remove':'favorites.add'))}: ${escapeHTML(name.name)}" title="${escapeHTML(t(saved?'favorites.remove':'favorites.add'))}">${icon('heart')}</button></div><h3><a href="${nameURL(name)}">${escapeHTML(name.name)}</a></h3>${meaning?`<p class="meaning">${escapeHTML(meaning)}</p>`:''}<div class="name-card-bottom"><span class="gender-pill">${gender}</span><a class="text-link" href="${nameURL(name)}">${t('detail.view')}${icon('arrow-right')}</a></div></article>`;
}
export function randomInt(max) {
  if(max<=1) return 0;
  if(globalThis.crypto?.getRandomValues) { const array=new Uint32Array(1); const limit=Math.floor(4294967296/max)*max; do { crypto.getRandomValues(array); } while(array[0]>=limit); return array[0]%max; }
  return Math.floor(Math.random()*max);
}
export function shuffle(items) { const result=[...items]; for(let i=result.length-1;i>0;i--) { const j=randomInt(i+1); [result[i],result[j]]=[result[j],result[i]]; } return result; }
export function initializeHeader() {
  function toggle(button,panel) { button?.addEventListener('click',()=>{ const open=button.getAttribute('aria-expanded')==='true'; button.setAttribute('aria-expanded',String(!open)); panel.hidden=open; }); }
  function setMobileMenu(open) {
    const button=$('#mobile-toggle');
    $('#primary-nav').classList.toggle('open',open);
    $('.site-header').classList.toggle('mobile-menu-open',open);
    button.setAttribute('aria-expanded',String(open));
    button.dataset.i18nAria=open?'nav.close':'nav.open';
    button.setAttribute('aria-label',t(button.dataset.i18nAria));
    $('use',button).setAttribute('href',open?'#i-x':'#i-menu');
  }
  toggle($('#explore-toggle'),$('#explore-menu')); toggle($('#language-button'),$('#language-menu'));
  $('#mobile-toggle')?.addEventListener('click',()=>setMobileMenu($('#mobile-toggle').getAttribute('aria-expanded')!=='true'));
  document.addEventListener('click',e=>{
    if(!e.target.closest('.language-control')) { $('#language-menu').hidden=true; $('#language-button').setAttribute('aria-expanded','false'); }
    if(!e.target.closest('.nav-dropdown')) { $('#explore-menu').hidden=true; $('#explore-toggle').setAttribute('aria-expanded','false'); }
    if(e.target.closest('.primary-nav a') || ($('#primary-nav').classList.contains('open')&&!e.target.closest('#primary-nav, .header-actions'))) setMobileMenu(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape') { const languageOpen=!$('#language-menu').hidden, exploreOpen=!$('#explore-menu').hidden, mobileOpen=$('#primary-nav').classList.contains('open'); $('#language-menu').hidden=true; $('#language-button').setAttribute('aria-expanded','false'); $('#explore-menu').hidden=true; $('#explore-toggle').setAttribute('aria-expanded','false'); setMobileMenu(false); if(languageOpen) $('#language-button').focus(); else if(exploreOpen) $('#explore-toggle').focus(); else if(mobileOpen) $('#mobile-toggle').focus(); }
    if((e.key==='ArrowDown'||e.key==='ArrowUp') && e.target.closest('.language-control')) { e.preventDefault(); $('#language-menu').hidden=false; $('#language-button').setAttribute('aria-expanded','true'); const buttons=$$('[data-language]'); const index=buttons.indexOf(document.activeElement); const next=index<0?(e.key==='ArrowDown'?0:buttons.length-1):(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length; buttons[next].focus(); }
  });
  $$('[data-language]').forEach(button=>button.addEventListener('click',async()=>{
    try {
      const result=await loadTranslations(button.dataset.language);
      if(result.status==='stale') return;
      $('#language-menu').hidden=true; $('#language-button').setAttribute('aria-expanded','false');
      toast(t(result.fallback?'language.fallback':'language.changed',result.fallback?{}:{language:LANGUAGES[state.lang]}));
    } catch(error) {
      console.error('Nameora translation error:',error);
      document.dispatchEvent(new CustomEvent('nameora:language-error',{detail:error}));
      toast('Language files could not be loaded. Your current language was kept.');
    }
  }));
  $('#theme-toggle')?.addEventListener('click',()=>setTheme(state.theme==='light'?'dark':'light'));
  document.addEventListener('click',e=>{
    const favorite=e.target.closest('[data-favorite]'); if(favorite) toggleFavorite(favorite.dataset.favorite);
    const share=e.target.closest('[data-share]'); if(share) { const name=state.names.find(n=>n.id===share.dataset.share); if(name) shareName(name); }
    const pin=e.target.closest('[data-pin]'); if(pin) { const name=state.names.find(n=>n.id===pin.dataset.pin); if(name) pinName(name); }
  });
  window.addEventListener('storage',e=>{
    if(e.key==='nameora.favorites'||e.key===null) { state.favorites=e.key===null?new Set():parseStringSet(e.newValue); updateFavoriteUI(); document.dispatchEvent(new CustomEvent('nameora:favorites')); }
    if(e.key==='nameora.excluded'||e.key===null) { state.excluded=e.key===null?new Set():parseStringSet(e.newValue); document.dispatchEvent(new CustomEvent('nameora:exclusions')); }
    if(e.key==='nameora.theme'||e.key===null) setTheme(['light','dark'].includes(e.newValue)?e.newValue:'light');
    if(e.key==='nameora.lang'||e.key===null) {
      const lang=e.key===null?'en':(LANGUAGES[e.newValue]?e.newValue:'en');
      loadTranslations(lang).catch(error=>{
        console.error('Nameora translation error:',error);
        document.dispatchEvent(new CustomEvent('nameora:language-error',{detail:error}));
        toast('Language files could not be loaded. Your current language was kept.');
      });
    }
  });
}
