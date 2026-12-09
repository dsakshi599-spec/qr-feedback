const db=supabase.createClient(SUPABASE_URL,SUPABASE_KEY),$=id=>document.getElementById(id);
let shop,all=[],user,qr;
const say=t=>$('msg').textContent=t;
function tab(t){for(const s of['over','list','qr','prof'])$(s).hidden=s!==t}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>tab(b.dataset.t));
const bars=(items,max)=>items.map(([k,v])=>`<div class="bar"><span>${esc(k)}</span><span><i style="width:${max?v/max*100:0}%"></i></span><b>${v}</b></div>`).join('')||'<p>No complaints this month.</p>';
function overview(){
  const m=$('month').value||monthKey(Date.now()),of=k=>stats(all.filter(r=>monthKey(r.created_at)===k)),s=of(m),p=of(prevMonth(m));
  const diff=s.total&&p.total?(s.avg-p.avg).toFixed(2):null;
  const open=all.filter(r=>r.rating<=2&&r.status!=='Resolved').length,pc=n=>s.total?Math.round(n/s.total*100)+'%':'0%';
  $('kpis').innerHTML=[['Responses',s.total],['Average rating',s.total?s.avg+' / 5':'–'],['Vs last month',diff===null?'–':(diff>0?'▲ +':diff<0?'▼ ':'')+diff],['Positive',pc(s.pos)],['Neutral',pc(s.neu)],['Negative',pc(s.neg)],['Top complaint',s.top||'None'],['Unresolved low ratings (all time)',open]]
    .map(([k,v])=>`<div class="box">${k}<strong style="${String(v).length>10?'font-size:1.2rem':''}">${esc(v)}</strong></div>`).join('');
  $('dist').innerHTML=bars([5,4,3,2,1].map(n=>[n+' ★',s.dist[n-1]]),s.total);
  const c=Object.entries(s.complaints).sort((a,b)=>b[1]-a[1]);$('comp').innerHTML=bars(c,c[0]?.[1]);
}
const filtered=()=>all.filter(r=>{const d=new Date(r.created_at).toLocaleDateString('en-CA');
  return(!$('fr').value||r.rating==$('fr').value)&&(!$('fc').value||r.category===$('fc').value)&&(!$('from').value||d>=$('from').value)&&(!$('to').value||d<=$('to').value)&&(r.comment||'').toLowerCase().includes($('q').value.toLowerCase())});
function list(){
  $('rows').innerHTML=filtered().map(r=>`<tr class="${r.rating<=2?'low':''}"><td>${new Date(r.created_at).toLocaleDateString('en-IN')}</td><td>${r.rating} ★</td><td>${esc(r.category)}</td><td>${esc(r.comment)}</td><td><select data-id="${esc(r.id)}">${['Pending','In progress','Resolved'].map(x=>`<option${x===r.status?' selected':''}>${x}</option>`).join('')}</select></td></tr>`).join('')||'<tr><td colspan="5">No feedback matches. Display your QR card to collect responses.</td></tr>';
}
$('rows').onchange=async e=>{const{id}=e.target.dataset,status=e.target.value;const{error}=await db.from('qr_feedback').update({status}).eq('id',id);
  if(error)say(error.message);else all.find(r=>String(r.id)===id).status=status;list();overview()};
function showShop(){
  $('title').textContent=$('qname').textContent=shop.shop_name;
  for(const k of['shop_name','owner_name','phone','category','address'])$('pf')[k].value=shop[k]||'';
  const url=new URL('feedback.html?s='+shop.token,location.href).href;
  $('link').href=$('link').textContent=url;
  qr=qrcode(0,'M');qr.addData(url);qr.make();$('code').innerHTML=qr.createSvgTag({cellSize:6,margin:24,scalable:true});
}
async function load(){
  const rows=[];
  for(let i=0;;i+=1000){const{data,error}=await db.from('qr_feedback').select('*').eq('shop_id',shop.id).order('created_at',{ascending:false}).order('id').range(i,i+999);
    if(error)return say(error.message);rows.push(...data);if(data.length<1000)break}
  all=rows;overview();list();
}
$('pf').onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData($('pf')));
  const q=shop?db.from('qr_shops').update(v).eq('id',shop.id):db.from('qr_shops').insert({...v,owner_id:user.id});
  const{data,error}=await q.select().single();if(error)return say(error.message);shop=data;showShop();say('Changes saved.');load()};
$('regen').onclick=async()=>{if(!confirm('Printed QR cards will stop working. Replace?'))return;
  const token=(crypto.randomUUID()).replace(/-/g,'');const{data,error}=await db.from('qr_shops').update({token}).eq('id',shop.id).select().single();
  if(error)return say(error.message);shop=data;showShop()};
$('dl').onclick=()=>{const n=qr.getModuleCount(),z=12,c=document.createElement('canvas');c.width=c.height=(n+8)*z;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(qr.isDark(r,k))x.fillRect((k+4)*z,(r+4)*z,z,z);
  const a=document.createElement('a');a.href=c.toDataURL();a.download='feedback-qr.png';a.click()};
$('csv').onclick=()=>{const t=[['Date','Rating','Topic','Comment','Status'],...filtered().map(r=>[r.created_at,r.rating,r.category,r.comment,r.status])].map(r=>r.map(csvCell).join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+t],{type:'text/csv'}));a.download='feedback.csv';a.click()};
$('print').onclick=$('pdf').onclick=()=>print();
$('fc').innerHTML='<option value="">All topics</option>'+CATS.map(c=>`<option>${c}</option>`).join('');
for(const i of['fr','fc','from','to','q'])$(i).oninput=list;
$('month').value=monthKey(Date.now());$('month').onchange=overview;
$('out').onclick=async()=>{await db.auth.signOut();location.href='index.html'};
(async()=>{const{data:{session}}=await db.auth.getSession();if(!session)return location.replace('index.html');
  user=session.user;const{data,error}=await db.from('qr_shops').select('*').eq('owner_id',user.id).maybeSingle();
  if(error)return say(error.message);if(!data){tab('prof');return say('Save your shop details to get a QR code.')}
  shop=data;showShop();await load();setInterval(load,30000)})();
