import {application,mime,staticResponse} from './app.mjs';
import {files} from './assets.generated.mjs';

export default {
  fetch(request,env) {
    const store={
      async get(key) {
        const row=await env.DB.prepare('SELECT value FROM store WHERE key=?').bind(key).first();
        return row?.value ?? null;
      },
      async cas(key,expected,value) {
        const statement=expected===null
          ? env.DB.prepare('INSERT OR IGNORE INTO store (key,value) VALUES (?,?)').bind(key,value)
          : env.DB.prepare('UPDATE store SET value=? WHERE key=? AND value=?').bind(value,key,expected);
        const result=await statement.run();
        return result.meta.changes===1;
      }
    };
    return application({
      store,password:env.ADMIN_PASSWORD,path:env.ADMIN_PATH,trustProxy:true,
      assets(path,headers) {
        if (!Object.hasOwn(files,path)) return new Response('Не найдено',{status:404});
        return staticResponse(Uint8Array.from(atob(files[path]),c=>c.charCodeAt(0)),mime[path.slice(path.lastIndexOf('.'))],headers);
      }
    })(request);
  }
};
