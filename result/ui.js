const galleries={"hero": [["media/06.webp", "Одяг", "images/06.png"], ["media/05.webp", "Взуття", "images/05.png"], ["media/01.webp", "Каса і вхід", "images/01.png"], ["media/07.webp", "Примірочні", "images/07.png"], ["media/08.webp", "Полиці для взуття", "images/08.png"]], "model": [["media/ya_00.jpg", "Весь поверх", "media/ya_00.jpg"], ["media/ya_02.jpg", "№1 · Каса", "media/ya_02.jpg"], ["media/ya_03.jpg", "№1 · Вхід", "media/ya_03.jpg"], ["media/ya_04.jpg", "№1 · Викладка", "media/ya_04.jpg"], ["media/ya_05.jpg", "№1 · Прохід до взуття", "media/ya_05.jpg"], ["media/ya_06.jpg", "№2 · Рюкзаки", "media/ya_06.jpg"], ["media/ya_07.jpg", "№3 · Кемпінг", "media/ya_07.jpg"], ["media/ya_08.jpg", "№4 · Скелі й гори", "media/ya_08.jpg"], ["media/ya_09.jpg", "№5 · Взуття", "media/ya_09.jpg"], ["media/ya_10.jpg", "№5 · Дзеркало", "media/ya_10.jpg"], ["media/ya_11.jpg", "№6 · Одяг", "media/ya_11.jpg"], ["media/ya_12.jpg", "№6 · До входу", "media/ya_12.jpg"], ["media/ya_13.jpg", "№7 · Примірочні", "media/ya_13.jpg"]], "sign": [["media/A.webp", "Чорний на зеленому", "images/A.png"], ["media/B.webp", "Зелений на графітовому", "images/B.png"]]};
'use strict';
const first=(s,root=document)=>root.querySelector(s), nodes=(s,root=document)=>Array.from(root.querySelectorAll(s));
const menu=first('.menubtn'), links=first('#quick');
function toggleMenu(open){
 links.classList.toggle('visible',open);
 menu.setAttribute('aria-expanded',String(open));
 first('use',menu).setAttribute('href',open?'#ic-close':'#ic-menu');
}
menu.addEventListener('click',()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.classList.contains('visible')){toggleMenu(false);menu.focus()}});
document.addEventListener('focusin',e=>{if(!e.target.closest('.topbar'))toggleMenu(false)});
const light=first('#zoom'), big=first('.lightimg img'), label=first('.lighttop span'), original=first('.lightfoot a');
let current=null;
function updateLight(img,src,title,many){
 big.src=img.src;big.alt=img.alt;label.textContent=title;original.href=src;
 first('.lightimg').classList.toggle('onpaper',src.endsWith('.svg'));
 first('.lightfoot .arrows').hidden=!many;
}
function touches(node,fn){
 let a=null;node.addEventListener('touchstart',e=>{a=e.touches.length===1?e.touches[0]:null},{passive:true});
 node.addEventListener('touchend',e=>{
 if(a&&e.changedTouches.length===1){
 const dx=a.clientX-e.changedTouches[0].clientX,dy=a.clientY-e.changedTouches[0].clientY;
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.8)fn(dx>0?1:-1);
 }a=null},{passive:true});
}
for(const block of nodes('[data-gallery]')){
 const key=block.dataset.gallery, items=galleries[key], img=first('.picture img',block),
 count=first('.count b',block),caption=first('.caption',block),source=first('.fullsize',block), buttons=nodes('[data-choose]',block);
 let index=0;
 function show(n,focus=false){
  index=(n+items.length)%items.length;
  const [url,title,full]=items[index];
  img.src=url;img.alt=title+(key==='model'?' · модель 17.12':' · фотоконцепт v3');
  if(count)count.textContent=String(index+1).padStart(2,'0');
  caption.textContent=title+(key==='sign'?(index?' · макет v1':' · палітра 06.12'):key==='hero'?'  /  Концепт v3':'');
  if(source)source.href=full;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  if(key==='model'&&focus){
   const btn=buttons[index],box=btn.parentElement;
   if(box.scrollWidth>box.clientWidth)box.scrollLeft+=btn.getBoundingClientRect().left-box.getBoundingClientRect().left-(box.clientWidth-btn.offsetWidth)/2;
  }
  if(light.open&&current===move)updateLight(img,full,img.alt,true);
 }
 function move(dir){show(index+dir,true)}
 for(const b of buttons)b.onclick=()=>show(+b.dataset.choose);
 for(const b of nodes('[data-move]',block))b.onclick=()=>move(+b.dataset.move);
 block.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}});
 const picture=first('.picture',block);
 picture.onclick=()=>{current=move;updateLight(img,items[index][2],img.alt,true);light.showModal()};
 touches(picture,move);
 show(0);
}
for(const b of nodes('[data-expand]')){
 if(!b.closest('[data-gallery]'))b.onclick=()=>{const img=first('img',b);current=null;updateLight(img,img.src,img.alt,false);light.showModal()};
}
for(const b of nodes('[data-move]',light))b.onclick=()=>current?.(+b.dataset.move);
touches(first('.lightimg'),d=>current?.(d));
first('.close',light).onclick=()=>light.close();
light.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();current?.(e.key==='ArrowLeft'?-1:1)}});
light.addEventListener('close',()=>{current=null;big.removeAttribute('src')});
const search=first('#search'),area=first('#area'),files=nodes('#files .doc');
const norm=s=>s.toLocaleLowerCase('uk-UA').normalize('NFKC').replace(/[^a-zа-яіїєґ0-9]/gi,'');
function filter(){
 let n=0;
 for(const d of files){
  const txt=norm(d.innerText||d.textContent);
  const ok=(!area.value||area.value===d.dataset.part)&&search.value.trim().split(/\s+/).every(x=>txt.includes(norm(x)));
  d.hidden=!ok;if(ok)n++;
 }
 for(const g of nodes('.shelf'))g.hidden=!first('.doc:not([hidden])',g);
 first('#matches').textContent=n?'Показано '+n+' з '+files.length+' документів':'Збігів немає. Скоротіть запит або виберіть інший розділ.';
}
search.addEventListener('input',filter);area.addEventListener('change',filter);filter();
first('.files-trigger').addEventListener('click',()=>{search.value='';area.value='';filter()});
let timer;
if(/^https?:$/.test(location.protocol)){
 for(const button of nodes('.share')){
  button.hidden=false;button.title='Скопіювати посилання на розділ';
  button.onclick=async()=>{
   const url=new URL(location.href);url.hash=button.dataset.link;url.search='';
   try{await navigator.clipboard.writeText(url.href);const toast=first('#toast');toast.textContent='Посилання на розділ скопійовано';toast.hidden=false;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,2200)}
   catch{window.prompt('Посилання на розділ',url.href)}
  };
 }
}

const initialTarget=location.hash;
if(/^#(?:sections|brand|survey|space|model|workshop|signs|repair|decisions|files)$/.test(initialTarget)){
 let interrupted=false;
 const interrupt=()=>{interrupted=true};
 for(const e of ['wheel','keydown','touchstart','pointerdown'])window.addEventListener(e,interrupt,{once:true,passive:true});
 window.addEventListener('load',async()=>{
  await document.fonts.ready;
  if(!interrupted && location.hash===initialTarget && performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
   document.getElementById(initialTarget.slice(1))?.scrollIntoView({block:'start'});
  }
  for(const e of ['wheel','keydown','touchstart','pointerdown'])window.removeEventListener(e,interrupt);
 },{once:true});
}

const roomButtons=nodes('[data-room]'),roomPanels=nodes('.sheet-pane');
for(const btn of roomButtons){
 btn.setAttribute('aria-controls','room'+btn.dataset.room);
 btn.addEventListener('click',()=>{
  for(const b of roomButtons)b.setAttribute('aria-pressed',String(b===btn));
  for(const sheet of roomPanels)sheet.hidden=sheet.id!=='room'+btn.dataset.room;
 });
}

