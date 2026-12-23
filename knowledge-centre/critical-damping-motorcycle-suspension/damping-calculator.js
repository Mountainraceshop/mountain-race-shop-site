'use strict';
(() => {
const $=id=>document.getElementById('d-'+id);
const groups={
Motocross:[
['65','KTM:65 SX|Husqvarna:TC 65|GASGAS:MC 65|Yamaha:YZ65|Kawasaki:KX65'],
['85','KTM:85 SX|Husqvarna:TC 85|GASGAS:MC 85|Yamaha:YZ85|Kawasaki:KX85|Suzuki:RM85|Honda:CRF150R|TM:MX 85'],
['125','KTM:125 SX|Husqvarna:TC 125|GASGAS:MC 125|Yamaha:YZ125|Fantic:XX 125|TM:MX 125'],
['250','Honda:CRF250R|Yamaha:YZ250F|Yamaha:YZ250|Kawasaki:KX250|Suzuki:RM-Z250|KTM:250 SX|KTM:250 SX-F|Husqvarna:TC 250|Husqvarna:FC 250|GASGAS:MC 250|GASGAS:MC 250F|Triumph:TF250X|Fantic:XXF 250|TM:MX 250|Beta:RX 300|KTM:300 SX'],
['open','Honda:CRF450R|Yamaha:YZ450F|Kawasaki:KX450|Suzuki:RM-Z450|KTM:350 SX-F|KTM:450 SX-F|Husqvarna:FC 350|Husqvarna:FC 450|GASGAS:MC 350F|GASGAS:MC 450F|Triumph:TF450RCEDITION|Beta:RX 450|Fantic:XXF 450|TM:MX 450']],
Enduro:[
['125','KTM:125 EXC|KTM:150 EXC|Husqvarna:TE 150|GASGAS:EC 125|Beta:RR 125|Sherco:125 SE|Fantic:XE 125|TM:EN 125|Yamaha:YZ125X'],
['250','KTM:250 EXC|KTM:250 EXC-F|KTM:300 EXC|Husqvarna:TE 250|Husqvarna:TE 300|Husqvarna:FE 250|GASGAS:EC 250|GASGAS:EC 300|GASGAS:EC 250F|Yamaha:WR250F|Yamaha:YZ250X|Honda:CRF250RX|Kawasaki:KX250X|Beta:RR 200|Beta:RR 250|Beta:RR 300|Beta:Xtrainer 300|Sherco:250 SE|Sherco:300 SE|Sherco:250 SEF|Sherco:300 SEF|Triumph:TF250E|TM:EN 250|TM:EN 300|Fantic:XE 300'],
['open','KTM:350 EXC-F|KTM:450 EXC-F|KTM:500 EXC-F|Husqvarna:FE 350|Husqvarna:FE 450|Husqvarna:FE 501|GASGAS:EC 350F|GASGAS:EC 450F|GASGAS:EC 500F|Yamaha:WR450F|Honda:CRF450RX|Kawasaki:KX450X|Beta:RR 350|Beta:RR 390|Beta:RR 430|Beta:RR 480|Sherco:450 SEF|Sherco:500 SEF|Triumph:TF450E|TM:EN 450|Fantic:XEF 450']]
};
// Class-only assumptions where measured masses and geometry are unavailable.
const presets={'65':[22,24,2.5,34,2.4,30],'85':[27,30,3.1,43,2.55,45],'125':[36,40,4.1,48,2.7,65],'250':[40,45,4.6,54,2.7,80],open:[43,48,5,56,2.7,85]};
const cache=new Map();let models=[],ticket=0;
const fmt=(v,d=0)=>v.toLocaleString('en-AU',{minimumFractionDigits:d,maximumFractionDigits:d});
const rate=v=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=300;
const unique=vs=>[...new Set(vs.filter(rate))];
const key=s=>String(s).toUpperCase().replace(/\s+20\d\d(?:\s*[-–]\s*20\d\d)?$/,'').replace(/[^A-Z0-9]/g,'');
function matches(a,b,make,chart=false){
 const norm=s=>key(s).replace(/^([A-Z]+)(\d+)(.*)$/,'$2$1$3');
 if(norm(a)===norm(b))return true;
 // Kawasaki supplier charts use KXF250/KXF450 for the four-stroke KX250/KX450 family.
 // Restrict alias to chart records and preserve exact year ranges.
 return chart&&make==='Kawasaki'&&[['KXF250','KX250'],['KXF450','KX450']].some(([x,y])=>key(a)===x&&key(b)===y);
}
function modelRecords(db,b,year){
 return {setup:(db.setup?.records||[]).filter(r=>r.values[1]===year&&matches(r.values[0],b.model,b.make)),
 charts:(db.springs?.records||[]).filter(r=>Number.isFinite(r.values[1])&&Number.isFinite(r.values[2])&&year>=r.values[1]&&year<=r.values[2]&&matches(r.values[0],b.model,b.make,true)),headers:db.springs?.headers||[]};
}
function componentRows(data,e){return data.charts.filter(r=>String(r.values[3]).toLowerCase().trim()===(e==='f'?'fork':'shock'));}
function getStock(data,e,fallback){
 // An MXA or other tested setup can differ from actual stock. Prefer explicit stock annotations.
 const index=e==='f'?3:7,notes=e==='f'?19:20;
 const explicit=unique(data.setup.flatMap(r=>[r.values[notes],r.values[e==='f'?30:31]].flatMap(v=>[...String(v||'').matchAll(/(\d+(?:\.\d+)?)\s*N\s*\/\s*mm\s*(?:\(\s*)?stock\b/gi)].map(m=>Number(m[1])))));
 if(explicit.length===1)return {k:explicit[0],label:'Stock',note:'Explicit stock rate in database'};
 if(explicit.length>1)return {k:fallback,label:'Reference (estimate)',note:'Conflicting stock records'};
 const standard=unique(componentRows(data,e).map(r=>r.values[21]));
 const setup=unique(data.setup.map(r=>r.values[index]));
 if(setup.length===1&&standard.length===1&&setup[0]===standard[0])return {k:setup[0],label:'Stock / reference',note:'Setup and supplier standard agree'};
 if(standard.length===1)return {k:standard[0],label:'Standard reference',note:'Published supplier standard; not verified OEM'};
 if(setup.length===1)return {k:setup[0],label:'Recorded reference',note:'Published setup; not verified OEM'};
 return {k:fallback,label:'Reference (estimate)',note:'Stock rate not verified'};
}
function weightBasis(notes){
 if(/not stated|not specified|unknown|unspecified|with\/without|with or without/i.test(notes))return 'unknown';
 if(/(?:without|excluding|no)\s+(?:(?:riding|protective)\s+)?gear|undressed|ungeared/i.test(notes))return 'body';
 if(/(?:with|including|incl\.?|in)\s+(?:(?:full|riding|protective)\s+)*gear|fully\s+(?:geared|equipped)|geared\s+rider/i.test(notes))return 'geared';
 return 'unknown';
}
function chartRate(data,e,body,geared){
 const candidates=[];
 for(const row of componentRows(data,e)){
 const a=row.values,basis=weightBasis(String(a[23]||'')),mass=basis==='body'?body:geared,bands=[];
 for(let i=4;i<=20;i++){const band=String(data.headers[i]||'').match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);if(band&&rate(a[i]))bands.push({low:Number(band[1]),high:Number(band[2]),k:a[i]});}
 const max=Math.max(...bands.map(b=>b.high));
 for(const b of bands)if(mass>=b.low&&(mass<b.high||(mass===b.high&&b.high===max)))candidates.push({...b,basis});
 }
 const ks=unique(candidates.map(x=>x.k));if(ks.length!==1)return null;
 const c=candidates[0];
 return {k:ks[0],note:'Published '+c.low+'–'+c.high+' kg chart'+(c.basis==='unknown'?' · equipped weight assumed':'')};
}
function populate(){
 models=[];$('bike').replaceChildren();
 for(const [cls,list] of groups[$('discipline').value]){
 const g=document.createElement('optgroup');g.label=cls==='open'?'Open class':cls==='85'?'85 cc / 150 mini':cls==='250'?'200–300 cc':cls+' cc class';
 for(const s of list.split('|')){const [make,model]=s.split(':');models.push({make,model,cls});g.append(new Option(make+' '+model,String(models.length-1)));}$('bike').append(g);
 }invalidate();
}
function invalidate(){ticket++;$('results').hidden=true;$('status').textContent='';$('calculate').disabled=false;$('calculate').textContent='Calculate suspension';}
async function calculate(event){
 event.preventDefault();if(!$('form').reportValidity())return;
 const b=models[Number($('bike').value)];if(!b)return;
 const token=++ticket,year=Number($('year').value),body=Number($('rider').value),p=presets[b.cls],gear=b.cls==='65'||b.cls==='85'?5:8,geared=body+gear;
 $('results').hidden=true;$('calculate').disabled=true;$('calculate').textContent='Calculating…';$('status').textContent='';
 let data={setup:[],charts:[],headers:[]},failed=false;
 try{const brand=b.make.toLowerCase();if(!cache.has(brand)){const r=await fetch('../motocross-setup-database/data/'+brand+'.json');if(!r.ok)throw Error('load');cache.set(brand,await r.json());}if(token!==ticket)return;data=modelRecords(cache.get(brand),b,year);}catch(err){if(token!==ticket)return;failed=true;}
 if(token!==ticket)return;
 const air=data.setup.some(r=>{const v=r.values;return (v[14]!==null&&v[14]!==undefined&&v[14]!==''&&v[14]!==0)||/\b(?:air fork|air spring|AER 48|WP AER)\b/i.test(String(v[30]||''));});
 $('title').textContent=b.make+' '+b.model+' '+year+' · '+fmt(body,1).replace(/\.0$/,'')+' kg rider';
 for(const e of ['f','s']){
 const front=e==='f',a=front ? 0.45 : 0.55,m=p[front?0:1]+a*geared,mref=p[front?0:1]+a*p[5],r=front?1.12:p[4],n=front?2:1,z=.5;
 const fallback=front?p[2]-($('discipline').value==='Enduro'?0.2:0):p[3],stock=getStock(data,e,fallback);
 const chart=chartRate(data,e,body,geared);
 const corrected=chart||{k:stock.k*m/mref,note:'Calculated estimate · check sag'};
 const label=x=>fmt(x,front?2:1)+' N/mm';
 $(e+'-stocklabel').textContent=stock.label;$(e+'-stock').textContent=label(stock.k);$(e+'-stocknote').textContent=stock.note;
 $(e+'-corrected').textContent=label(corrected.k);$(e+'-note').textContent=corrected.note;
 // Air forks have no single fixed coil rate; display only an illustrative equivalent total rate.
 let ks=stock.k*n,kc=corrected.k*n;
 if(front&&air){ks=fallback*2;kc=ks*m/mref;$(e+'-stocklabel').textContent='Stock air spring';$(e+'-stock').textContent='Air spring';$(e+'-stocknote').textContent='No fixed coil rate';$(e+'-corrected').textContent='Pressure setup';$(e+'-note').textContent='Graph uses illustrative equivalent rate only';}
 const c=k=>z*2*Math.sqrt(m*k*1000/(r*r))*r*r,cs=c(ks),cc=c(kc),vmax=2,ymax=Math.max(100,Math.ceil(Math.max(cs,cc)*vmax/100)*100);
 graph($(e+'-graph'),vmax,0,ymax,'Shaft velocity (m/s)','Ideal damping force (N)',[{color:'#b91c1c',dash:'9 6',width:4,fn:v=>cs*v},{color:'#075985',width:2.5,fn:v=>cc*v}]);
 }
 $('f-unit').textContent=air?'Air fork graph: illustrative equivalent local rate, not a pressure recommendation.':'Fork rates are per coil spring; damping force is for the pair.';
 $('assumptions').textContent='Assumes '+gear+' kg of gear, estimated bike mass/geometry and damping ratio ζ = 0.5.'+(failed?' Database could not load; all rates use class estimates.':'');
 $('results').hidden=false;$('calculate').disabled=false;$('calculate').textContent='Calculate suspension';
}
function graph(el,xmax,ymin,ymax,xlabel,ylabel,series,point){
 const ns='http://www.w3.org/2000/svg',left=86,right=620,top=20,bottom=282;
 const sx=x=>left+x/xmax*(right-left),sy=y=>bottom-(y-ymin)/(ymax-ymin)*(bottom-top);
 const add=(tag,attr,text)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attr))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;el.append(n);return n;};
 const label=(x,y,text,extra={})=>add('text',{x,y,fill:'#334155','font-size':17,'font-family':'system-ui, sans-serif',...extra},text);
 el.replaceChildren();
 for(let i=0;i<=4;i++){const y=ymin+(ymax-ymin)*i/4;add('line',{x1:left,y1:sy(y),x2:right,y2:sy(y),stroke:'#cbd5e1'});label(left-8,sy(y)+5,Number(y.toPrecision(3)).toLocaleString('en-AU'),{'text-anchor':'end'});}
 for(let i=0;i<=5;i++){const x=xmax*i/5;label(sx(x),bottom+22,Number(x.toPrecision(3)),{'text-anchor':'middle'});}
 add('line',{x1:left,y1:top,x2:left,y2:bottom,stroke:'#334155'});add('line',{x1:left,y1:bottom,x2:right,y2:bottom,stroke:'#334155'});
 if(ymin<0)add('line',{x1:left,y1:sy(0),x2:right,y2:sy(0),stroke:'#64748b','stroke-dasharray':'4 4'});
 label((left+right)/2,327,xlabel,{'text-anchor':'middle'});label(18,(top+bottom)/2,ylabel,{'text-anchor':'middle',transform:'rotate(-90 18 '+(top+bottom)/2+')'});
 for(const s of series){const n=400,points=Array.from({length:n+1},(_,i)=>{const x=i*xmax/n;return (i?'L':'M')+sx(x).toFixed(2)+' '+sy(s.fn(x)).toFixed(2);}).join(' ');add('path',{d:points,fill:'none',stroke:s.color,'stroke-width':s.width||2,'stroke-dasharray':s.dash||''});}
 if(point){add('line',{x1:sx(point.x),y1:sy(point.y),x2:sx(point.x),y2:bottom,stroke:'#075985','stroke-dasharray':'3 3'});add('circle',{cx:sx(point.x),cy:sy(point.y),r:5,fill:'#075985'});}
}

$('discipline').addEventListener('change',populate);
for(const id of ['bike','year'])$(id).addEventListener('change',invalidate);
$('rider').addEventListener('input',invalidate);$('form').addEventListener('submit',calculate);
populate();
})();
