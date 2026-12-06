'use strict';
const fs=require('node:fs'),path=require('node:path'),{format}=require('node:util');
const dir=path.join(__dirname,'launcher-logs');
fs.mkdirSync(dir,{recursive:true});
const out=path.join(dir,'server.log'),err=path.join(dir,'server-error.log');
fs.writeFileSync(out,'');fs.writeFileSync(err,'');
function log(file,args){fs.appendFileSync(file,new Date().toISOString()+' '+format(...args)+'\n');}
console.log=(...args)=>log(out,args);console.info=console.log;
console.warn=(...args)=>log(err,args);console.error=console.warn;
function fatal(e){console.error(e?.stack||e);process.exit(1);}
process.on('uncaughtException',fatal);process.on('unhandledRejection',fatal);
try{
 console.log('Launching Node %s in %s, port %s',process.version,__dirname,process.env.PORT||8080);
 const server=require('./server').startServer();server.on('error',fatal);
}catch(e){fatal(e);}
