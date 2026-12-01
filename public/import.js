function delimiter(text) {
  let quoted=false;
  for(let i=0;i<text.length;i++) {
    const char=text[i];
    if(char==='"')quoted=!quoted;
    if(!quoted&&[',',';','\t'].includes(char))return char;
    if(!quoted&&char==='\n')break;
  }
  return ';';
}
function rows(text) {
  const separator=delimiter(text);
  let row=[],value='',quoted=false,closed=false;
  const result=[];
  const field=()=>{row.push(value.trim());value='';closed=false;};
  for(let i=0;i<text.length;i++) {
    const char=text[i];
    if(quoted) {
      if(char==='"'&&text[i+1]==='"'){value+='"';i++;}
      else if(char==='"'){quoted=false;closed=true;}
      else value+=char;
      continue;
    }
    if(char===separator)field();
    else if(char==='\n'||char==='\r') {
      if(char==='\r'&&text[i+1]==='\n')i++;
      field();
      if(row.some(Boolean))result.push(row);
      row=[];
    } else if(char==='"'&&!value.trim()&&!closed) {quoted=true;value='';}
    else if(!closed)value+=char;
    else if(char.trim())throw Error('Проверьте кавычки в CSV.');
  }
  if(quoted)throw Error('В CSV осталась незакрытая кавычка.');
  field();
  if(row.some(Boolean))result.push(row);
  return result;
}
const headers={id:'id',название:'name',name:'name',категория:'category',category:'category',цена:'price',price:'price',от:'from',from:'from',описание:'description',description:'description',фото:'image',image:'image'};
export function parseImport(source,fileName) {
  const text=source.replace(/^\ufeff/,'').trim();
  let items;
  if(fileName.toLowerCase().endsWith('.json')) {
    const data=JSON.parse(text);
    items=Array.isArray(data)?data:data?.products;
  } else {
    const [header,...data]=rows(text);
    if(!header)throw Error('Файл пуст.');
    const keys=header.map(value=>headers[value.toLowerCase()]);
    if(!keys.includes('name')||!keys.includes('category'))throw Error('В CSV нужны столбцы «Название» и «Категория».');
    items=data.map((row,index)=>{
      if(row.length!==keys.length)throw Error('Число столбцов не совпадает в строке '+(index+2)+'.');
      return Object.fromEntries(keys.flatMap((key,i)=>key?[[key,row[i]]]:[]));
    });
  }
  if(!Array.isArray(items)||!items.length||items.length>500)throw Error('В файле должно быть от 1 до 500 позиций.');
  return items.map((item,index)=>{
    const price=item?.price===null||item?.price===''||item?.price===undefined?null:Number(String(item.price).replace(/[\s\u00a0]/g,'').replace(',','.'));
    const name=typeof item?.name==='string'?item.name.trim():'';
    const category=typeof item?.category==='string'?item.category.trim():'';
    const id=typeof item?.id==='string'&&item.id.trim()?item.id.trim():crypto.randomUUID();
    const description=typeof item?.description==='string'?item.description:'';
    const image=typeof item?.image==='string'?item.image.trim():'';
    if(!name||name.length>200||!category||category.length>100||!/^[\w-]{1,80}$/.test(id)||
      (price!==null&&(!Number.isFinite(price)||price<0||price>1e9))||description.length>1200||
      image.length>1500||(image&&!/^https:\/\/[^\s]+$/i.test(image)&&!/^\/media\/[a-zA-Z0-9-]+\.(jpg|jpeg|png|webp)$/.test(image))) {
      throw Error('Проверьте название, категорию, цену и ссылку на фото в позиции '+(index+1)+'.');
    }
    return {id,name,category,price,description,image,from:item.from===true||['1','да','true'].includes(String(item.from).toLowerCase())};
  });
}
