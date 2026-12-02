import {defaultHours,initial} from './seed.mjs';

export const defaultPath = '/atelier/console-mt37-8c4f7e219b';
const encoder = new TextEncoder();
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}
});
const hex = bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,'0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const equal = (a,b) => {
  if (typeof b !== 'string' || a.length !== b.length) return false;
  let difference = 0;
  for (let i=0;i<a.length;i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
};
async function passwordHash(password,salt) {
  const key = await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:100000,hash:'SHA-256'},key,256));
}
async function credential(password) {
  const salt = random();
  return {salt,hash:await passwordHash(password,salt),sessionKey:random()};
}
async function signature(auth,data) {
  const key = await crypto.subtle.importKey('raw',encoder.encode(auth.sessionKey),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return hex(await crypto.subtle.sign('HMAC',key,encoder.encode(data)));
}
function sessionCookie(value, secure, age) {
  return `optics_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${secure?'; Secure':''}`;
}
async function authenticated(request,auth) {
  const match = request.headers.get('cookie')?.match(/(?:^|;\s*)optics_session=(\d+)\.([a-f0-9]{64})(?:;|$)/);
  return Boolean(auth && match && Number(match[1]) > Date.now() && equal(await signature(auth,match[1]),match[2]));
}
const line = (value,max=200) => typeof value === 'string' && value.length <= max;
const web = value => value === '' || (line(value,1500) && /^https:\/\/[^\s]+$/i.test(value));
const image = value => web(value) || (line(value,1500) && /^\/media\/[a-zA-Z0-9-]+\.(?:jpg|jpeg|png|webp)$/.test(value));
const imageData = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
function readContent(raw) {
  if (!raw) return initial;
  const content = JSON.parse(raw);
  return {
    ...content,
    gallery:content.gallery ?? initial.gallery,
    contacts:{...content.contacts,hours:content.contacts.hours?.trim() || defaultHours}
  };
}
function valid(state) {
  const {products,categories,contacts,about,reviews,offers=[],gallery=initial.gallery} = state ?? {};
  return Array.isArray(categories) && categories.length > 0 && categories.length <= 60 &&
    new Set(categories).size === categories.length && categories.every(c=>line(c,100)&&c.trim()) &&
    Array.isArray(products) && products.length <= 500 && new Set(products.map(p=>p?.id)).size === products.length &&
    products.every(p=>p && /^[\w-]{1,80}$/.test(p.id) && line(p.name) && p.name.trim() &&
      categories.includes(p.category) && (p.price===null || Number.isFinite(p.price)&&p.price>=0&&p.price<=1e9) &&
      typeof p.from==='boolean' && image(p.image) && line(p.description,1200)) &&
    contacts && ['address','phone','hours'].every(k=>line(contacts[k],300)) &&
    ['telegram','channel','map'].every(k=>web(contacts[k])) &&
    about && line(about.title)&&line(about.text,5000) &&
    Array.isArray(gallery) && gallery.length<=100 && gallery.every(url=>url && image(url)) &&
    Array.isArray(offers) && offers.length<=50 && new Set(offers.map(offer=>offer?.id)).size===offers.length &&
    offers.every(offer=>offer && /^[\w-]{1,80}$/.test(offer.id) && line(offer.title,160) && offer.title.trim() &&
      line(offer.text,1800) && offer.text.trim() && typeof offer.visible==='boolean' &&
      (offer.image===undefined || image(offer.image))) &&
    Array.isArray(reviews)&&reviews.length<=100&&reviews.every(r=>r && line(r.name,100)&&r.name.trim() &&
      line(r.text,2000)&&r.text.trim()&&Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5);
}
async function body(request) {
  const buffer = await request.arrayBuffer();
  if (buffer.byteLength>900000) throw Error('Размер запроса превышает 900 КБ.');
  return JSON.parse(new TextDecoder().decode(buffer));
}
export function application({store,assets,password,path=defaultPath,trustProxy=false}) {
  return async request => {
    const url = new URL(request.url);
    const route = url.pathname;
    const method = request.method;
    const secure = url.protocol === 'https:';
    const adminHeaders = {'X-Robots-Tag':'noindex, nofollow'};
    if (method === 'GET') {
      if (route === '/api/content') {
        const saved = await store.get('content');
        const {offers=[],...content}=readContent(saved);
        return json({...content,offers:offers.filter(offer=>offer.visible)});
      }
      if (/^\/media\/[a-f0-9]{48}\.webp$/.test(route)) {
        const raw = await store.get('image:'+route);
        if (!raw) return new Response('Not found',{status:404});
        const data = imageData.exec(raw);
        return new Response(Uint8Array.from(atob(data[2]),c=>c.charCodeAt(0)),{headers:{
          'Content-Type':'image/'+data[1],'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'
        }});
      }
      if (route === path) return assets('/admin.html',{'Cache-Control':'no-store',...adminHeaders});
      if (['/','/catalog','/offers','/photos','/reviews','/contacts','/about'].includes(route)) return assets('/index.html');
      if (route !== '/admin.html' && !route.startsWith('/api/') && !route.startsWith(path+'/api/')) return assets(route);
    }
    const prefix = path+'/api/';
    if (!route.startsWith(prefix)) return new Response('Страница не найдена',{status:404});
    const action = route.slice(prefix.length);
    if (method !== 'GET' && request.headers.get('origin') !== url.origin) return json({error:'Недопустимый источник запроса.'},403);
    try {
      const current = await store.get('auth');
      let auth = current && JSON.parse(current);
      if (action === 'login' && method === 'POST') {
        if (!auth && !password) return json({error:'Первый пароль ещё не настроен.'},503);
        const ip = trustProxy ? (request.headers.get('cf-connecting-ip') || 'local') : 'local';
        const now = Date.now();
        const key = 'attempt:'+ip;
        const old = await store.get(key);
        const previous = old ? JSON.parse(old) : {until:0,count:0};
        const attempt = previous.until > now ? previous : {until:now+900000,count:0};
        if (attempt.count >= 8) return json({error:'Слишком много попыток. Повторите через 15 минут.'},429);
        attempt.count++;
        if (!await store.cas(key,old,JSON.stringify(attempt))) return json({error:'Повторите попытку.'},429);
        const input = await body(request);
        if (!line(input.password,256) || input.username !== 'salonoptiki' ||
          !(auth ? equal(await passwordHash(input.password,auth.salt),auth.hash) : equal(password,input.password))) {
          return json({error:'Неверный логин или пароль.'},401);
        }
        if (!auth) {
          auth = await credential(input.password);
          if (!await store.cas('auth',null,JSON.stringify(auth))) return json({error:'Повторите вход.'},409);
        }
        await store.cas(key,JSON.stringify(attempt),JSON.stringify({until:0,count:0}));
        const until = String(Date.now()+28800000);
        const value = until+'.'+await signature(auth,until);
        return json({ok:true},200,{'Set-Cookie':sessionCookie(value,secure,28800)});
      }
      if (!await authenticated(request,auth)) return json({error:'Войдите в админку.'},401);
      if (action === 'logout' && method === 'POST') return json({ok:true},200,{'Set-Cookie':sessionCookie('',secure,0)});
      if (action === 'content' && method === 'GET') {
        const raw = await store.get('content');
        return json({data:readContent(raw),revision:await revision(raw)});
      }
      if (action === 'content' && method === 'PUT') {
        const input = await body(request);
        if (!valid(input.data)) return json({error:'Проверьте поля каталога, акций, контактов и альбома.'},400);
        const raw = await store.get('content');
        if (input.revision !== await revision(raw) || !await store.cas('content',raw,JSON.stringify(input.data))) {
          return json({error:'Данные изменились. Обновите страницу перед повторным редактированием.'},409);
        }
        return json({revision:await revision(JSON.stringify(input.data))});
      }
      if (action === 'photo' && method === 'POST') {
        const input = await body(request);
        if (!line(input.image,840000)||!imageData.test(input.image)) return json({error:'Выберите фото JPG, PNG или WebP до 600 КБ.'},400);
        const path = '/media/'+random()+'.webp';
        await store.cas('image:'+path,null,input.image);
        return json({path});
      }
      if (action === 'password' && method === 'POST') {
        const input = await body(request);
        if (!line(input.current,256) || !equal(await passwordHash(input.current,auth.salt),auth.hash)) return json({error:'Текущий пароль неверен.'},400);
        if (!line(input.next,256)||input.next.length<12) return json({error:'Новый пароль должен содержать минимум 12 символов.'},400);
        if (!await store.cas('auth',current,JSON.stringify(await credential(input.next)))) return json({error:'Пароль уже изменился.'},409);
        return json({ok:true},200,{'Set-Cookie':sessionCookie('',secure,0)});
      }
      return json({error:'Действие не найдено.'},404);
    } catch (error) {
      if (error instanceof SyntaxError || error.message.startsWith('Размер запроса')) return json({error:'Неверный формат или размер запроса.'},400);
      console.error(error);
      return json({error:'Не удалось сохранить данные. Повторите позже.'},500);
    }
  };
}
async function revision(raw) {
  return raw===null ? null : hex(await crypto.subtle.digest('SHA-256',encoder.encode(raw)));
}
export const mime = {
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.csv':'text/csv; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'
};
export const staticResponse = (data,type,headers={}) => new Response(data,{headers:{
  'Content-Type':type, 'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'strict-origin-when-cross-origin',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' https: data:; frame-src https://yandex.ru; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  ...headers
}});
