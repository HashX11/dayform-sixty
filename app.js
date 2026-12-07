'use strict';
const $ = id => document.getElementById(id);
const KEY = 'dayform.journal.v1';
const DAY = 86400000;
const iso = stamp => new Date(stamp).toISOString().slice(0,10);
const localToday = () => iso(Date.now()+4*3600000);
const clean = () => ({start:'2026-12-10',days:{}});
function valid(s){
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s.start) && Number.isFinite(Date.parse(s.start)) && iso(Date.parse(s.start))===s.start && s.days && typeof s.days==='object' && !Array.isArray(s.days) && Object.entries(s.days).every(([k,v])=>Number.isInteger(+k)&&+k>=1&&+k<=60&&v&&typeof v==='object'&&(!v.checks || (Array.isArray(v.checks)&&v.checks.every(c=>typeof c==='string')))&&(!v.note || typeof v.note==='string')&&(!v.weight || Number.isFinite(+v.weight)));
}
let state=clean(),locked=false;
try{const raw=localStorage.getItem(KEY); if(raw){const data=JSON.parse(raw);if(!valid(data))throw Error();state=data;}}catch{locked=true;$('status').textContent='Saved journal unavailable. Restore a backup to resume saving.';}
function save(){if(locked)return;try{localStorage.setItem(KEY,JSON.stringify(state));$('status').textContent='';}catch{$('status').textContent='Device storage unavailable. Export your backup before closing.';}}
function currentDay(){return Math.max(1,Math.min(60,1+Math.round((Date.parse(localToday())-Date.parse(state.start))/DAY)));}
let day=currentDay();
function entry(){return state.days[day] ||= {checks:[]};}
const names=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
function prayerMinutes(date){
  // NOAA approximate solar coordinates. Local timetable and mosque iqama may differ.
  const rad=Math.PI/180, latitude=24.454*rad;
  const ordinal=1+(date-Date.UTC(date.getUTCFullYear(),0,1))/DAY;
  const g=2*Math.PI*(ordinal-1)/365;
  const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const noon=720-4*54.377-eq+240;
  const angle=alt=>4*Math.acos((Math.sin(alt*rad)-Math.sin(latitude)*Math.sin(dec))/(Math.cos(latitude)*Math.cos(dec)))/rad;
  const asr=Math.atan(1/(1+Math.tan(Math.abs(latitude-dec))))/rad;
  return [noon-angle(-18.2),noon+4,noon+angle(asr)+4,noon+angle(-.833)+3,noon+angle(-18.2)].map(Math.round);
}
function clock(m){m=(m+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
const breakfasts=['2 eggs, a small wholegrain pita, cucumber and tomato.','Oats with unsweetened almond milk, banana and a scoop of tolerated protein powder.','Foul with lemon, tomato, a boiled egg and half a large pita.','Egg omelette with peppers, mushrooms and wholegrain toast.'];
const lunches=['Chicken tawook, rice and fattoush.','Kofta, bulgur and cucumber salad.','Mloukhieh with chicken, rice and lemon.','Mujaddara, tomato salad and lactose-free yogurt.','Chicken shawarma bowl with rice, pickles and cabbage.','Grilled fish, potatoes and a lemony green salad.','Lean beef and green bean stew with rice.'];
const dinners=['Chicken and vegetable soup with a small pita.','Eggs with tomato, hummus and cucumber sticks.','Chicken wrap with lettuce, tomato and lemon tahini.','Lentil soup, chopped salad and a boiled egg.','Grilled kofta with roast vegetables and a small potato.','Tuna and white bean salad with wholegrain toast.','Chicken, peppers and rice in one pan.'];
function routine(d){
 const slot=(d-1)%7,week=Math.floor((d-1)/7);
 const mins=[15,20,25,30,30,30,30,30,30][week];
 if(slot===6)return ['Recovery walk','10 relaxed minutes or a full rest if tired.'];
 if(slot===1||slot===4){const rounds=week<2?1:week<5?2:3; return ['Mat strength · '+rounds+(rounds===1?' round':' rounds'),'Warm up for 3 minutes. Do '+(week<2?'6':'8–10')+' of each: squat, wall push-up, glute bridge, prone W raise and bird dog (each side). Rest 45–60 seconds between moves. Keep 2 comfortable reps in reserve. Finish with a relaxed 10-minute walk.'];}
 return ['Walk · '+mins+' minutes','Start easy for 3 minutes, then walk briskly enough to talk. Split the walk across lunch and evening if useful.'];
}
function plan(d,date,data){
 const weekDay=date.getUTCDay(),work=weekDay>=1&&weekDay<=5,fri=weekDay===5;
 const p=prayerMinutes(date),wake=Math.min(355,p[0]-10),bed=wake-465;
 const training=routine(d),soft=data.recovery;
 const mealLunch=soft?'Soft lentil soup, mashed potato and finely shredded chicken as tolerated.':lunches[(d-1)%7]+' Fill half the plate with vegetables, a quarter with protein and a quarter with rice, bulgur or potato.';
 return [
 ['Morning','wake','Wake · '+clock(wake),'Leave time for Fajr around '+clock(p[0])+'.'],
 ['Morning','breakfast',work?'06:25 · Breakfast':'07:30 · Breakfast',soft?'Soft scrambled eggs or smooth oats as tolerated.':breakfasts[(d-1)%4]],
 ['Morning','water1','Start your first 500 ml','Sip through breakfast and the first part of your morning.'],
 [work?'At work':'Midday','water2','Another 500 ml by lunch','Keep a refillable bottle within reach.'],
 [work?'At work':'Midday','lunch',fri?'After Jumu’ah · Lunch':'After Dhuhr · Lunch',mealLunch],
 ['Afternoon','snack','Choose your afternoon snack',soft?'If hungry, try smooth lactose-free yogurt or a tolerated shake from a cup.':'If hungry, have fruit or a tolerated protein shake with unsweetened almond milk. If satisfied, skip the snack.'],
 ['Afternoon','water3','Sip another 500 ml','Spread it over the afternoon. Adjust for thirst, heat and activity.'],
 ['Afternoon',soft?'rest':'move',soft?'Recovery day · Rest':training[0],soft?'Follow your clinician’s activity guidance.':(fri?'After your short shift and Asr. ':work?'After your shift and Asr, once home. ':'After Asr. ')+training[1]],
 ['Evening','dinner','After Maghrib · Dinner',soft?'A soft, lukewarm meal that fits your aftercare instructions.':dinners[(d+Math.floor((d-1)/7)-1)%7]],
 ['Evening','sweet','Decide on dessert','If you want a sweet, plate one small portion after a meal. Put the packet away and enjoy it seated.'],
 ['Evening','water4','Finish your evening fluids','A final 250–500 ml as comfortable. Other unsweetened drinks count. Follow any personal fluid limits.'],
 ['Evening','prep','After Isha · Set up tomorrow','Pack lunch, fill your bottle and set out your mat or shoes.'],
 ['Evening','sleep','Lights out · '+clock(bed),'Put your phone down at '+clock(bed-30)+'. This leaves about 7¾ hours before your morning alarm.']
 ];
}
function dateFor(d){return new Date(Date.parse(state.start)+(d-1)*DAY);}
function checked(d){const v=state.days[d]||{};return plan(d,dateFor(d),v).filter(t=>v.checks?.includes(t[1])).length;}
function overview(){
 let touched=0;const weights=[];$('grid').replaceChildren();
 for(let i=1;i<=60;i++){const v=state.days[i]||{},n=checked(i);if(n)touched++;if(v.weight)weights.push([i,+v.weight]);const b=document.createElement('button');b.textContent=i;b.className=[n===13?'full':n?'partial':'',i===day?'selected':''].join(' ');b.setAttribute('aria-label','Day '+i+', '+n+' of 13');b.onclick=()=>go(i);$('grid').append(b);}
 $('history').textContent=touched+' of 60 days have a check-in.';
 const relevant=weights.filter(([d])=>d<=day);
 const average=(a,b)=>{const subset=relevant.filter(([d])=>d>=a&&d<=b);return subset.length?subset.reduce((s,w)=>s+w[1],0)/subset.length:null;};
 const last=average(day-6,day),prior=average(day-13,day-7);
 $('trend').textContent=last===null?'Weigh under similar conditions, ideally after waking.':('7-day average · '+last.toFixed(1)+' kg'+(prior===null?'':' · '+(last-prior>=0?'+':'')+(last-prior).toFixed(1)+' kg vs previous week'));
}
function render(){
 $('goal').value=state.goal||'';
 const date=dateFor(day),v=entry(),p=prayerMinutes(date),rows=plan(day,date,v);
 $('date').textContent=date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
 $('week').textContent='WEEK '+(1+Math.floor((day-1)/7))+'  /  60 DAYS';
 $('hero').textContent='Day '+String(day).padStart(2,'0');
 $('motto').textContent=['Start with the next small step.','Make room for a little strength.','One walk, one meal, one day.','Keep showing up for yourself.'][Math.floor((day-1)/7)%4];
 $('work').textContent=['Day off','07:30–15:30','07:30–15:30','07:30–15:30','07:30–15:30','07:30–12:00','Day off'][date.getUTCDay()];
 $('times').innerHTML=names.map((name,i)=>'<span>'+name+'<b>'+clock(p[i])+'</b></span>').join('');
 $('prayernote').textContent='Estimated local times. Follow your mosque for adhan and Friday congregation.';
 $('tasks').replaceChildren();let group='';
 for(const [section,key,title,detail] of rows){
 if(group!==section){group=section;const h=document.createElement('h3');h.className='group';h.textContent=section;$('tasks').append(h);}
 const l=document.createElement('label');l.className='task';const c=document.createElement('input');c.type='checkbox';c.checked=!!v.checks?.includes(key);
 const wrap=document.createElement('div'),t=document.createElement('strong'),s=document.createElement('span');t.textContent=title;s.textContent=detail;wrap.append(t,s);l.append(c,wrap);$('tasks').append(l);
 c.onchange=()=>{const checks=new Set(v.checks||[]);if(c.checked)checks.add(key);else checks.delete(key);v.checks=[...checks];save();update();};}
 $('weight').value=v.weight||'';$('note').value=v.note||'';$('recovery').checked=!!v.recovery;$('start').value=state.start;$('days').value=day;$('prev').disabled=day===1;$('next').disabled=day===60;update();
}
function update(){const n=checked(day),pc=Math.round(n/13*100);$('percent').textContent=pc+'%';$('count').textContent=n+' of 13 complete';$('bar').value=pc;overview();}
$('goal').onchange=e=>{if(!e.target.validity.valid){e.target.reportValidity();return;}state.goal=e.target.value;save();overview();};
function go(d){day=d;render();window.scrollTo(0,0);}
for(let i=1;i<=60;i++)$('days').add(new Option('Day '+i+' of 60',i));
$('days').onchange=e=>go(+e.target.value);$('today').onclick=()=>go(currentDay());$('prev').onclick=()=>go(day-1);$('next').onclick=()=>go(day+1);
$('start').onchange=e=>{if(!e.target.value)return;state.start=e.target.value;save();go(currentDay());};
$('recovery').onchange=e=>{entry().recovery=e.target.checked;save();render();};
$('note').oninput=e=>{entry().note=e.target.value;save();};$('weight').onchange=e=>{if(!e.target.validity.valid){e.target.reportValidity();return;}entry().weight=e.target.value;save();overview();};
$('backup').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='dayform-'+localToday()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('restore').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const data=JSON.parse(await f.text());if(!valid(data))throw Error();if(!confirm('Replace this device’s journal with this backup?'))return;state=data;locked=false;save();go(currentDay());}catch{$('status').textContent='Could not read that backup. Your current journal is safe.';}finally{e.target.value='';}};
render();
if('serviceWorker' in navigator && location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
