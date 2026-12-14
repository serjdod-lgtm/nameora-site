/* Individual details are limited to the currently selected catalogue. */
import {state,$,t,icon,escapeHTML,localized,card,updateFavoriteUI} from './core.js?v=20261214-1';
let initialized=false;

function render() {
  const id=$('main')?.dataset.nameId;
  const name=state.names.find(item=>item.id===id&&item.gender===state.gender);
  const main=$('main');
  $('#detail-unavailable').hidden=Boolean(name);
  $('#detail-available').hidden=!name;
  $('#detail-related-section').hidden=!name;
  if(!name) {
    main.querySelector('h1').textContent=main.dataset.originalName;
    return;
  }
  main.querySelector('h1').textContent=name.name;
  const meaning=localized(name.meaning), etymology=localized(name.etymology);
  $('#detail-meaning').textContent=meaning?`“${meaning}”`:''; $('#detail-meaning').hidden=!meaning;
  const description=localized(name.description);
  $('#detail-description').textContent=description; $('#detail-description-section').hidden=!description;
  $('#detail-etymology').textContent=etymology; $('#detail-etymology-section').hidden=!etymology;
  $('#detail-gender').textContent=t(`gender.${name.gender}`);
  $('#detail-origin').textContent=t(`origin.${state.tradition}`);
  $('#detail-english-facts').hidden=true;
  $('#detail-sources').innerHTML=name.usageSources.map((url,index)=>`<li><a class="text-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(new URL(url).hostname)} ${index+1} ${icon('arrow-up-right')}</a></li>`).join('');
  const related=state.names.filter(item=>item.id!==id&&item.gender===state.gender).slice(0,4);
  $('#related-names').innerHTML=related.map(item=>card(item)).join('');
  $('#detail-related-section').hidden=!related.length;
  updateFavoriteUI();
}

export function initDetail() {
  if(initialized||document.body.dataset.page!=='detail') return;
  initialized=true;
  render();
  for(const event of ['nameora:language','nameora:tradition','nameora:gender']) document.addEventListener(event,render);
}
