'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
// Sheep music sits at 0.12 while players type or vote and dips to half only while Rich narrates.
test('Sheep gameplay music is audible while players answer and ducks only for narration',()=>{
 const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
 const src=html.match(/function duckMusic\(\)\{.*?\n/)[0];
 const level=(phase,narrating=false)=>{const clip={volume:0};const ctx={externalSurveyMusic:clip,musicKey:'game:sheep',game:{gameId:'sheep',phase,narrating},surveyVoiceActive:false,surveyMusicTarget:-1,surveyMusicFade:null,window:{speechSynthesis:{speaking:false}},Date,setInterval:f=>{f();return 1},clearInterval:()=>{}};vm.runInNewContext(src+';duckMusic();',ctx);return ctx.surveyMusicTarget;};
 for(const phase of ['question','roundtable','answer','locked'])assert.equal(level(phase),.12,phase);
 for(const phase of ['intro','roundIntro','result','finish'])assert.equal(level(phase),.06,phase);
 assert.equal(level('question',true),.06);
});
test('Cards, Lost, CHAOS! and Vault serve Phil\'s gameplay tracks from assets/music',async()=>{
 const path=require('path'),dir=path.join(__dirname,'..','assets','music'),names=['cards-gameplay','lost-in-translation-gameplay','chaos-gameplay','vault-heist-gameplay'];
 const existed=fs.existsSync(dir);fs.mkdirSync(dir,{recursive:true});const made=names.filter(n=>!fs.existsSync(path.join(dir,n+'.mp3')));for(const n of made)fs.writeFileSync(path.join(dir,n+'.mp3'),'ID3test');
 const {createRoom,createServer}=require('../server');const room=createRoom(()=>Date.now()),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{for(const n of names){const res=await fetch('http://127.0.0.1:'+server.address().port+'/assets/music/'+n);assert.equal(res.status,200,n);assert.equal(res.headers.get('content-type'),'audio/mpeg');}}
 finally{server.closeAllConnections();server.close();room.close();for(const n of made)fs.rmSync(path.join(dir,n+'.mp3'));if(!existed)fs.rmSync(dir,{recursive:true,force:true});}
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 for(const [g,n] of [['stupidity','cards-gameplay'],['lost','lost-in-translation-gameplay'],['chaos','chaos-gameplay'],['vault','vault-heist-gameplay']])assert.ok(html.includes("'game:"+g+"':'"+n+"'"),g);
});
