'use strict';
(function(root){
const api=typeof module==='object'&&module.exports?require('./cosmetics'):root.PAPBCosmetics;
const blob=typeof module==='object'&&module.exports?require('./blob-renderer'):root.PAPBBlob;
const legacy=['🦊','🐼','🦁','🐸','🐱','🐵','🐨','🐙','🐶','🐧','🦉','🐯','🐻','🐰','🦄','🐲','🐝','🐹','🦝','🦦','🦖','🐥','🐮','🐷'];
const colours=['ginger','white','yellow','green','pink','brown','grey','purple','orange','navy','teal','red','brown','peach','purple','lime','yellow','ginger','grey','teal','lime','yellow','white','pink'];
const palette=api.catalogue.filter(x=>x.slot==='colour').map(x=>x.id);
function colourId(key){return palette.includes(key)?key:'colour:'+(colours[legacy.indexOf(key)]||'purple');}
function allocate(requested){return colourId(requested);}
function render(value,opts={}){const key=typeof value==='string'?value:value?.avatar;let profile=api.normalise(value?.cosmetics);if(!value?.cosmetics){profile=api.equip(profile,'colour',colourId(key));}return blob.render(profile,{size:64,suppressIdleMotion:!value?.bloobie,...opts,bloobie:value?.bloobie||opts.bloobie,bot:value?.bot===true}).replace('<svg ','<svg data-bloobie-colour="'+colourId(key)+'" '+(typeof value?.id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(value.id)?'data-bloobie-player="'+value.id+'" ':'')+(value?.bot===true?'data-bloobie-bot="yes" ':'') ).replace('width="64" height="64"','width="1em" height="1em"');}
if(typeof module==='object'&&module.exports)module.exports={render,palette,colourId,allocate};else root.PAPBAvatar={render,palette,colourId,allocate};
})(typeof globalThis==='object'?globalThis:this);
