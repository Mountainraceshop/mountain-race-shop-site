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
// Educational class assumptions: front mass, rear mass, fork rate per spring, shock rate, shock ratio.
const presets={'65':[19,23,2.5,34,2.4],'85':[25,32,3.1,43,2.55],'125':[42,51,4.1,48,2.7],'250':[55,65,4.6,54,2.7],open:[60,72,5,56,2.7]};
let models=[],ticket=0, cache=new Map();
function populate(){
 models=[];$('bike').replaceChildren();
 for(const [cls,list] of groups[$('discipline').value]){
 const g=document.createElement('optgroup');g.label=cls==='open'?'Open class':cls==='85'?'85 cc / 150 mini':cls==='250'?'200–300 cc':cls+' cc class';
 for(const s of list.split('|')){const [make,model]=s.split(':');models.push({make,model,cls});g.append(new Option(make+' '+model,String(models.length-1)));}
 $('bike').append(g);
 }defaults();
}
function defaults(){
 ticket++;$('load').disabled=false;
 const b=models[Number($('bike').value)]||models[0];if(!b)return;
 const p=presets[b.cls],fork=$('end').value==='fork',enduro=$('discipline').value==='Enduro';
 $('m').value=p[fork?0:1];$('k').value=(p[fork?2:3]-(enduro && fork ? 0.2 : 0)).toFixed(1);
 $('n').value=fork?2:1;$('r').value=fork?1.12:p[4];
 $('source').textContent=b.make+' '+b.model+' — illustrative class example only; spring count, effective mass, rate and motion ratio are not verified for this motorcycle. Use measured values or look up the recorded rate.';
 render();
}
const key=s=>String(s).toUpperCase().replace(/\s+20\d\d(?:\s*[-–]\s*20\d\d)?$/,'').replace(/[^A-Z0-9]/g,'');
const matches=(a,b)=>{const norm=s=>key(s).replace(/^([A-Z]+)(\d+)(.*)$/,'$2$1$3');return norm(a)===norm(b)};
async function loadRate(){
 const token=++ticket,b=models[Number($('bike').value)],year=Number($('year').value),fork=$('end').value==='fork',startingRate=$('k').value;
 $('load').disabled=true;$('source').textContent='Looking up '+b.make+' '+b.model+' '+year+'…';
 try{
 const brand=b.make.toLowerCase();
 if(!cache.has(brand)){const r=await fetch('../motocross-setup-database/data/'+brand+'.json');if(!r.ok)throw Error('load');cache.set(brand,await r.json());}
 if(token!==ticket)return;
 if($('k').value!==startingRate){$('source').textContent='Manual rate entered; database lookup did not overwrite your input.';return;}
 const db=cache.get(brand),records=(db.setup?.records||[]).filter(r=>r.values[1]===year&&matches(r.values[0],b.model));
 const rates=[...new Set(records.map(r=>r.values[fork?3:7]).filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=250))];
 if(rates.length===1){
 $('k').value=rates[0];$('source').textContent='Recorded '+(fork?'fork':'shock')+' spring rate: '+rates[0]+' N/mm for '+b.make+' '+b.model+' '+year+' (MRS setup database). '+(fork?'Verify whether this is per spring and whether your fork uses coil or air. ':'')+'Other inputs remain editable estimates, not verified geometry or mass.';render();
 }else{$('source').textContent=rates.length?'Multiple recorded rates exist. No value was applied; compare the setup database entries.':'No single numeric rate recorded for this exact model/year/component. Existing inputs retained. Enter your measured rate.';}
 }catch(e){if(token===ticket)$('source').textContent='Could not retrieve the database record. Existing inputs retained; enter your measured rate.';}
 finally{if(token===ticket)$('load').disabled=false;}
}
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
 const ids=['m','k','n','r','z','v','x','t'],fields=ids.map($);
 if(fields.some(f=>!f.checkValidity()||f.value==='')){$('error').textContent='Enter values within the indicated ranges.';for(const id of ['wheel','crit','c','force','freq','regime'])$(id).textContent='—';$('response').replaceChildren();$('forcegraph').replaceChildren();return;}
 $('error').textContent='';
 const [m,k,n,r,z,v,x,t]=fields.map(f=>Number(f.value)),kw=k*n*1000/(r*r),w=Math.sqrt(kw/m),crit=2*Math.sqrt(m*kw)*r*r,c=z*crit;
 const f=(a,d=0)=>a.toLocaleString('en-AU',{maximumFractionDigits:d,minimumFractionDigits:d});
 $('z-label').textContent=z.toFixed(2);$('wheel').textContent=f(kw/1000,2)+' N/mm';$('crit').textContent=f(crit)+' N·s/m';$('c').textContent=f(c)+' N·s/m';$('force').textContent=f(c*v)+' N';$('freq').textContent=f(w/(2*Math.PI),2)+' Hz';$('regime').textContent=z===0?'Undamped':z<1?'Underdamped':z===1?'Critical':'Overdamped';
 const lines=[{z:.2,color:'#b91c1c',dash:'6 4'},{z:1,color:'#15803d',dash:'6 4'},{z:1.5,color:'#7c3aed',dash:'6 4'},{z,color:'#075985',width:3}];
 graph($('response'),t,-x,x,'Time (s)','Wheel displacement (mm)',lines.map(l=>({...l,fn:time=>x*response(time,w,l.z)})));
 const vmax=Math.max(2,v),ymax=Math.max(100,Math.ceil(Math.max(1.5,z)*crit*vmax/100)*100);
 graph($('forcegraph'),vmax,0,ymax,'Shaft velocity (m/s)','Ideal shaft force (N)',lines.map(l=>({...l,fn:vel=>l.z*crit*vel})),{x:v,y:c*v});
}
$('discipline').addEventListener('change',populate);
for(const id of ['bike','year','end'])$(id).addEventListener('change',()=>{defaults();loadRate();});
$('reset').addEventListener('click',defaults);$('load').addEventListener('click',loadRate);
for(const id of ['m','k','n','r','z','v','x','t'])$(id).addEventListener('input',render);
populate();
})();
