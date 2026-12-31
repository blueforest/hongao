(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),root=document.body.dataset.root;
const db=new Map((window.models||[]).map(p=>[p.id,p]));
const read=k=>{try{return JSON.parse(localStorage.getItem('hongao-'+k))||{}}catch{return {}}};
let quote=read('quote'),cmp=read('compare'),timer;
const tell=text=>{clearTimeout(timer);$('#status').textContent=text;timer=setTimeout(()=>$('#status').textContent='',2800)};
const clean=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const go=p=>root+'products/'+p.id+'/index.html';
const summary=p=>'<a class="summary" href="'+go(p)+'"><img src="'+root+p.img+'" alt=""><span>'+clean(p.k)+'<small>'+p.n+'</small></span></a>';
const valid=o=>Object.keys(o).filter(id=>db.has(id));
function draw(){
 $('#qty').textContent=Object.keys(quote).length;
 all('[data-add]').forEach(el=>{let ok=!!quote[el.dataset.add];el.textContent=ok?'View quote →':el.classList.contains('btn')?'+ Add to quote':'+ Quote'});
 all('[data-compare]').forEach(el=>{let ok=!!cmp[el.dataset.compare];el.setAttribute('aria-pressed',ok);el.textContent=ok?'✓ Comparing':'+ Compare'});
 $('.dock').hidden=!Object.keys(cmp).length||!!$('#comparison');
 $('.dock b').textContent=Object.keys(cmp).length;
 if($('#comparison')){
  let products=valid(cmp).map(k=>db.get(k)),keys=[...new Set(products.flatMap(p=>Object.keys(p.s)))];
  $('#comparison').innerHTML=(products.length?'<div class="scroll"><table><thead><tr><th>Model</th>'+products.map(p=>'<td>'+summary(p)+'<button data-remove="'+p.id+'">Remove</button></td>').join('')+'</tr></thead><tbody>'+['Type',...keys].map(k=>'<tr><th>'+k+'</th>'+products.map(p=>'<td>'+clean(k==='Type'?p.n:p.s[k]||'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>Use “+ Compare” on a product to add it here.</p>')+'<a class="btn" href="'+root+'products/index.html">Browse products →</a>';
 }
 if($('#basket'))$('#basket').innerHTML=(valid(quote).map(id=>'<div class="line">'+summary(db.get(id))+'<label>Qty <input type="number" data-qty="'+id+'" min="1" max="999999" step="1" value="'+(Number(quote[id])||1)+'"></label><button data-delete="'+id+'">Remove</button></div>').join('')||'<p>Add products from the catalog or describe your requirements below.</p>')+'<a class="more" href="'+root+'products/index.html">+ Browse products</a>';
}
function store(){
 try{localStorage.setItem('hongao-quote',JSON.stringify(quote));localStorage.setItem('hongao-compare',JSON.stringify(cmp))}
 catch{tell('Enable browser storage to keep your selection.')}
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);tell('Copied to clipboard')}
 catch{prompt('Copy this text',text)}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 let {compare,remove,add,delete:del,copy:txt}=b.dataset;
 if(txt){copy(txt);return}
 if(compare){
  if(cmp[compare])delete cmp[compare];
  else if(Object.keys(cmp).length>=4)return tell('Remove a model to compare another. Maximum: 4.');
  else cmp[compare]=1
 }else if(remove)delete cmp[remove];
 else if(b.id==='clearCompare')cmp={};
 else if(del)delete quote[del];
 else if(add){
  if(quote[add]){location.href=root+'quote/index.html';return}
  quote[add]=1;tell('Added to your quote list')
 }else return;
 store();draw()
});
window.addEventListener('pageshow',()=>{quote=read('quote');cmp=read('compare');draw()});
window.addEventListener('storage',()=>{quote=read('quote');cmp=read('compare');draw()});
$('.mobile').onclick=()=>{$('.mobile').setAttribute('aria-expanded',$('#nav').classList.toggle('open'))};
if($('#zoom')){
 let dialog=$('#zoom'),image=$('.mainpic img');
 all('.thumbrow button').forEach(b=>b.onclick=()=>{
  image.src=b.querySelector('img').src;all('.thumbrow button').forEach(t=>t.setAttribute('aria-pressed',t===b))
 });
 $('.mainpic').onclick=()=>{dialog.querySelector('img')?.remove();dialog.append(image.cloneNode());dialog.showModal()};
 dialog.onclick=e=>{if(e.target.tagName!=='IMG')dialog.close()}
}
if($('#finder')){
 let tiles=all('#finder .card'),data=tiles.map(c=>db.get(c.dataset.id));
 let url=new URL(location.href),q=url.searchParams,pg=Math.max(1,Number(q.get('page'))||1),size=24;
 const options=values=>[...new Set(values)].sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(v=>'<option>'+clean(v)+'</option>').join('');
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 $('#kind').innerHTML+=options(data.map(p=>p.n));$('#kind').hidden=$('#kind').length<3;
 $('#find').value=q.get('q')||'';$('#kind').value=q.get('type')||'';$('#sort').value=q.get('sort')||'';
 function facets(){
  let pool=data.filter(p=>!$('#kind').value||p.n===$('#kind').value);
  $('#facets').innerHTML='';
  for(let key of ['Fiber count','Protection','Seal','Rack height','Mounting','Material','Connector','Fiber mode','Polish','Format','Cable diameter','Split ratio','Tensile strength','Length']){
   let values=pool.map(p=>p.s[key]).filter(Boolean);
   if(new Set(values).size<2||values.length<pool.length*.08)continue;
   let el=document.createElement('select');el.dataset.key=key;el.setAttribute('aria-label',key);
   el.innerHTML='<option value="">'+key+'</option>'+options(values);el.value=q.get(key)||'';$('#facets').append(el)
  }
 }
 function view(){
  let list=q.get('view')==='list';$('#finder .cards').classList.toggle('list',list);$('#view').textContent=list?'Grid view':'List view'
 }
 function render(move=false){
  let f=$('#find').value.trim(),sort=$('#sort').value,type=$('#kind').value,fields=all('#facets select');
  let filtered=tiles.filter(c=>{
   c.hidden=true;let p=db.get(c.dataset.id);
   return (!type||type===p.n)&&fields.every(el=>!el.value||p.s[el.dataset.key]===el.value)&&f.split(/\s+/).every(word=>norm([p.k,p.n,...Object.values(p.s)].join(' ')).includes(norm(word)))
  });
  let pages=Math.ceil(filtered.length/size);pg=Math.min(Math.max(pg,1),pages||1);
  if(sort)filtered.sort((a,b)=>db.get(a.dataset.id).k.localeCompare(db.get(b.dataset.id).k,'en',{numeric:true})*(sort==='az'?1:-1));
  filtered.slice((pg-1)*size,pg*size).forEach(c=>{c.hidden=false;$('#finder .cards').append(c)});
  $('#empty').hidden=!!filtered.length;$('#count').textContent=filtered.length+' result'+(filtered.length===1?'':'s');
  let nav=$('.pagination');nav.replaceChildren();
  if(pages>1)for(let i=1;i<=pages;i++){
   if(i!==1&&i!==pages&&Math.abs(i-pg)>2){if(Math.abs(i-pg)===3)nav.append('…');continue}
   let b=document.createElement('button');b.textContent=i;b.setAttribute('aria-label','Page '+i);if(pg===i)b.setAttribute('aria-current','page');b.onclick=()=>{pg=i;render(true)};nav.append(b)
  }
  let viewMode=q.get('view');url.search='';q=url.searchParams;
  for(let [k,v] of [['q',f],['type',type],['sort',sort],['page',pg>1?pg:''],['view',viewMode],...fields.map(el=>[el.dataset.key,el.value])])if(v)q.set(k,v);
  try{history.replaceState(null,'',url)}catch{}
  if(move)$('#finder').scrollIntoView({block:'start'})
 }
 $('#find').oninput=()=>{pg=1;render()};
 $('#finder').onchange=e=>{if(e.target.tagName!=='SELECT')return;pg=1;if(e.target.id==='kind'){url.search='';facets()}render()};
 $('#reset').onclick=()=>{pg=1;url.search='';$('#find').value=$('#sort').value=$('#kind').value='';facets();view();render()};
 $('#view').onclick=()=>{q.set('view',q.get('view')==='list'?'':'list');view();render()};
 facets();view();render();
}
if($('#request')){
 $('#basket').oninput=e=>{if(e.target.dataset.qty&&e.target.value&&e.target.validity.valid){quote[e.target.dataset.qty]=Number(e.target.value);store()}};
 $('#basket').onchange=e=>{if(e.target.dataset.qty)e.target.value=quote[e.target.dataset.qty]};
 function request(){
  const data=new FormData($('#request'));
  let lines=valid(quote).map(k=>db.get(k).k+' × '+quote[k]);
  if(!lines.length&&!data.get('notes').trim()){$('#notice').textContent='Add a product or enter project requirements.';return ''}
  $('#notice').textContent='';
  return ['Hello HONGAO, please send a quotation.',...lines,...['company','country','notes'].map(key=>data.get(key).trim())].filter(Boolean).join('\n')
 }
 $('#request').onsubmit=e=>{e.preventDefault();let msg=request();if(!msg)return;let link='https://wa.me/8613719371055?text='+encodeURIComponent(msg);if(link.length>1900){copy(msg);$('#notice').textContent='Long request: paste the copied text in WhatsApp using Open chat below.'}else location.href=link};
 $('#save').onclick=()=>{let msg=request();if(!msg)return;let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([msg],{type:'text/plain;charset=utf-8'}));a.download='HONGAO-quote-request.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
 $('#copy').onclick=()=>{let msg=request();if(msg)copy(msg)}
}
draw()
})();
