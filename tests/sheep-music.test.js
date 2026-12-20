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
