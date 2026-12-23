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
// Illustrative bike-only sprung mass, fork rate per spring, shock rate, local shock ratio, reference equipped rider.
const presets={'65':[22,24,2.5,34,2.4,30],'85':[27,30,3.1,43,2.55,45],'125':[36,40,4.1,48,2.7,65],'250':[40,45,4.6,54,2.7,80],open:[43,48,5,56,2.7,85]};
let models=[],ticket=0,cache=new Map(),active=null,riderEdited=false,stockNotes={f:'',s:''};
const num=id=>Number($(id).value), endings=['f','s'];
const fmt=(v,d=0)=>v.toLocaleString('en-AU',{maximumFractionDigits:d,minimumFractionDigits:d});
const key=s=>String(s).toUpperCase().replace(/\s+20\d\d(?:\s*[-–]\s*20\d\d)?$/,'').replace(/[^A-Z0-9]/g,'');
const matches=(a,b)=>{const norm=s=>key(s).replace(/^([A-Z]+)(\d+)(.*)$/,'$2$1$3');return norm(a)===norm(b)};
const validRate=v=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=300;
const uniqueRates=vs=>[...new Set(vs.filter(validRate))];
function populate(){
 models=[];$('bike').replaceChildren();
 for(const [cls,list] of groups[$('discipline').value]){
 const g=document.createElement('optgroup');g.label=cls==='open'?'Open class':cls==='85'?'85 cc / 150 mini':cls==='250'?'200–300 cc':cls+' cc class';
 for(const s of list.split('|')){const [make,model]=s.split(':');models.push({make,model,cls});g.append(new Option(make+' '+model,String(models.length-1)));}$('bike').append(g);
 }defaults();loadRates();
}
function defaults(){
 ticket++;active=null;$('load').disabled=false;
 const b=models[Number($('bike').value)]||models[0];if(!b)return;
 const p=presets[b.cls];$('fm').value=p[0];$('sm').value=p[1];$('ref').value=p[5];$('share').value=45;
 if(!riderEdited){$('gear').value=b.cls==='65'||b.cls==='85'?5:8;$('rider').value=p[5]-num('gear');}
 $('f-k').value=(p[2]-($('discipline').value==='Enduro' ? 0.2 : 0)).toFixed(1);$('s-k').value=p[3];$('f-r').value=1.12;$('s-r').value=p[4];$('f-n').value=2;$('s-n').value=1;
 for(const e of endings){$(e+'-method').value='auto';$(e+'-manual').value='';stockNotes[e]='Illustrative stock/reference class rate, not verified for this model. Replace with your actual spring rate.';}
 $('source').textContent=b.make+' '+b.model+' — editable class assumptions; model-specific data will be loaded when available.';render();
}
function modelRecords(db,b,year){
 return {setup:(db.setup?.records||[]).filter(r=>r.values[1]===year&&matches(r.values[0],b.model)),
 charts:(db.springs?.records||[]).filter(r=>Number.isFinite(r.values[1])&&Number.isFinite(r.values[2])&&year>=r.values[1]&&year<=r.values[2]&&matches(r.values[0],b.model)),
 headers:db.springs?.headers||[]};
}
function componentRows(e){return (active?.charts||[]).filter(r=>String(r.values[3]).toLowerCase().trim()===(e==='f'?'fork':'shock'));}
function recordedRate(e){
 const setup=uniqueRates((active?.setup||[]).map(r=>r.values[e==='f'?3:7]));
 if(setup.length===1)return {rate:setup[0],note:'Recorded model/year setup rate (MRS database; may be supplier-listed, not necessarily OEM). Verify fitted spring.'};
 if(setup.length>1)return {note:'Conflicting model/year setup rates; no automatic stock/reference value applied. Check model edition and fitted spring.'};
 const std=uniqueRates(componentRows(e).map(r=>r.values[21]));
 if(std.length===1)return {rate:std[0],note:'Published chart-listed standard rate (reference, not confirmed OEM). Verify fitted spring.'};
 return {note:std.length>1?'Conflicting chart-listed standard rates; class estimate retained.':'No unique recorded stock/reference rate; class estimate retained.'};
}
function weightBasis(note){
 if(/(?:without|excluding|no)\s+(?:(?:riding|protective)\s+)?gear|undressed|ungeared/i.test(note))return 'body';
 if(/(?:with|including|incl\.?|in)\s+(?:(?:full|riding|protective)\s+)*gear|fully\s+(?:geared|equipped)|geared\s+rider/i.test(note))return 'geared';
 return 'unknown';
}
function chartRate(e,body,geared,choice){
 const rows=componentRows(e),candidates=[];
 for(const row of rows){
 const a=row.values,notes=String(a[23]||''),basis=weightBasis(notes),used=choice==='auto'?(basis==='unknown'?'geared':basis):choice;
 const mass=used==='body'?body:geared;
 const bands=[];
 for(let i=4;i<=20;i++){const match=String(active.headers[i]||'').match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);if(match&&validRate(a[i]))bands.push({low:Number(match[1]),high:Number(match[2]),rate:a[i]});}
 // Half-open intervals avoid double-counting shared boundaries; final available upper endpoint is included.
 const max=Math.max(...bands.map(b=>b.high));
 for(const b of bands)if(mass>=b.low&&(mass<b.high||(mass===b.high&&b.high===max)))candidates.push({...b,used,mass,basis,status:String(a[22]||'Published weight chart'),notes});
 }
 const rates=uniqueRates(candidates.map(c=>c.rate));
 if(rates.length!==1)return {reason:rates.length>1?'Conflicting chart recommendations for this weight.':'No unique chart recommendation for this model/year/weight.'};
 const c=candidates[0];
 return {rate:rates[0],note:'Published chart: '+c.low+'–'+c.high+' kg band, '+fmt(c.mass,1)+' kg '+(c.used==='body'?'without gear':'with gear')+'. '+(c.basis==='unknown'?'Chart weight basis unstated; selected basis is an assumption. ':c.used!==c.basis?'Warning: selected weight basis overrides the chart basis. ':'')+c.status+'. '+c.notes};
}
async function loadRates(){
 const b=models[Number($('bike').value)];if(!b)return;
 const token=++ticket,year=num('year'),starting=Object.fromEntries(endings.map(e=>[e,$(e+'-k').value]));
 $('load').disabled=true;$('source').textContent='Looking up '+b.make+' '+b.model+' '+year+'…';
 try{
 const brand=b.make.toLowerCase();if(!cache.has(brand)){const r=await fetch('../motocross-setup-database/data/'+brand+'.json');if(!r.ok)throw Error('load');cache.set(brand,await r.json());}
 if(token!==ticket)return;
 active=modelRecords(cache.get(brand),b,year);
 for(const e of endings){const rec=recordedRate(e);if($(e+'-k').value!==starting[e]){stockNotes[e]='Manual stock/reference rate retained.';continue;}
 if(rec.rate!==undefined)$(e+'-k').value=rec.rate;stockNotes[e]=rec.note;}
 $('source').textContent=b.make+' '+b.model+' '+year+' — '+active.setup.length+' exact setup record(s), '+active.charts.length+' exact model/year spring chart record(s). Geometry and bike-only masses remain class estimates until measured.';render();
 }catch(err){if(token===ticket){active=null;$('source').textContent='Database could not be loaded; illustrative and manual inputs remain available.';render();}}
 finally{if(token===ticket)$('load').disabled=false;}
}
function physics(m,k,n,r,z){const kw=k*n*1000/(r*r),w=Math.sqrt(kw/m),crit=2*Math.sqrt(m*kw)*r*r;return {kw,w,crit,c:z*crit};}
function response(t,w,z){
 if(Math.abs(z-1)<1e-7)return (1+w*t)*Math.exp(-w*t);
 if(z<1){const d=Math.sqrt(1-z*z),wd=w*d;return Math.exp(-z*w*t)*(Math.cos(wd*t)+z/d*Math.sin(wd*t));}
 const d=Math.sqrt(z*z-1),a=z+d;return (a*Math.exp(-w*t/a)-Math.exp(-w*t*a)/a)/(2*d);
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
function render(){
 const body=num('rider'),gear=num('gear'),geared=body+gear,share=num('share')/100,ref=num('ref'),v=num('v'),x=num('x'),t=num('t'),mode=$('mode').value;
 const shared=['rider','gear','fm','sm','share','ref','v','x','t'];
 const bad=id=>!$(id).checkValidity()||$(id).value===''||!Number.isFinite(num(id));
 let invalid=shared.some(bad);
 for(const e of endings){
 const id=k=>e+'-'+k,method=$(id('method')).value,manual=method==='manual';$(id('manual')).disabled=!manual;
 $(id('stocknote')).textContent=stockNotes[e];
 const fields=[id('k'),id('n'),id('r'),id('z'),...(manual?[id('manual')]:[])];
 if(shared.some(bad)||fields.some(bad)){
 invalid=true;$(id('note')).textContent='Enter valid inputs for this component.';
 for(const q of ['mass','stock','corrected','delta','oldforce','newforce','oldcrit','newcrit'])$(id(q)).textContent='—';$(id('graph')).replaceChildren();continue;
 }
 const b=num(e==='f'?'fm':'sm'),f=e==='f'?share:1-share,m=b+f*geared,mref=b+f*ref,k=num(id('k')),n=num(id('n')),r=num(id('r')),z=num(id('z'));
 const chart=method==='auto'?chartRate(e,body,geared,$('basis').value):{};
 let corrected,note;
 if(manual){corrected=num(id('manual'));note='Manual rider-corrected rate entered by you.';}
 else if(chart.rate!==undefined){corrected=chart.rate;note=chart.note;}
 else{corrected=k*m/mref;note=(chart.reason?chart.reason+' ':'')+'Calculated estimate: stock/reference rate × loaded/reference sprung mass ('+fmt(m,1)+' / '+fmt(mref,1)+' kg). Assumes unchanged geometry and reference deflection; verify sag and preload.';}
 $(id('note')).textContent=note;
 const orig=physics(m,k,n,r,z),corr=physics(m,corrected,n,r,z),delta=100*(corrected/k-1);
 $(id('mass')).textContent=fmt(m,1)+' kg';$(id('stock')).textContent=fmt(k,2)+' N/mm';$(id('corrected')).textContent=fmt(corrected,2)+' N/mm';$(id('delta')).textContent=(delta>0?'+':'')+fmt(delta,1)+'%';$(id('oldforce')).textContent=fmt(orig.c*v)+' N';$(id('newforce')).textContent=fmt(corr.c*v)+' N';$(id('oldcrit')).textContent=fmt(orig.crit)+' N·s/m';$(id('newcrit')).textContent=fmt(corr.crit)+' N·s/m';
 const lines=[{color:'#b91c1c',dash:'9 6',width:4},{color:'#075985',width:2.5}];
 const el=$(id('graph'));
 if(mode==='response')graph(el,t,-x,x,'Time (s)','Wheel displacement (mm)',[{...lines[0],fn:q=>x*response(q,orig.w,z)},{...lines[1],fn:q=>x*response(q,corr.w,z)}]);
 else{const vmax=Math.max(2,v),ymax=Math.max(100,Math.ceil(Math.max(orig.c,corr.c)*vmax/100)*100);graph(el,vmax,0,ymax,'Shaft velocity (m/s)','Ideal shaft force (N)',[{...lines[0],fn:q=>orig.c*q},{...lines[1],fn:q=>corr.c*q}],{x:v,y:corr.c*v});}
 }
 $('error').textContent=invalid?'Enter valid values in the indicated ranges. Invalid components are not calculated.':'';
}
$('discipline').addEventListener('change',populate);
$('bike').addEventListener('change',()=>{defaults();loadRates();});
$('year').addEventListener('change',()=>{defaults();loadRates();});
$('reset').addEventListener('click',()=>{defaults();loadRates();});$('load').addEventListener('click',loadRates);
for(const k of ['rider','gear','fm','sm','share','ref','v','x','t'])$(k).addEventListener('input',()=>{if(k==='rider'||k==='gear')riderEdited=true;render();});
for(const k of ['basis','mode'])$(k).addEventListener('change',render);
for(const e of endings)for(const k of ['k','n','r','z','manual','method'])$(e+'-'+k).addEventListener(k==='method'?'change':'input',()=>{if(k==='k')stockNotes[e]='Manual stock/reference rate entered; confirm fitted spring.';render();});
populate();
})();
