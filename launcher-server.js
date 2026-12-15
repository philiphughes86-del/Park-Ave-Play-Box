'use strict';
const fs=require('node:fs'),path=require('node:path'),{format}=require('node:util');
const dir=require('./installation-paths').installedPath(__dirname,'data/logs','launcher-logs');
fs.mkdirSync(dir,{recursive:true});
const out=path.join(dir,'server.log'),err=path.join(dir,'server-error.log');
// Preserve previous local console logs on restart, separately from shareable diagnostic traces.
const stamp=new Date().toISOString().replace(/[:.]/g,'-');for(const file of [out,err]){try{if(fs.statSync(file).size)fs.renameSync(file,path.join(dir,'console-'+stamp+'-'+path.basename(file)));}catch{}fs.writeFileSync(file,'');}const archived=fs.readdirSync(dir).filter(x=>/^console-.*-server(?:-error)?\.log$/.test(x)).sort();while(archived.length>40)try{fs.unlinkSync(path.join(dir,archived.shift()))}catch{}
function log(file,args){try{if(fs.statSync(file).size>=2*1024*1024){fs.renameSync(file,path.join(dir,'console-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+path.basename(file)));fs.writeFileSync(file,'');const old=fs.readdirSync(dir).filter(x=>/^console-.*-server(?:-error)?\.log$/.test(x)).sort();while(old.length>40)try{fs.unlinkSync(path.join(dir,old.shift()))}catch{}}fs.appendFileSync(file,new Date().toISOString()+' '+format(...args).slice(0,16384)+'\n');}catch{}}
console.log=(...args)=>log(out,args);console.info=console.log;
console.warn=(...args)=>log(err,args);console.error=console.warn;
function fatal(e){console.error(e?.stack||e);process.exit(1);}
process.on('uncaughtException',fatal);process.on('unhandledRejection',fatal);
try{
 console.log('Launching Node %s in %s, port %s',process.version,__dirname,process.env.PORT||8080);
 const server=require('./server').startServer();server.on('error',fatal);
 server.once('listening',()=>{
   if(!fs.existsSync(path.join(__dirname,'.playbox-installed.json')) || fs.existsSync(path.join(__dirname,'.git')))return;
   try{
     const archived=require('./dev-tools/archive-flat-layout.cjs').archiveFlatLayout(__dirname);
     if(archived.length)console.log('Archived %d legacy files under .playbox-updates/flat-layout-*',archived.length);
   }catch(error){console.warn('Legacy archive incomplete:',error.message);}
 });
}catch(e){fatal(e);}
