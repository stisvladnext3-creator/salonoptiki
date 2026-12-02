import {escape as e,formatPrice,photo} from './ui.js';

const main=document.querySelector('main');
const dialog=document.querySelector('#detail');
const route=location.pathname;
const pages={'/catalog':'Каталог','/offers':'Акции','/photos':'Фото салона','/reviews':'Отзывы','/about':'О нас','/contacts':'Контакты'};
const menu=document.querySelector('.menu');
menu.addEventListener('click',()=>{
  const open=document.querySelector('nav').classList.toggle('is-open');
  menu.setAttribute('aria-expanded',open);
});
for (const link of document.querySelectorAll('nav a')) {
  if (new URL(link.href).pathname===route) link.setAttribute('aria-current','page');
}
if(pages[route]) document.title=pages[route]+' — Салон Оптики';

function openDetail(html,label) {
  dialog.setAttribute('aria-label',label);
  dialog.innerHTML='<div class="dialog-close"><form method="dialog"><button class="button" aria-label="Закрыть">Закрыть</button></form></div>'+html;
  dialog.showModal();
}
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});

function page(title,description,content) {
  main.innerHTML=`<section class="page"><div class="crumb"><a href="/">Главная</a><span aria-hidden="true">/</span><span>${e(pages[route])}</span></div><h1>${e(title)}</h1>${description?`<p class="intro">${e(description)}</p>`:''}${content}</section>`;
}
const mapLink = contacts => contacts.map ? `<a class="button primary" href="${e(contacts.map)}" target="_blank" rel="noopener">Открыть Яндекс Карты</a>` : '';
const mapRouteLink = contacts => contacts.map ? `<a class="button" href="https://yandex.ru/maps/?mode=routes&amp;rtext=~${encodeURIComponent(contacts.address)}" target="_blank" rel="noopener">Построить маршрут</a>` : '';
const phoneLink = number => `tel:${number.replace(/[^+\d]/g,'')}`;
const imageNames={'/media/salon-5.jpg':'Интерьер и витрины салона','/media/salon-1.jpg':'Вход в салон оптики','/media/salon-3.jpg':'Здание салона со стороны улицы','/media/salon-4.jpg':'Фасад салона'};

const galleryLabel = (url,index=0) => imageNames[url] || `Фото салона ${index+1}`;
const revealSelector = '.hero-copy,.section-head,.category,.visit,.page>h1,.product,.photo,.review,.offer-feature,.offer-card,.placeholder';
const revealObserver = 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches
  ? new IntersectionObserver(entries=>{
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('revealed');
        revealObserver.unobserve(entry.target);
      }
    },{threshold:0.1})
  : null;
function observeReveal(container) {
  if (revealObserver) for (const element of container.querySelectorAll(revealSelector)) {
    if (!element.classList.contains('revealed')) revealObserver.observe(element);
  }
}
function offerFeature(onHome) {
  return `<section class="offer-feature${onHome?' section':''}"><div class="offer-copy">
    <h2>${onHome?'Акции салона':'Специальные предложения'}</h2>
    <p>${onHome?'Узнайте, какие предложения сейчас действуют в салоне.':'Ознакомьтесь с актуальными условиями и уточните наличие в салоне.'}</p>
    <a class="button" href="${onHome?'/offers':'/contacts'}">${onHome?'Посмотреть акции':'Связаться с салоном'}</a>
  </div>${photo('/media/offers.webp','Две оправы на тёмно-зелёной подставке',onHome?'loading="lazy"':'fetchpriority="high"')}</section>`;
}
function offersPage({offers=[]}) {
  const active=offers.filter(offer=>offer.visible);
  const items=active.map(offer=>`<article class="panel offer-card">${photo(offer.image,offer.title,'class="offer-photo" loading="lazy"')}<div class="offer-card-copy"><h2>${e(offer.title)}</h2><p class="prose">${e(offer.text)}</p></div></article>`).join('');
  page('Акции','',offerFeature(false)+`<div class="offer-section">${items
    ? `<h2>Действующие акции</h2><div class="offer-grid">${items}</div>`
    : '<div class="placeholder"><h2>Сейчас активных акций нет</h2><p>Загляните сюда позже или посмотрите оправы и линзы в каталоге.</p><a class="button" href="/catalog">Открыть каталог</a></div>'}</div>`);
}
function home({categories,products,contacts,gallery}) {
  main.insertAdjacentHTML('beforeend',`<section class="section"><div class="section-head"><h2>Категории каталога</h2><a class="text-link" href="/catalog">Весь каталог</a></div>
    <div class="category-grid">${categories.map(category=>`<a class="category" href="/catalog?category=${encodeURIComponent(category)}">${photo(products.find(p=>p.category===category&&p.image)?.image||'/media/hero.webp','', 'loading="lazy"')}<span>${e(category)}</span></a>`).join('')}</div>
    </section>${offerFeature(true)}<section class="section visit${gallery.length?'':' visit-text'}"><div><h2>Загляните в салон</h2><p>${e(contacts.address)}</p><p class="prose">${e(contacts.hours)}</p><a class="button primary" href="/contacts">Контакты и маршрут</a></div>${photo(gallery[0],galleryLabel(gallery[0]),'loading="lazy"')}</section>`);
}
function contactsPage({contacts}) {
  const org=/^https:\/\/yandex\.ru\/maps\/org\/(?:[^/]+\/)?(\d+)\/?(?:[?#].*)?$/.exec(contacts.map)?.[1];
  page('Контакты','',`<div class="split"><section class="panel"><h2>Салон Оптики</h2><p class="address">${e(contacts.address)}</p>
    ${contacts.phone?`<p><a class="text-link" href="${phoneLink(contacts.phone)}">${e(contacts.phone)}</a></p>`:''}
    <div class="opening-hours" id="hours"><h3>График работы</h3><p class="prose">${e(contacts.hours)}</p></div>
    <div class="actions">${mapLink(contacts)}${mapRouteLink(contacts)}
    ${contacts.telegram?`<a class="button" href="${e(contacts.telegram)}" target="_blank" rel="noopener">Написать в Telegram</a>`:''}
    ${contacts.channel?`<a class="button" href="${e(contacts.channel)}" target="_blank" rel="noopener">Канал в Telegram</a>`:''}</div></section>
    ${org?`<iframe title="Салон оптики на Яндекс Картах" class="map" src="https://yandex.ru/map-widget/v1/?oid=${org}&amp;ol=biz&amp;z=16" loading="lazy"></iframe>`:''}</div>`);
}
function catalog({categories,products}) {
  page('Каталог','Выберите категорию или найдите нужную позицию по названию.',`
    <div class="filters">
      <label class="field">Поиск<input id="search" type="search" placeholder="Например, детские оправы"></label>
      <label class="field">Цена от, ₽<input id="minimum" type="number" min="0" placeholder="0"></label>
      <label class="field">Цена до, ₽<input id="maximum" type="number" min="0" placeholder="Любая"></label>
      <label class="field">Сортировка<select id="order"><option value="">По умолчанию</option><option value="up">Сначала дешевле</option><option value="down">Сначала дороже</option><option value="name">По названию</option></select></label>
    </div>
    <div class="chips" aria-label="Категории каталога">${['',...categories].map(category=>`<button type="button" class="chip" data-category="${e(category)}" aria-pressed="false">${e(category||'Все')}</button>`).join('')}</div>
    <div class="result-meta" role="status"></div><div class="product-grid"></div>`);
  const chosen=new URLSearchParams(location.search).get('category');
  let category=categories.includes(chosen)?chosen:'';
  const search=main.querySelector('#search');
  const min=main.querySelector('#minimum');
  const max=main.querySelector('#maximum');
  const order=main.querySelector('#order');
  const list=main.querySelector('.product-grid');
  function render() {
    if (revealObserver) for (const card of list.querySelectorAll('.product')) revealObserver.unobserve(card);
    const query=search.value.toLocaleLowerCase('ru').trim().split(/\s+/);
    const results=products.filter(p=>{
      const searchable=[p.name,p.category,p.description].join(' ').toLocaleLowerCase('ru');
      return (!category||p.category===category) && query.every(word=>searchable.includes(word))
        && (!min.value || p.price!==null && p.price>=Number(min.value))
        && (!max.value || p.price!==null && p.price<=Number(max.value));
    });
    if(order.value==='name')results.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
    if(['up','down'].includes(order.value))results.sort((a,b)=>{
      if(a.price===null)return b.price===null?0:1;
      if(b.price===null)return -1;
      return order.value==='up'?a.price-b.price:b.price-a.price;
    });
    for(const chip of main.querySelectorAll('.chip'))chip.setAttribute('aria-pressed',chip.dataset.category===category);
    main.querySelector('.result-meta').textContent='Найдено: '+results.length;
    list.innerHTML=results.map(p=>`<article class="product">${photo(p.image,p.name,'loading="lazy"')}<div class="product-copy"><small>${e(p.category)}</small><h2>${e(p.name)}</h2><p class="price">${e(formatPrice(p))}</p><p>${e(p.description)}</p><button class="button" type="button" data-id="${e(p.id)}">Подробнее</button></div></article>`).join('')
      || '<div class="empty"><p>По заданным условиям ничего не найдено.</p><button class="button" type="button" data-reset>Сбросить фильтры</button></div>';
    observeReveal(list);
  }
  for(const field of [search,min,max,order])field.addEventListener('input',render);
  main.querySelector('.chips').addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    category=button.dataset.category;
    history.replaceState(null,'',category?'/catalog?category='+encodeURIComponent(category):'/catalog');
    render();
  });
  list.addEventListener('click',event=>{
    if(event.target.closest('[data-reset]')) {
      category='';
      search.value=min.value=max.value=order.value='';
      history.replaceState(null,'','/catalog');
      render();
      search.focus();
      return;
    }
    const p=products.find(item=>item.id===event.target.closest('[data-id]')?.dataset.id);
    if(p)openDetail(`${photo(p.image,p.name)}<div class="detail-copy"><h2>${e(p.name)}</h2><p class="price">${e(formatPrice(p))}</p><p>${e(p.description)}</p><a href="/contacts" class="button primary">Связаться с салоном</a></div>`,p.name);
  });
  render();
}
function photos({gallery}) {
  if (!gallery.length) {
    page('Фото салона','','<p class="placeholder">Фотографии салона появятся здесь.</p>');
    return;
  }
  page('Фото салона','',`<div class="gallery">${gallery.map((url,i)=>`<button class="photo" type="button" data-index="${i}" aria-label="Увеличить фото: ${e(galleryLabel(url,i))}">${photo(url,galleryLabel(url,i),'loading="lazy"')}</button>`).join('')}</div>`);
  main.querySelector('.gallery').addEventListener('click',event=>{
    const button=event.target.closest('[data-index]');
    if(!button)return;
    const index=Number(button.dataset.index);
    const url=gallery[index];
    const label=galleryLabel(url,index);
    openDetail(photo(url,label),label);
  });
}
function reviews({reviews,contacts}) {
  page('Отзывы','',reviews.length?`<div class="review-grid">${reviews.map(r=>`<article class="review"><h2>${e(r.name)}</h2><p class="stars" aria-label="${r.rating} из 5">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</p><p class="prose">${e(r.text)}</p></article>`).join('')}</div><p></p>${mapLink(contacts)}`:
    `<section class="placeholder"><h2>Отзывы с Яндекс Карт</h2><p>Здесь появятся отзывы о салоне. Их уже можно прочитать в карточке организации.</p>${mapLink(contacts)}</section>`);
}
function about({about, gallery}) {
  page(about.title||'О нас','',`<div class="${gallery.length?'split':''}"><section class="panel"><p class="prose">${e(about.text)}</p><a href="/contacts" class="button primary">Адрес салона</a></section>${gallery[0]?`<div class="photo">${photo(gallery[0],galleryLabel(gallery[0]))}</div>`:''}</div>`);
}
try {
  const response=await fetch('/api/content');
  if(!response.ok)throw Error();
  const data=await response.json();
  document.querySelector('.topline .wrap').innerHTML=`<a class="top-address" href="/contacts">${e(data.contacts.address)}</a><a class="top-hours" href="/contacts#hours">${e(data.contacts.hours.replace(/\s*\n\s*/g,' · '))}</a>${data.contacts.phone?`<a class="top-phone" href="${phoneLink(data.contacts.phone)}">${e(data.contacts.phone)}</a>`:''}`;
  document.querySelector('#footer-contact').textContent=data.contacts.address;
  document.querySelector('#footer-hours').textContent=data.contacts.hours;
  ({'/':home,'/catalog':catalog,'/offers':offersPage,'/photos':photos,'/reviews':reviews,'/contacts':contactsPage,'/about':about}[route]||home)(data);
  if (route==='/contacts' && location.hash==='#hours') document.querySelector('#hours').scrollIntoView();
} catch {
  main.insertAdjacentHTML('beforeend','<p class="empty" role="alert">Данные временно недоступны. Обновите страницу через несколько минут.</p>');
} finally {
  main.removeAttribute('aria-busy');
  observeReveal(main);
}
