import {copyFile,mkdir,readdir,readFile,rm,writeFile} from 'node:fs/promises';

await rm('dist',{recursive:true,force:true});
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await mkdir('dist/migrations',{recursive:true});
const files={};
for(const entry of await readdir('public',{recursive:true,withFileTypes:true})) {
  if(!entry.isFile()) continue;
  const path=entry.parentPath+'/'+entry.name;
  files[path.slice('public'.length)]=(await readFile(path)).toString('base64');
}
const sources=await Promise.all(['seed.mjs','app.mjs','worker.mjs'].map(path=>readFile(path,'utf8')));
const modules=sources.map(source=>source.replace(/^import .*;\n/gm,'').replace(/^export (?=(?:async )?(?:const|function))/gm,''));
await writeFile('dist/server/index.js', 'const files = '+JSON.stringify(files)+';\n'+modules.join('\n'));
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
await copyFile('migrations/0001_store.sql','dist/migrations/0001_store.sql');
