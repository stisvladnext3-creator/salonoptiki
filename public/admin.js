import {escape as e,formatPrice,photo} from './ui.js';
import {parseImport} from './import.js';

const login=document.querySelector('#login');
const dashboard=document.querySelector('#dashboard');
const status=document.querySelector('#status');
const editor=document.querySelector('#editor');
const publish=document.querySelector('#publish');
const api=location.pathname+'/api/';
let data,revision,tab='catalog',dirty=false,editing=null,changedForm=false;
function message(text,error=false) {
  status.textContent=text;
  status.dataset.error=error;
  if(text)status.scrollIntoView({block:'nearest'});
}
async function request(action,method='GET',payload) {
  const response=await fetch(api+action,{method,...(payload?{headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});
  const result=await response.json();
  if(!response.ok)throw Object.assign(Error(result.error),{status:response.status});
  return result;
}
function draft(value) {
  dirty=value;
  publish.disabled=!dirty||changedForm;
  document.querySelector('#draft').textContent=changedForm?'Сначала примените изменения в форме.':dirty?'Есть неопубликованные изменения.':'Все изменения сохранены.';
}
function field(name,label,value='',attrs='') {
  return `<label class="field">${label}<input name="${name}" value="${e(value)}" ${attrs}></label>`;
}
function area(name,label,value='',limit=1200) {
  return `<label class="field wide">${label}<textarea name="${name}" rows="4" maxlength="${limit}">${e(value)}</textarea></label>`;
}
function applyButton() {return '<div class="actions"><button class="button primary">Применить к черновику</button></div>';}
function dataForm(form) {return Object.fromEntries(new FormData(form));}
function allowLeave() {return !changedForm||confirm('Закрыть форму и отменить изменения в ней?');}
function render() {
  changedForm=false;
  draft(dirty);
  for(const button of dashboard.querySelectorAll('[data-tab]'))button.setAttribute('aria-pressed',button.dataset.tab===tab);
  document.querySelector('#save-bar').hidden=tab==='password';
  ({catalog,contacts,about,reviews,offers,password})[tab]();
}
function catalog() {
  const items=data.products;
  const p=editing==='new'?{category:data.categories[0],name:'',price:null,from:false,description:'',image:''}:items.find(item=>item.id===editing);
  editor.innerHTML=`
    ${p?`<form id="product" class="panel"><h2>${editing==='new'?'Новая позиция':'Редактировать позицию'}</h2><div class="admin-grid">
      ${field('name','Название',p.name,'required maxlength="200"')}
      <label class="field">Категория<select name="category">${data.categories.map(c=>`<option ${c===p.category?'selected':''}>${e(c)}</option>`).join('')}</select></label>
      ${field('price','Цена, ₽',p.price,'type="number" min="0" max="1000000000" step="0.01" placeholder="По запросу"')}
      <label class="check"><input name="from" type="checkbox" ${p.from?'checked':''}> Указать цену «от»</label>
      ${area('description','Описание',p.description)}
      ${field('image','Фото — ссылка HTTPS или путь загруженного фото',p.image,'maxlength="1500"')}
      <label class="field">Загрузить фото<input type="file" id="upload" accept="image/jpeg,image/png,image/webp"></label>
    </div><div id="preview-image" class="preview-image">${photo(p.image,'Фото позиции')}</div>
    <div class="actions"><button class="button primary">Применить к черновику</button><button type="button" class="button" data-action="cancel">Отмена</button></div></form>`:''}
    <section class="panel"><div class="section-head"><h2>Позиции каталога</h2><button class="button primary" type="button" data-action="new">Добавить позицию</button></div>
    ${items.map(item=>`<div class="row"><div><strong>${e(item.name)}</strong><div class="muted">${e(item.category)} · ${e(formatPrice(item))}</div></div><div class="actions"><button class="button" type="button" data-action="edit" data-id="${e(item.id)}">Изменить</button><button class="button" type="button" data-action="delete" data-id="${e(item.id)}">Удалить</button></div></div>`).join('')||'<p>Каталог пуст.</p>'}
    </section>
    <section class="panel"><h2>Категории</h2>
    ${data.categories.map((cat,i)=>`<div class="row"><strong>${e(cat)}</strong><div class="actions"><button class="button" type="button" data-action="rename" data-id="${i}">Переименовать</button><button class="button" type="button" data-action="remove-category" data-id="${i}">Удалить</button></div></div>`).join('')}
    <form id="category"><div class="admin-grid">${field('name','Новая категория','','required maxlength="100"')}</div><div class="actions"><button class="button">Добавить категорию</button></div></form></section>
    <form id="import" class="panel"><h2>Загрузка каталога</h2><p>CSV в UTF-8 или JSON. Для обновления позиции укажите её ID. Новые категории добавляются при загрузке.</p>
    <div class="admin-grid"><label class="field">Файл<input type="file" name="file" accept=".csv,.json" required></label>
    <label class="field">Режим<select name="mode"><option value="merge">Добавить и обновить по ID</option><option value="replace">Заменить весь каталог</option></select></label></div>
    <div class="actions"><button class="button">Загрузить в черновик</button><a class="text-link" href="/catalog-template.csv" download>Скачать шаблон CSV</a><button type="button" class="button" data-action="export">Скачать текущий JSON</button></div></form>`;
}
function contacts() {
  const c=data.contacts;
  editor.innerHTML=`<form id="contacts" class="panel"><h2>Контактная информация</h2><div class="admin-grid">
    ${field('address','Адрес',c.address,'maxlength="300"')}${field('phone','Телефон',c.phone,'type="tel" maxlength="300"')}
    ${area('hours','Часы работы',c.hours,300)}
    ${field('telegram','Ссылка для сообщений в Telegram',c.telegram,'type="url" maxlength="1500"')}
    ${field('channel','Ссылка на канал Telegram',c.channel,'type="url" maxlength="1500"')}
    ${field('map','Ссылка на Яндекс Карты',c.map,'type="url" maxlength="1500"')}
  </div>${applyButton()}</form>`;
}
function about() {
  editor.innerHTML=`<form id="about" class="panel"><h2>О салоне</h2><div class="admin-grid">${field('title','Заголовок',data.about.title,'maxlength="200"')}${area('text','Текст',data.about.text,5000)}</div>${applyButton()}</form>`;
}
function reviews() {
  editor.innerHTML=`<section class="panel"><h2>Отзывы с Яндекс Карт</h2><p>Добавьте отзыв вручную. Пока список пуст, на сайте видна заглушка.</p>
    ${data.reviews.map((r,i)=>`<div class="row"><div><strong>${e(r.name)} · ${r.rating}/5</strong><div>${e(r.text)}</div></div><button class="button" data-action="delete-review" data-id="${i}">Удалить</button></div>`).join('')}</section>
    <form id="review" class="panel"><h2>Добавить отзыв</h2><div class="admin-grid">
    ${field('name','Имя', '', 'required maxlength="100"')}${field('rating','Оценка',5,'required type="number" min="1" max="5"')}
    ${area('text','Текст отзыва','',2000)}</div>${applyButton()}</form>`;
}
function offers() {
  const entries=data.offers;
  const item=entries.find(offer=>offer.id===editing);
  editor.innerHTML=`<section class="panel"><h2>Акции на сайте</h2>
    ${entries.map(offer=>`<div class="row"><div><strong>${e(offer.title)}</strong><div class="muted">${offer.visible?'Видна на сайте':'Скрыта'}</div></div>
      <div class="actions"><button type="button" class="button" data-action="edit-offer" data-id="${e(offer.id)}">Изменить</button>
      <button type="button" class="button" data-action="delete-offer" data-id="${e(offer.id)}">Удалить</button></div></div>`).join('')||'<p>Акций пока нет.</p>'}
    </section>
    <form id="offer" class="panel"><h2>${item?'Редактировать акцию':'Добавить акцию'}</h2><div class="admin-grid">
      ${field('title','Название',item?.title,'required maxlength="160"')}
      <label class="check"><input name="visible" type="checkbox" ${item?.visible?'checked':''}> Показывать на сайте</label>
      ${area('text','Описание, срок и условия',item?.text,1800)}
    </div>${applyButton()}
    ${item?'<button type="button" class="button" data-action="cancel-offer">Отмена</button>':''}</form>`;
}
function password() {
  editor.innerHTML=`<form id="password" class="panel"><h2>Сменить пароль</h2><div class="admin-grid">
    ${field('current','Текущий пароль','','type="password" autocomplete="current-password" required maxlength="256"')}
    ${field('next','Новый пароль','','type="password" autocomplete="new-password" required minlength="12" maxlength="256"')}
    ${field('confirm','Повторите новый пароль','','type="password" autocomplete="new-password" required minlength="12" maxlength="256"')}
    </div><div class="actions"><button class="button primary">Сменить пароль</button></div></form>`;
}
function update(text='Изменения применены к черновику.') {
  dirty=true;
  render();
  message(text);
}
async function load() {
  const result=await request('content');
  data=result.data;
  data.offers??=[];
  revision=result.revision;
  dirty=false;
  editing=null;
  login.hidden=true;
  dashboard.hidden=false;
  render();
}
function showLogin() {
  dirty=changedForm=false;
  dashboard.hidden=true;
  login.hidden=false;
  login.reset();
}
async function handle(form,operation) {
  const buttons=[...form.querySelectorAll('button[type="submit"],button:not([type])')];
  for(const button of buttons)button.disabled=true;
  try {await operation();}
  catch(error) {
    if(error.status===401&&form!==login)showLogin();
    message(error.message,true);
  } finally {for(const button of buttons)button.disabled=false;}
}
login.addEventListener('submit',event=>{
  event.preventDefault();
  handle(login,async()=>{await request('login','POST',dataForm(login));await load();message('');});
});
dashboard.addEventListener('input',event=>{
  if(event.target.closest('form[id]:not(#password)')&&event.target.id!=='upload') {
    changedForm=true;draft(dirty);
  }
});
dashboard.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.tab) {
    if(!allowLeave())return;
    tab=button.dataset.tab;editing=null;render();
  }
  const action=button.dataset.action;
  if(!action||!allowLeave())return;
  const id=button.dataset.id;
  if(action==='new'||action==='edit'||action==='cancel') {
    editing=action==='new'?'new':action==='edit'?id:null;
    render();
    editor.querySelector('#product input')?.focus();
  } else if(action==='delete'&&confirm('Удалить позицию из черновика?')) {
    data.products=data.products.filter(p=>p.id!==id);editing=null;update();
  } else if(action==='edit-offer'||action==='cancel-offer') {
    editing=action==='edit-offer'?id:null;
    render();
    editor.querySelector('#offer input').focus();
  } else if(action==='delete-offer'&&confirm('Удалить акцию из черновика?')) {
    data.offers=data.offers.filter(offer=>offer.id!==id);
    editing=null;update();
  } else if(action==='delete-review'&&confirm('Удалить отзыв из черновика?')) {
    data.reviews.splice(Number(id),1);update();
  } else if(action==='rename'||action==='remove-category') {
    const index=Number(id),old=data.categories[index];
    if(action==='remove-category') {
      if(data.categories.length<=1||data.products.some(p=>p.category===old)) {
        message('Оставьте хотя бы одну категорию и перенесите все позиции из удаляемой категории.',true);return;
      }
      if(!confirm('Удалить категорию из черновика?'))return;
      data.categories.splice(index,1);
    } else {
      const name=prompt('Новое название категории',old)?.trim();
      if(!name||name===old)return;
      if(name.length>100||data.categories.includes(name)) {message('Проверьте длину и уникальность категории.',true);return;}
      data.categories[index]=name;
      for(const p of data.products)if(p.category===old)p.category=name;
    }
    editing=null;update();
  } else if(action==='export') {
    const url=URL.createObjectURL(new Blob([JSON.stringify(data.products,null,2)],{type:'application/json'}));
    const a=Object.assign(document.createElement('a'),{href:url,download:'catalog.json'});
    a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
});
editor.addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.target;
  const input=dataForm(form);
  handle(form,async()=>{
    if(form.id==='product') {
      const image=input.image.trim();
      if(image&&!/^https:\/\/[^\s]+$/i.test(image)&&!/^\/media\/[a-zA-Z0-9-]+\.(jpg|jpeg|png|webp)$/.test(image))throw Error('Введите HTTPS-ссылку на фото или загрузите файл.');
      const item={id:editing==='new'?crypto.randomUUID():editing,name:input.name.trim(),category:input.category,price:input.price===''?null:Number(input.price),from:input.from==='on',description:input.description.trim(),image};
      if(!item.name)throw Error('Введите название позиции.');
      if(editing==='new') {
        if(data.products.length>=500)throw Error('В каталоге может быть до 500 позиций.');
        data.products.push(item);
      } else data.products=data.products.map(p=>p.id===item.id?item:p);
      editing=null;update();
    } else if(form.id==='category') {
      const name=input.name.trim();
      if(!name||data.categories.includes(name)||data.categories.length>=60)throw Error('Проверьте уникальность категории. В каталоге может быть до 60 категорий.');
      data.categories.push(name);update();
    } else if(form.id==='contacts'||form.id==='about') {
      for(const [key,value] of Object.entries(input))input[key]=value.trim();
      if(form.id==='contacts'&&['telegram','channel','map'].some(key=>input[key]&&!/^https:\/\/[^\s]+$/i.test(input[key])))throw Error('Ссылки должны начинаться с https://.');
      data[form.id]=input;update();
    } else if(form.id==='offer') {
      if(!input.title.trim()||!input.text.trim())throw Error('Введите название и условия акции.');
      if(!editing&&data.offers.length>=50)throw Error('Можно добавить до 50 акций.');
      const item={id:editing||crypto.randomUUID(),title:input.title.trim(),text:input.text.trim(),visible:input.visible==='on'};
      if(editing)data.offers=data.offers.map(offer=>offer.id===editing?item:offer);
      else data.offers.push(item);
      editing=null;update();
    } else if(form.id==='review') {
      if(!input.name.trim()||!input.text.trim()||data.reviews.length>=100)throw Error('Введите имя и текст. В разделе может быть до 100 отзывов.');
      data.reviews.push({name:input.name.trim(),rating:Number(input.rating),text:input.text.trim()});update();
    } else if(form.id==='import') {
      if(input.file.size>750000)throw Error('Файл должен быть меньше 750 КБ.');
      const items=parseImport(await input.file.text(),input.file.name);
      if(new Set(items.map(item=>item.id)).size!==items.length)throw Error('В файле есть повторяющиеся ID.');
      const current=new Map(input.mode==='replace'?[]:data.products.map(p=>[p.id,p]));
      for(const item of items)current.set(item.id,item);
      const categories=[...new Set([...data.categories,...items.map(p=>p.category)])];
      if(current.size>500||categories.length>60)throw Error('Допустимо до 500 позиций и 60 категорий.');
      if(input.mode==='replace'&&!confirm('Заменить весь каталог в черновике?'))return;
      data.products=[...current.values()];data.categories=categories;editing=null;
      update('Позиций загружено в черновик: '+items.length+'.');
    } else if(form.id==='password') {
      if(input.next!==input.confirm)throw Error('Новые пароли не совпадают.');
      if(dirty&&!confirm('Смена пароля завершит сеанс. Продолжить без сохранения черновика?'))return;
      await request('password','POST',{current:input.current,next:input.next});
      showLogin();message('Пароль изменён. Войдите с новым паролем.');
    }
  });
});
editor.addEventListener('change',event=>{
  if(event.target.id!=='upload'||!event.target.files.length)return;
  const file=event.target.files[0];
  const form=event.target.form;
  handle(form,async()=>{
    if(file.size>600000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Выберите JPG, PNG или WebP до 600 КБ.');
    const image=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.addEventListener('load',()=>resolve(reader.result));
      reader.addEventListener('error',()=>reject(Error('Не удалось прочитать фото.')));
      reader.readAsDataURL(file);
    });
    const result=await request('photo','POST',{image});
    form.elements.image.value=result.path;
    form.querySelector('#preview-image').innerHTML=photo(result.path,'Фото позиции');
    changedForm=true;draft(dirty);message('Фото загружено. Примените изменения к черновику.');
  });
});
publish.addEventListener('click',()=>{
  publish.disabled=true;
  handle(dashboard,async()=>{
    const result=await request('content','PUT',{data,revision});
    revision=result.revision;
    draft(false);message('Изменения опубликованы на сайте.');
  }).finally(()=>{publish.disabled=!dirty||changedForm;});
});
document.querySelector('#logout').addEventListener('click',()=>{
  if((dirty||changedForm)&&!confirm('Выйти без сохранения черновика?'))return;
  handle(dashboard,async()=>{await request('logout','POST');showLogin();message('Вы вышли из админки.');});
});
window.addEventListener('beforeunload',event=>{if(dirty||changedForm)event.preventDefault();});
try {await load();}
catch(error) {
  showLogin();
  if(error.status!==401)message(error.message,true);
}
