'use strict';
(function(root){
const api=typeof module==='object'&&module.exports?require('./cosmetics'):root.PAPBCosmetics;
const blob=typeof module==='object'&&module.exports?require('./blob-renderer'):root.PAPBBlob;
const legacy=['🦊','🐼','🦁','🐸','🐱','🐵','🐨','🐙','🐶','🐧','🦉','🐯','🐻','🐰','🦄','🐲','🐝','🐹','🦝','🦦','🦖','🐥','🐮','🐷'];
const colours=['ginger','white','yellow','green','pink','brown','grey','purple','orange','navy','teal','red','brown','peach','purple','lime','yellow','ginger','grey','teal','lime','yellow','white','pink'];
const palette=api.catalogue.filter(x=>x.slot==='colour').map(x=>x.id);
function colourId(key){return palette.includes(key)?key:'colour:'+(colours[legacy.indexOf(key)]||'purple');}
function allocate(requested,taken=[],strict=false){const id=colourId(requested);if(!taken.includes(id))return id;if(strict&&palette.includes(requested))return null;return palette.find(x=>!taken.includes(x))||null;}
function render(value,opts={}){const key=typeof value==='string'?value:value?.avatar;let profile=api.normalise(value?.cosmetics);if(!value?.cosmetics){profile=api.equip(profile,'colour',colourId(key));}return blob.render(profile,{size:64,reducedMotion:!value?.bloobie,...opts,bloobie:value?.bloobie||opts.bloobie}).replace('<svg ','<svg data-bloobie-colour="'+colourId(key)+'" ').replace('width="64" height="64"','width="1em" height="1em"');}
if(typeof module==='object'&&module.exports)module.exports={render,palette,colourId,allocate};else root.PAPBAvatar={render,palette,colourId,allocate};
})(typeof globalThis==='object'?globalThis:this);
