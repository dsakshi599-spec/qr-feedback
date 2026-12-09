const db=supabase.createClient(SUPABASE_URL,SUPABASE_KEY),$=id=>document.getElementById(id);
const token=new URLSearchParams(location.search).get('s')||'';let rating=0;
$('cat').innerHTML=CATS.map(c=>`<option>${c}</option>`).join('');
for(let i=1;i<=5;i++){const b=document.createElement('button');b.type='button';b.textContent='★';b.ariaLabel=i+' stars';
  b.onclick=()=>{rating=i;[...$('stars').children].forEach((x,n)=>x.classList.toggle('on',n<i));$('msg').textContent=''};$('stars').append(b)}
db.rpc('qr_shop_name',{p_token:token}).then(({data,error})=>{
  if(error||!data)return $('msg').textContent=error?'Could not connect. Try again.':'This QR code is not active. Ask the shop for the new one.';
  $('shop').textContent=data;$('f').hidden=false;$('msg').textContent=''});
$('f').onsubmit=async e=>{e.preventDefault();if(!rating)return $('msg').textContent='Tap a star to rate.';
  $('go').disabled=true;
  const{error}=await db.rpc('qr_submit',{p_token:token,p_rating:rating,p_category:$('cat').value,p_comment:$('comment').value});
  if(error){$('go').disabled=false;return $('msg').textContent=error.message}
  $('f').hidden=true;$('msg').style.color='var(--ok)';$('msg').textContent='Thank you. Your feedback has reached the shop.'};
