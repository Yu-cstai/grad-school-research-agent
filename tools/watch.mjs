import {watch, mkdirSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
mkdirSync('.local',{recursive:true});
let timer,busy=false,again=false;
function check(){
  if(busy){again=true;return}
  busy=true;
  console.log(new Date().toLocaleTimeString(),'运行代码检查');
  const task=spawn(process.execPath,['tools/check.mjs'],{stdio:'inherit',windowsHide:true});
  task.on('exit',()=>{busy=false;if(again){again=false;check()}});
}
function pulse(){writeFileSync('.local/watch.json',JSON.stringify({pid:process.pid,time:Date.now(),busy}));}
pulse();setInterval(pulse,10000).unref();
for (const dir of ['.','public','lib','test','tools']) {
  watch(dir,(_,file)=>{
    if(!file || !/\.(?:m?js|html|css|svg|json)$/.test(file))return;
    clearTimeout(timer);timer=setTimeout(check,450);
  });
}
console.log('正在监测代码和测试文件。按 Ctrl+C 可结束前台监测。');
check();
