import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {readFile,mkdir} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {parseArgs} from 'node:util';
import {application,mime,staticResponse} from './app.mjs';

const {values:cli}=parseArgs({options:{host:{type:'string'},port:{type:'string'},strictPort:{type:'boolean'}}});
const directory=process.env.DATA_DIR || '.data';
await mkdir(directory,{recursive:true});
const db=new DatabaseSync(resolve(directory,'optics.sqlite'));
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS store (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
const select=db.prepare('SELECT value FROM store WHERE key=?');
const insert=db.prepare('INSERT OR IGNORE INTO store (key,value) VALUES (?,?)');
const update=db.prepare('UPDATE store SET value=? WHERE key=? AND value=?');
const root=resolve('public');
const app=application({
  store:{
    get:key=>select.get(key)?.value ?? null,
    cas:(key,expected,value)=>Number((expected===null?insert.run(key,value):update.run(value,key,expected)).changes)===1
  },
  password:process.env.ADMIN_PASSWORD,path:process.env.ADMIN_PATH,
  assets:async (pathname,headers)=>{
    const target=resolve(root,'.'+pathname);
    if (!target.startsWith(root+sep)||!mime[extname(target)]) return new Response('Не найдено',{status:404});
    try {return staticResponse(await readFile(target),mime[extname(target)],headers);}
    catch {return new Response('Не найдено',{status:404});}
  }
});
createServer(async (req,res)=>{
  try {
    const origin=process.env.PUBLIC_ORIGIN || 'http://'+req.headers.host;
    const options={method:req.method,headers:req.headers};
    if (!['GET','HEAD'].includes(req.method)) {
      if (Number(req.headers['content-length'])>900000) {res.writeHead(413).end();return;}
      let size=0;
      const limited=async function*(){
        for await(const chunk of req) {
          size+=chunk.length;
          if(size>900000) throw Error('Размер запроса превышает 900 КБ.');
          yield chunk;
        }
      };
      options.body=Readable.toWeb(Readable.from(limited()));
      options.duplex='half';
    }
    const target=new URL(req.url,origin);
    if (target.origin!==origin) {res.writeHead(400).end();return;}
    const response=await app(new Request(target,options));
    res.writeHead(response.status,Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(res);
    else res.end();
  } catch(error) {
    console.error(error);
    res.writeHead(500).end();
  }
}).listen(Number(cli.port||process.env.PORT||3000),cli.host||'0.0.0.0',()=>console.log('Salon Optiki is ready.'));
