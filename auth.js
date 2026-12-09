const db=supabase.createClient(SUPABASE_URL,SUPABASE_KEY),$=id=>document.getElementById(id),f=$('f');
let reg=false;
function mode(r){reg=r;$('reg').hidden=!r;for(const e of $('reg').querySelectorAll('input,textarea'))e.required=r;
  $('go').textContent=r?'Register shop':'Log in';$('tUp').className=r?'':'alt';$('tIn').className=r?'alt':'';$('msg').textContent=''}
$('tIn').onclick=()=>mode(false);$('tUp').onclick=()=>mode(true);
f.onsubmit=async e=>{e.preventDefault();$('go').disabled=true;
  const{email,password,...shop}=Object.fromEntries(new FormData(f));
  const{data,error}=reg?await db.auth.signUp({email,password,options:{data:shop,emailRedirectTo:location.origin+'/dashboard.html'}}):await db.auth.signInWithPassword({email,password});
  $('go').disabled=false;
  if(error)$('msg').textContent=error.message;else if(data.session)location.href='dashboard.html';else $('msg').textContent='Check your email to confirm, then log in.'};
$('forgot').onclick=async()=>{const email=f.email.value;if(!email)return $('msg').textContent='Enter your email first.';
  const{error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/index.html'});$('msg').textContent=error?error.message:'Reset link sent.'};
db.auth.onAuthStateChange(async ev=>{if(ev==='PASSWORD_RECOVERY'){const password=prompt('New password (8+ characters)');if(password)setTimeout(async()=>{const{error}=await db.auth.updateUser({password});$('msg').textContent=error?error.message:'Password changed.'})}});

db.auth.getSession().then(({data})=>{if(data.session&&!location.hash.includes('type=recovery'))location.replace('dashboard.html')});
