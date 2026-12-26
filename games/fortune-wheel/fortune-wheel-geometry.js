'use strict';
// One geometry contract for the server outcome and presentation. Values only,
// no puzzle data. Two thin Bankrupt strips flank our own 2,500 point jackpot.
(function(root){
 const values=Object.freeze([2500,'BANKRUPT',500,750,250,1000,500,1250,250,750,500,1000,'BANKRUPT',500,750,250,1250,500,'LOSE TURN',1000,250,750,500,'BANKRUPT']);
 const narrow=new Set([1,23]),wide=(360-10)/22;
 const widths=Object.freeze(values.map((_,i)=>narrow.has(i)?5:wide));
 function sectors(wheel=values){const w=wheel.length===widths.length&&!wheel.every(v=>typeof v==='string'&&/^[A-Z]$/.test(v))?widths:wheel.map(()=>360/wheel.length);let start=0;return wheel.map((value,i)=>{const width=w[i],sector={index:i,value,start,width,centre:start+width/2};start+=width;return sector})}
 function select(wheel,rng=Math.random){const a=sectors(wheel),u=Math.min(359.999999999,Math.max(0,rng()*360));return a.find(s=>u<s.start+s.width)||a.at(-1)}
 function rest(wheel,index,offset=0){const sec=sectors(wheel)[index];return sec?360-(sec.centre+Math.max(-.49,Math.min(.49,offset))*sec.width):0}
 const api={values,widths,sectors,select,rest};if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBFortuneGeometry=api;
})(typeof globalThis==='object'?globalThis:this);
