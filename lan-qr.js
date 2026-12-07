'use strict';
// Dependency-free QR Model 2, version 2-L, byte mode, mask 0.
// Sized for local IPv4 HTTP URLs (32-byte maximum).
function qrMatrix(text){
 const bytes=Buffer.from(text,'utf8');if(bytes.length>32)throw Error('Join URL too long for QR');
 const bits=[],put=(n,k)=>{for(let i=k-1;i>=0;i--)bits.push(n>>>i&1)};
 put(4,4);put(bytes.length,8);for(const b of bytes)put(b,8);put(0,Math.min(4,272-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((n,b)=>n*2+b,0));
 for(let i=0;data.length<34;i++)data.push(i%2?17:236);
 function mul(a,b){let n=0;while(b){if(b&1)n^=a;b>>>=1;a<<=1;if(a&256)a^=285}return n}
 let gen=[1],root=1;for(let i=0;i<10;i++){let next=Array(gen.length+1).fill(0);gen.forEach((x,j)=>{next[j]^=x;next[j+1]^=mul(x,root)});gen=next;root=mul(root,2)}
 const rem=data.concat(Array(10).fill(0));for(let i=0;i<data.length;i++){const lead=rem[i];gen.forEach((x,j)=>rem[i+j]^=mul(x,lead))}
 const words=data.concat(rem.slice(-10)),size=25,m=Array.from({length:size},()=>Array(size).fill(false)),reserved=Array.from({length:size},()=>Array(size).fill(false));
 function set(x,y,v){if(x>=0&&y>=0&&x<size&&y<size){m[y][x]=!!v;reserved[y][x]=true}}
 for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const [x,y] of [[3,3],[21,3],[3,21]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(x+dx,y+dy,d!==2&&d!==4)}
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(18+dx,18+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 const f=0x77c4,bit=i=>(f>>>i)&1;
 for(let i=0;i<=5;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i));
 for(let i=0;i<8;i++)set(size-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,size-15+i,bit(i));set(8,size-8,true);
 let pos=0;for(let right=size-1;right>=1;right-=2){if(right===6)right=5;for(let v=0;v<size;v++){const y=((right+1)&2)===0?size-1-v:v;for(let j=0;j<2;j++){const x=right-j;if(reserved[y][x])continue;let b=pos<words.length*8?(words[pos>>>3]>>>(7-(pos&7)))&1:0;pos++;m[y][x]=!!(b^((x+y)%2===0?1:0));}}}
 return m;
}
function qrSVG(text){const m=qrMatrix(text);let d='';for(let y=0;y<m.length;y++)for(let x=0;x<m.length;x++)if(m[y][x])d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 33 33" shape-rendering="crispEdges"><rect width="33" height="33" fill="white"/><path d="'+d+'" fill="black"/></svg>'}
function joinOptions(port,localAddress,interfaces){
 const local=String(localAddress||'').replace(/^::ffff:/,'');
 const privateIP=a=>{const p=a.split('.').map(Number);return p.length===4&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&(p[0]===10||p[0]===192&&p[1]===168||p[0]===172&&p[1]>=16&&p[1]<=31)};
 const addresses=new Map();
 for(const [name,list] of Object.entries(interfaces||{}))for(const n of list||[]){if((n.family!=='IPv4'&&n.family!==4)||n.internal||!privateIP(n.address))continue;const score=n.address===local?100:/wi-?fi|wireless|wlan|ethernet|^en[opsx]|^eth/i.test(name)&&!/virtual|veth|vmware|hyper-v|vethernet|docker|vpn|wsl|tailscale|tun|tap/i.test(name)?20:/virtual|docker|vmware|hyper-v|vpn|wsl|tailscale|tun|tap/i.test(name)?-10:0;addresses.set(n.address,Math.max(addresses.get(n.address)??-100,score))}
 return [...addresses].sort((a,b)=>b[1]-a[1]).map(([ip])=>{const url='http://'+ip+':'+port+'/join';return {url,image:'data:image/svg+xml,'+encodeURIComponent(qrSVG(url))}});
}
module.exports={qrMatrix,qrSVG,joinOptions};
