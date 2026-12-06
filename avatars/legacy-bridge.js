'use strict';
(function(root){
const api=typeof module==='object'&&module.exports?require('./cosmetics'):root.PAPBCosmetics;
const blob=typeof module==='object'&&module.exports?require('./blob-renderer'):root.PAPBBlob;
const legacy=['🦊','🐼','🦁','🐸','🐱','🐵','🐨','🐙','🐶','🐧','🦉','🐯','🐻','🐰','🦄','🐲','🐝','🐹','🦝','🦦','🦖','🐥','🐮','🐷'];
const colours=['ginger','white','yellow','green','pink','brown','grey','purple','orange','navy','teal','red','brown','peach','purple','lime','yellow','ginger','grey','teal','lime','yellow','white','pink'];
function render(value,opts={}){const key=typeof value==='string'?value:value?.avatar;let profile=api.normalise(value?.cosmetics);if(!value?.cosmetics){const colour=colours[legacy.indexOf(key)]||'purple';profile=api.equip(profile,'colour','colour:'+colour);}return blob.render(profile,{size:64,reducedMotion:true,...opts}).replace('width="64" height="64"','width="1em" height="1em"');}
if(typeof module==='object'&&module.exports)module.exports={render};else root.PAPBAvatar={render};
})(typeof globalThis==='object'?globalThis:this);
