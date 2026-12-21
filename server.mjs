import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {catalog,sample,directory} from './lib/catalog.mjs';
import {research} from './lib/research.mjs';

const assets={'/':'index.html','/app.js':'app.js','/app.css':'app.css','/shore.svg':'shore.svg','/city.svg':'city.svg'};
const mime={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'};

export function makeServer(run=research) {
  let active=0, last=null;
  return createServer(async(req,res)=>{
    const send=(code,data,type='application/json')=>{
      res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'"});
      res.end(Buffer.isBuffer(data)?data:JSON.stringify(data));
    };
    try {
      if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host||'')) return send(403,{error:'仅供本机访问'});
      const path=req.url.split('?')[0];
      if (req.method==='GET' && Object.hasOwn(assets,path)) {
        const name=assets[path];
        return send(200,await readFile(new URL('./public/'+name,import.meta.url)),mime[name.split('.').at(-1)]);
      }
      if(req.method==='GET' && path==='/api/health'){
        const status=async name=>{
          try {return JSON.parse(await readFile(new URL('./.local/'+name+'.json',import.meta.url),'utf8'));} catch {return null;}
        };
        const [check,live,watch]=await Promise.all(['check','live','watch'].map(status));
        return send(200,{app:'shore',status:'ok',catalog:catalog.length,directory,active,last,check,live,watching:!!watch && Date.now()-watch.time<24000,sample});
      }
      if(req.method!=='POST' || path!=='/api/research') return send(404,{error:'无此页面'});
      if(req.headers.origin && req.headers.origin!=='http://'+req.headers.host) return send(403,{error:'请在本地页面发起调研'});
      if(!/^application\/json\b/i.test(req.headers['content-type']||'')) return send(415,{error:'仅接受 JSON'});
      if(active>=4) return send(429,{error:'正在处理其他调研，请稍后再试。'});
      let raw='';
      req.setEncoding('utf8');
      for await(const chunk of req) {raw+=chunk;if(raw.length>4096) return send(413,{error:'请求太长'});}
      let query;
      try {query=JSON.parse(raw)?.query;} catch{}
      if(typeof query!=='string'||!query.trim()||query.length>400) return send(400,{error:'请输入 1 到 400 字的选校需求。'});
      active++;
      try{
        const result=await run(query.trim());
        last={time:new Date().toISOString(),sources:result.sources.length,read:result.sources.filter(s=>!s.error).length,
          verified:result.programs.reduce((n,p)=>n+p.live,0),total:result.programs.length*5};
        return send(200,result);
      }finally{active--;}
    } catch(error) {
      console.error(error.message);
      if(!res.headersSent) send(500,{error:'服务暂时异常，请稍后重试或运行 npm run check。'});
    }
  });
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const port=Number(process.env.PORT||4387);
  makeServer().listen(port,'127.0.0.1',()=>console.log('岸线 · 硕士选校调研  http://127.0.0.1:'+port));
}
