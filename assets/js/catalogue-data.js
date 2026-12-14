export const TRADITIONS=['french','english','german','italian','spanish','ukrainian'];
const LANGUAGES=['en','de','es','fr','it','uk'];

function validSource(value) {
  if(typeof value!=='string') return false;
  try { const url=new URL(value); return url.protocol==='https:'&&Boolean(url.hostname); }
  catch(error) { if(error instanceof TypeError) return false; throw error; }
}

function validLocalized(value) {
  return value&&typeof value==='object'&&!Array.isArray(value)&&
    Object.keys(value).length===LANGUAGES.length&&
    LANGUAGES.every(lang=>typeof value[lang]==='string'&&value[lang].trim());
}

export function prepareCatalogues(data) {
  if(data?.version!==1||!data.catalogues||Array.isArray(data.catalogues)||
     Object.keys(data.catalogues).length!==TRADITIONS.length||
     !TRADITIONS.every(code=>Array.isArray(data.catalogues[code]))) {
    throw new Error('Invalid catalogue data');
  }
  const legacyOwners=new Set();
  return Object.fromEntries(TRADITIONS.map(code=>{
    const seen=new Set();
    const entries=data.catalogues[code].map(entry=>{
      if(!entry||typeof entry.id!=='string'||!/^[a-z0-9-]+$/.test(entry.id)||seen.has(entry.id)||
         typeof entry.name!=='string'||!entry.name.trim()||!['girl','boy'].includes(entry.gender)||
         !['meaning','etymology','description'].every(field=>validLocalized(entry[field]))||
         (entry.legacyOwner!==undefined&&entry.legacyOwner!==true)||
         (entry.legacyOwner&&legacyOwners.has(entry.id))||
         !Array.isArray(entry.sources)||!entry.sources.length||!entry.sources.every(validSource)||
         !Array.isArray(entry.categories)||!entry.categories.every(category=>['popular','rare','classic'].includes(category))) {
        throw new Error(`Invalid catalogue entry: ${code}/${entry?.id}`);
      }
      seen.add(entry.id);
      if(entry.legacyOwner) legacyOwners.add(entry.id);
      return {...entry,tradition:code,usageSources:entry.sources,origin:[],popularity:[]};
    });
    return [code,entries];
  }));
}
