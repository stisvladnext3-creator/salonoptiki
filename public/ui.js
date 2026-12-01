export const escape = value => String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const formatPrice = ({price,from}) => price===null ? 'Цена по запросу' : (from?'от ':'')+new Intl.NumberFormat('ru-RU').format(price)+' ₽';
export const photo = (url,alt,attrs='') => url ? `<img src="${escape(url)}" alt="${escape(alt)}" ${attrs}>` : '';
