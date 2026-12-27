'use strict';
(() => {
const $=id=>document.getElementById(id);
const groups={
Motocross:[
['65','KTM:65 SX|Husqvarna:TC 65|GASGAS:MC 65|Yamaha:YZ65|Kawasaki:KX65'],
['85','KTM:85 SX|Husqvarna:TC 85|GASGAS:MC 85|Yamaha:YZ85|Kawasaki:KX85|Kawasaki:KX85L|Yamaha:YZ85LW|Suzuki:RM85|Honda:CRF150R|Honda:CRF150RB|TM:MX 85'],
['125','KTM:125 SX|Husqvarna:TC 125|GASGAS:MC 125|Yamaha:YZ125|Fantic:XX 125|TM:MX 125'],
['250','Honda:CRF250R|Yamaha:YZ250F|Yamaha:YZ250|Kawasaki:KX250|Suzuki:RM-Z250|KTM:250 SX|KTM:250 SX-F|Husqvarna:TC 250|Husqvarna:FC 250|GASGAS:MC 250|GASGAS:MC 250F|Triumph:TF250X|Fantic:XXF 250|TM:MX 250|Beta:RX 300|KTM:300 SX'],
['open','Honda:CRF450R|Yamaha:YZ450F|Kawasaki:KX450|Suzuki:RM-Z450|KTM:350 SX-F|KTM:450 SX-F|Husqvarna:FC 350|Husqvarna:FC 450|GASGAS:MC 350F|GASGAS:MC 450F|Triumph:TF450RCEDITION|Beta:RX 450|Fantic:XXF 450|TM:MX 450']],
Enduro:[
['125','KTM:125 EXC|KTM:150 EXC|Husqvarna:TE 150|GASGAS:EC 125|Beta:RR 125|Sherco:125 SE|Fantic:XE 125|TM:EN 125|Yamaha:YZ125X'],
['250','KTM:250 EXC|KTM:250 EXC-F|KTM:300 EXC|Husqvarna:TE 250|Husqvarna:TE 300|Husqvarna:FE 250|GASGAS:EC 250|GASGAS:EC 300|GASGAS:EC 250F|Yamaha:WR250F|Yamaha:YZ250X|Honda:CRF250RX|Kawasaki:KX250X|Beta:RR 200|Beta:RR 250|Beta:RR 300|Beta:Xtrainer 300|Sherco:250 SE|Sherco:300 SE|Sherco:250 SEF|Sherco:300 SEF|Triumph:TF250E|TM:EN 250|TM:EN 300|Fantic:XE 300'],
['open','KTM:350 EXC-F|KTM:450 EXC-F|KTM:500 EXC-F|Husqvarna:FE 350|Husqvarna:FE 450|Husqvarna:FE 501|GASGAS:EC 350F|GASGAS:EC 450F|GASGAS:EC 500F|Yamaha:WR450F|Honda:CRF450RX|Kawasaki:KX450X|Beta:RR 350|Beta:RR 390|Beta:RR 430|Beta:RR 480|Sherco:450 SEF|Sherco:500 SEF|Triumph:TF450E|TM:EN 450|Fantic:XEF 450']]
};

const presets={'65':[22,24,30],'85':[27,30,40],'125':[36,40,60],'250':[40,45,75],open:[43,48,80]};
const cache=new Map(),bikes=[];let active=null,token=0;
const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<300;
const unique=values=>[...new Set(values.filter(numeric))];
const name=s=>String(s||'').toUpperCase().replace(/\s+20\d\d(?:\s*[-–]\s*20\d\d)?$/,'').replace(/[^A-Z0-9]/g,'');
const norm=s=>name(s).replace(/^([A-Z]+)(\d+)(.*)$/,'$2$1$3');
function match(a,b,make,chart){return norm(a)===norm(b)||(chart&&make==='Kawasaki'&&[['KXF250','KX250'],['KXF450','KX450']].some(([x,y])=>name(a)===x&&name(b)===y));}
function rateInfo(data,end){
 const f=end==='f', rows=data.setup, charts=data.charts.filter(r=>String(r.values[3]).toLowerCase().trim()===(f?'fork':'shock'));
 const explicit=unique(rows.flatMap(r=>[r.values[f?19:20],r.values[f?30:31]].flatMap(v=>[...String(v||'').matchAll(/(\d+(?:\.\d+)?)\s*N\s*\/\s*mm\s*(?:\(\s*)?stock\b/gi)].map(m=>Number(m[1])))));
 const oem=unique(rows.filter(r=>/OEM standard|owner manual|OEM rider-weight|factory standard|factory specification/i.test(String(r.values[f?30:31]||'')+' '+String(r.values[32]||''))&&!/supplier|MXA|tested setup/i.test(String(r.values[f?30:31]||''))).map(r=>r.values[f?3:7]));
 const stock=unique([...explicit,...oem]);
 if(stock.length===1)return {k:stock[0],note:'Factory rate recorded in MRS database; verify model and market.'};
 if(stock.length>1)return {note:'Conflicting factory records — check owner manual.'};
 const standard=unique(charts.map(r=>r.values[21]));
 if(standard.length===1)return {k:standard[0],note:'Published supplier standard reference; OEM rate not confirmed.'};
 if(standard.length>1)return {note:'Conflicting supplier standards — check owner manual.'};
 const recorded=unique(rows.map(r=>r.values[f?3:7]));
 if(recorded.length===1)return {k:recorded[0],note:'Recorded setup reference; may differ from OEM stock.'};
 return {note:'No unambiguous original/reference rate stored for this year.'};
}
function ratio(mass,share,before,after){return (mass+share*after)/(mass+share*before);}
const format=(v,d)=>v.toFixed(d)+' N/mm';
function draw(){
 const before=Number($('before').value),after=Number($('current').value);
 $('weight').textContent=after;
 if(!active||!$('before').checkValidity()||!Number.isFinite(before)||before<15){$('summary').textContent='Enter a valid previous rider weight to compare.';for(const e of ['f','s']){$(e+'-new').textContent='—';$(e+'-damp').textContent='';$(e+'-oldbar').style.width='0';$(e+'-newbar').style.width='0';}return;}
 const {b,data,air}=active,p=presets[b.cls],changes=[];
 for(const e of ['f','s']){
  const front=e==='f',r=ratio(p[front?0:1],front?.45:.55,before,after),manual=$('custom-'+e),info=manual.value&&manual.checkValidity()?{k:Number(manual.value),note:'Actual fitted rate entered by rider.'}:rateInfo(data,e),pct=(r-1)*100;
  const direction=(pct>=0?'+':'')+pct.toFixed(1)+'%';
  if(front&&air){$('f-stock').textContent='Air spring';$('f-note').textContent='No fixed coil spring rate. Use the model-specific air pressure chart.';$('f-new').textContent='Pressure assessment';$('f-damp').textContent='No numeric air-fork recommendation generated.';$('f-oldbar').style.width='0';$('f-newbar').style.width='0';continue;}
  $(e+'-stock').textContent=info.k?format(info.k,front?2:1):'Not listed';$(e+'-note').textContent=info.note;
  $(e+'-new').textContent=info.k?format(info.k*r,front?2:1):'—';
  $(e+'-damp').textContent='Estimated relative support and ideal damping coefficient: '+direction+'.';
  $(e+'-oldbar').style.width=info.k?(100/Math.max(1,r))+'%':'0';
  $(e+'-newbar').style.width=info.k?(100*r/Math.max(1,r))+'%':'0';
  changes.push((front?'fork ':'shock ')+direction);
 }
 $('summary').textContent=after===before?'No rider weight change. Check sag and confirm the original setup is correct.':(after>before?'Rider growth: +':'Rider weight change: ')+(after-before)+' kg. '+(changes.length?'Estimated support and ideal damping change: '+changes.join(' / ')+'.':'')+' Check sag and actual springs before changing hardware.';
 $('sms').href='sms:+61420947505';
}
async function load(){
 const b=bikes[Number($('bike').value)],year=Number($('year').value),id=++token;active=null;
 $('status').textContent='Loading '+b.make+' '+b.model+' '+year+'…';
 for(const e of ['f','s']){for(const field of ['stock','new'])$(e+'-'+field).textContent='—';$(e+'-note').textContent='';$(e+'-damp').textContent='';$(e+'-oldbar').style.width='0';$(e+'-newbar').style.width='0';}
 $('summary').textContent='Loading motorcycle records…';
 let db={},failed=false;
 try{const brand=b.make.toLowerCase();if(!cache.has(brand)){const r=await fetch('../motocross-setup-database/data/'+brand+'.json');if(!r.ok)throw Error('data unavailable');cache.set(brand,await r.json());}db=cache.get(brand);}catch(e){failed=true;}
 if(id!==token)return;
 const data={setup:(db.setup?.records||[]).filter(r=>r.values[1]===year&&match(r.values[0],b.model,b.make,false)),charts:(db.springs?.records||[]).filter(r=>year>=r.values[1]&&year<=r.values[2]&&match(r.values[0],b.model,b.make,true))};
 const air=data.setup.some(r=>Number(r.values[14])>0||/air pressure|air fork|AER|air spring/i.test(String(r.values[14]||'')+' '+String(r.values[30]||'')))||data.charts.some(r=>/air fork|air spring|WP AER/i.test(String(r.values[23]||'')));
 active={b,data,air};
 $('status').textContent=failed?'Database unavailable — showing relative estimates only.':b.make+' '+b.model+' '+year+' · '+(data.setup.length||data.charts.length?'Mountain Race Shop setup database':'No matching source record — showing relative estimates only.');
 draw();
}
for(const [discipline,classes] of Object.entries(groups)){for(const [cls,list] of classes){const group=document.createElement('optgroup');group.label=discipline+' · '+(cls==='open'?'Open class':cls+' cc class');for(const s of list.split('|')){const [make,model]=s.split(':');bikes.push({make,model,cls});group.append(new Option(make+' '+model,String(bikes.length-1)));}$('bike').append(group);}}
for(let y=2027;y>=2000;y--)$('year').append(new Option(String(y),String(y)));
$('bike').value=String(bikes.findIndex(b=>b.make==='Yamaha'&&b.model==='YZ85'));$('year').value='2025';
$('bike').addEventListener('change',()=>{const b=bikes[Number($('bike').value)],base=presets[b.cls][2];$('custom-f').value='';$('custom-s').value='';$('before').value=base;$('current').value=Math.min(150,base+8);load();});
$('year').addEventListener('change',()=>{$('custom-f').value='';$('custom-s').value='';load();});for(const e of ['f','s'])$('custom-'+e).addEventListener('input',draw);$('before').addEventListener('input',draw);$('current').addEventListener('input',draw);load();
})();