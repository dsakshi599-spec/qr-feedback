const CATS=['Product quality','Customer service','Pricing','Cleanliness','Product availability','Other'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const monthKey=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const prevMonth=k=>{const[y,m]=k.split('-').map(Number);return monthKey(new Date(y,m-2,1))};
function stats(rows){
  const s={total:rows.length,avg:0,pos:0,neu:0,neg:0,dist:[0,0,0,0,0],complaints:{},top:null};
  for(const r of rows){
    s.avg+=r.rating;s.dist[r.rating-1]++;
    s[r.rating>=4?'pos':r.rating===3?'neu':'neg']++;
    if(r.rating<=2)s.complaints[r.category]=(s.complaints[r.category]||0)+1;
  }
  if(s.total)s.avg=+(s.avg/s.total).toFixed(2);
  const max=Math.max(0,...Object.values(s.complaints));
  if(max)s.top=Object.keys(s.complaints).filter(k=>s.complaints[k]===max).join(', ');
  return s;
}
const csvCell=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
if(typeof module!=='undefined')module.exports={esc,monthKey,prevMonth,stats,csvCell};
