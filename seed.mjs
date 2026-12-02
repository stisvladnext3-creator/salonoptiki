export const categories = ['Оправа для очков', 'Контактные линзы', 'Линзы для очков', 'Очки для компьютера', 'Солнцезащитные очки'];
export const defaultHours = 'Ежедневно, 11:00–20:00';
export const initial = {
  products: [
    {id:'optical-lenses', name:'Линзы для очков', category:categories[2], price:800, from:true, description:'Тонкие, фотохромные линзы и линзы для астигматизма. Подбор по рецепту.', image:'/media/lenses.webp'},
    {id:'computer-glasses', name:'Очки для компьютера', category:categories[3], price:6000, from:true, description:'Очки для работы за компьютером под заказ.', image:'/media/computer.webp'},
    {id:'sunglasses', name:'Солнцезащитные очки', category:categories[4], price:3000, from:true, description:'В салоне есть модели с защитой от UVA/UVB, поляризацией и градиентными линзами.', image:'/media/sunglasses.webp'},
    {id:'children-frames', name:'Детские оправы', category:categories[0], price:1500, from:true, description:'Лёгкие и удобные оправы для детей.', image:'/media/frames.webp'},
    {id:'contact-lenses', name:'Контактные линзы', category:categories[1], price:null, from:false, description:'Уточните наличие и стоимость в салоне.', image:'/media/contacts.webp'}
  ],
  categories,
  contacts:{address:'Москва, улица Маршала Тухачевского, 37/21', phone:'+7 985 267-37-37', hours:defaultHours, telegram:'https://t.me/optika_mt37', channel:'https://t.me/optikamt37', map:'https://yandex.ru/maps/org/203456653505'},
  about:{title:'Салон оптики на Маршала Тухачевского', text:'У нас можно подобрать оправу, заказать линзы по рецепту и выбрать солнцезащитные очки. В салоне также есть контактные линзы и доступен ремонт очков.'},
  reviews:[],
  offers:[],
  gallery:['/media/salon-5.jpg','/media/salon-1.jpg','/media/salon-3.jpg','/media/salon-4.jpg']
};
