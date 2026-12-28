'use strict';
const {voices,events,clips}=library,$=s=>document.getElementById(s),ids=Object.keys(voices);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const glyph={play:'M8 5v14l11-7z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',prev:'M5 5h2v14H5zm14 0v14L8 12z',next:'M17 5h2v14h-2zM5 5v14l11-7z',share:'M9 15l6-6m-4-3 2-2a5 5 0 0 1 7 7l-2 2m-5 5-2 2a5 5 0 0 1-7-7l2-2',down:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'};
function icon(name,size=18){let solid=!['share','down'].includes(name);return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(solid?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(solid?1:2)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyph[name]+'"/></svg>'}
$('prev').innerHTML=icon('prev',20);$('next').innerHTML=icon('next',20);
$('total').innerHTML='<b>'+ids.length+'</b> voices　 /　 <b>'+Object.keys(clips).length.toLocaleString('en-US')+'</b> recordings　 /　 English';
let voice=voices.FarmElaine?'FarmElaine':ids[0],scene=0,compare=false,filter='',variant='',selection=[],items=[],active=-1,timer=null,notice=null;
const audio=new Audio();audio.preload='none';
const fmt=n=>n.toFixed(1)+'s';
const options=(opts,value)=>opts.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(l)+'</option>').join('');
const spot=['FarmElaine','ValleyAmosVoll','TowerMLO_01','ClubSuspectMale_1','SinsSuspect_02'];
const revised=()=>$('group').value==='V5 revisions';
function revisions(){reset();$('group').value='V5 revisions';nav(true)}
function historyOf(t){
 clearTimeout(timer);audio.pause();
 $('abTitle').textContent=voices[t.v].name+' / '+events[t.e][0]+' / '+t.ab;
 $('newText').textContent=clips[t.i][0];$('current').src=clips[t.i][2];
 $('oldText').textContent=library.previous[t.i][0];$('old').src=library.previous[t.i][2];
 $('ab').showModal()
}
$('dismiss').onclick=()=>$('ab').close();
$('ab').onclose=()=>{$('current').pause();$('old').pause()};
$('current').onplay=()=>$('old').pause();$('old').onplay=()=>$('current').pause();

function popup(t){clearTimeout(notice);$('toast').textContent=t;notice=setTimeout(()=>$('toast').textContent='',2400)}
function allowed(v){
 let c=voices[v],g=$('group').value,q=$('query').value.toLowerCase().trim();
 if((g==='Core'||g==='Extended')&&c.group!==g)return [];
 return c.scenes.map((x,i)=>i).filter(i=>{
  const x=c.scenes[i];
  if(revised()&&!Object.values(x.events).flat().some(t=>library.previous[t[0]]))return false;
  if(g==='High stress'&&!Object.values(x.events).flat().some(t=>t[1]==='C'))return false;
  if(g==='Hostage scenes'&&!x.events.HELD)return false;
  return [v,c.name,x.map,x.key,x.profile,x.archetype].join(' ').toLowerCase().includes(q)
 })
}
function nav(scroll=false){
 selection=ids.map(v=>[v,allowed(v)]).filter(x=>x[1].length);
 if(selection.length){
  let [v,js]=selection.find(x=>x[0]===voice)||selection[0];voice=v;if(!js.includes(scene))scene=js[0]
 }
 $('people').innerHTML=selection.map(([v,a])=>'<button data-voice="'+v+'" class="'+(!compare&&v===voice?'active':'')+'"><span><strong>'+esc(voices[v].name)+'</strong><small>'+esc(v)+'</small></span><span class="amount">'+(a.length>1?a.length+' roles':'')+'</span></button>').join('');
 $('count').textContent=selection.length+' of '+ids.length+' voices';
 if(scroll){let b=$('people').querySelector('.active');if(b)$('people').scrollTop+=b.getBoundingClientRect().top-$('people').getBoundingClientRect().top-44;else $('people').scrollTop=0}
 render()
}
function block(v,k,e,rows){
 let c=voices[v],x=c.scenes[k],z=events[e];
 let top=compare?'<button data-person="'+v+'/'+k+'">'+esc(c.name)+' ↗</button><span class="muted">'+esc(x.map)+' · '+esc(x.profile)+'</span>':'<h2>'+esc(z[0])+'</h2><span class="mono">'+z[2]+' / '+e+'</span>';
 return '<article><div class="event"><div class="bar spread">'+top+'</div>'+(compare?'':'<p>'+esc(z[1])+'</p>')+'</div>'+rows.map(([i,ab,label])=>{
  let t=clips[i],key=items.length;
  items.push({v,k,e,i,ab});
  return '<div class="row" data-key="'+key+'"><button aria-label="Play take '+ab+'" class="play">'+icon('play')+'</button><div><div class="words">'+esc(t[0])+'</div><div class="details"><b>Take '+ab+'</b>· '+fmt(t[1])+(label?'<span class="badge '+(ab==='C'?'stress':'')+'">'+esc(label)+'</span>':'')+(library.reserved[i]?'<span class="badge stress" title="Keep disabled until verified in game">Reference only</span>':'')+(library.previous[i]?'<span class="badge rev">V5</span><button class="link history">Compare V4</button>':'')+'</div>'+(library.gates[i]?'<div class="gate"><b>Only if</b> · '+esc(library.gates[i])+'</div>':'')+'</div><div class="actions bar"><button class="share" title="Copy link to this recording" aria-label="Copy link to this recording">'+icon('share')+'</button><a title="Download audio" aria-label="Download audio" class="down" href="'+esc(t[2])+'" download="'+v+'_'+e+'_'+ab+'_'+i+'.'+t[2].split('.').pop()+'">'+icon('down')+'</a></div></div>'
 }).join('')+'</article>'
}
function render(want=null){
 clearTimeout(timer);audio.pause();audio.removeAttribute('src');audio.load();items=[];active=-1;
 $('single').classList.toggle('active',!compare);$('compare').classList.toggle('active',compare);
 $('quick').innerHTML='<span class="muted">Spotlight</span>'+spot.filter(v=>voices[v]).map(v=>'<button data-spot="'+v+'" class="'+(!compare&&voice===v?'active':'')+'">'+esc(voices[v].name)+'</button>').join('')+'<button data-revised="yes" class="'+(revised()?'active':'')+'">V5 revisions · '+Object.keys(library.previous).length+'</button><button data-stress="yes">High stress</button>';
 $('filters').classList.toggle('hidden',!selection.length);
 $('hero').innerHTML='';$('note').textContent='';let html='';
 if(selection.length){
  const c=voices[voice],x=c.scenes[scene];
  if(compare&&!events[filter])filter='FALL';
  let opts=Object.entries(events).map(([e,z])=>[e,z[0]]);
  $('event').innerHTML=options(compare?opts:[['','All events'],['P0','P0 · First reactions'],['P1','P1 · Movement and aid'],['P2','P2 · Standoffs and follow-up'],...opts],filter);
  $('version').value=variant;
  if(compare){
   $('hero').innerHTML='<div class="intro"><div class="mono">Compare voices / '+filter+'</div><h1>'+esc(events[filter][0])+'</h1><p>'+esc(events[filter][1])+'</p></div>'
  }else{
   let choices=allowed(voice).map(k=>{let a=c.scenes[k];return [k,a.map+' / '+a.profile]});
   $('hero').innerHTML='<div class="intro"><div class="mono">'+esc(c.group)+' / '+esc(voice)+'</div><h1>'+esc(c.name)+'</h1><p>'+esc(c.bio)+'</p><div class="controls bar spread"><select id="scene" aria-label="Map and profile">'+options(choices,scene)+'</select><button id="first">'+icon('play',16)+'Play first take</button></div></div>'
  }
  for(let [v,js] of (compare?selection:[[voice,[scene]]]))for(let k of js){
   const sc=voices[v].scenes[k];
   for(let e of Object.keys(events)){
    if(filter&&filter!==e&&filter!==events[e][2])continue;
    const rows=(sc.events[e]||[]).filter(r=>(!revised()||library.previous[r[0]])&&(!variant||r[1]===variant));
    if(rows.length)html+=block(v,k,e,rows)
   }
  }
  $('nlines').textContent=items.length+(items.length===1?' take':' takes');
  if(variant==='C')$('note').textContent='Extra reactions for acute stress. Use sparingly when the character loses composure.';
  if($('first'))$('first').disabled=!items.length;
 }
 $('body').innerHTML=html||'<div class="empty">No recordings match these filters. <button class="link" id="clear">Reset filters</button></div>';
 if(items.length){let k=items.findIndex(y=>y.i===want);choose(Math.max(0,k),false,false)}else ui()
}
function ui(){
 let cur=items[active],moving=!audio.paused&&!audio.ended;
 const length=cur?clips[cur.i][1]:0;
 $('toggle').disabled=!cur;$('prev').disabled=active<=0;$('next').disabled=!cur||active+1>=items.length;
 $('toggle').innerHTML=icon(moving?'pause':'play',22);$('toggle').setAttribute('aria-label',moving?'Pause':'Play');
 $('track').textContent=cur?clips[cur.i][0]:'Choose a recording';
 $('now').textContent=cur?voices[cur.v].name+' / '+events[cur.e][0]+' / '+cur.ab:'DragRevive';
 $('time').textContent=fmt(audio.currentTime||0)+' / '+fmt(length);
 $('seek').disabled=!cur;
 $('seek').value=length?1000*(audio.currentTime||0)/length:0;
 let row=document.querySelector('.chosen .play');if(row){row.innerHTML=icon(moving?'pause':'play');row.setAttribute('aria-label',moving?'Pause':'Play')}
}
function choose(k,play=true,follow=false){
 if(k<0||k>=items.length)return;
 clearTimeout(timer);audio.pause();
 const old=document.querySelector('.row.chosen');
 if(old){old.classList.remove('chosen');old.querySelector('.play').innerHTML=icon('play');old.querySelector('.play').setAttribute('aria-label','Play')}
 let row=document.querySelector('[data-key="'+k+'"]');
 row.classList.add('chosen');active=k;
 const item=items[k];audio.src=clips[item.i][2];
 if(play)start();
 if(follow)row.scrollIntoView({block:'center',behavior:'smooth'});
 ui()
}
function start(){audio.play().catch(e=>{if(e.name!=='AbortError')popup('Could not load this recording. Please try again.')})}
function toggle(){if(active<0)return;clearTimeout(timer);if(audio.paused)start();else audio.pause()}
function reset(){filter='';variant='';compare=false;$('query').value='';$('group').value=''}
function jump(v,k){reset();voice=v;scene=k;nav(true);$('hero').scrollIntoView({block:'start'})}
function deep(){
 let hash=new URLSearchParams(location.hash.slice(1)),id=Number(hash.get('clip'));
 if(hash.has('revised')&&(!hash.has('clip')||!library.previous[id])){revisions();return true}
 if(hash.has('stress')){reset();$('group').value='High stress';compare=true;filter='FALL';variant='C';nav(true);return true}
 if(!hash.has('clip')||!clips[id])return false;
 for(let v of ids)for(let k of voices[v].scenes.keys()){
  let x=voices[v].scenes[k];
  if(hash.get('map')&&hash.get('map')!==x.key)continue;
  if(Object.values(x.events).flat().some(t=>t[0]===id)){
   reset();if(hash.has('revised'))$('group').value='V5 revisions';voice=v;scene=k;nav(true);let key=items.findIndex(y=>y.i===id);choose(key,false,false);
   requestAnimationFrame(()=>document.querySelector('.chosen')?.scrollIntoView({block:'center'}));return true
  }
 }
 return false
}
async function share(k){
 const t=items[k];let url=new URL(location.href);
 url.hash=new URLSearchParams({clip:t.i,map:voices[t.v].scenes[t.k].key}).toString();
 try{await navigator.clipboard.writeText(url.href);popup('Recording link copied')}catch{
  clearTimeout(notice);$('toast').innerHTML='<input aria-label="Recording link" readonly>';let a=$('toast').firstChild;a.value=url.href;a.select();a.onblur=()=>$('toast').textContent=''
 }
}
$('single').onclick=()=>{filter='';compare=false;nav(true)};
$('compare').onclick=()=>{compare=true;nav()};
$('event').onchange=e=>{filter=e.target.value;render()};
$('version').onchange=e=>{variant=e.target.value;render()};
$('group').onchange=()=>{variant=$('group').value==='High stress'?'C':'';filter=$('group').value==='Hostage scenes'?'HELD':'';nav(true)};
$('query').oninput=()=>nav(true);
$('hero').onchange=e=>{if(e.target.id==='scene'){scene=Number(e.target.value);render()}};
$('hero').onclick=e=>{if(e.target.closest('#first'))choose(0,true,false)};
$('people').onclick=e=>{const b=e.target.closest('[data-voice]');if(!b)return;let v=b.dataset.voice;voice=v;scene=allowed(v)[0];compare=false;nav();if(innerWidth<=730)$('hero').scrollIntoView()};
$('reset').onclick=()=>{reset();nav(true)};
$('quick').onclick=e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.revised)revisions();else if(b.dataset.spot)jump(b.dataset.spot,0);else{reset();$('group').value='High stress';compare=true;filter='FALL';variant='C';nav(true)}};
$('body').onclick=e=>{
 const p=e.target.closest('[data-person]');if(p){let [v,k]=p.dataset.person.split('/');jump(v,+k);return}
 if(e.target.closest('#clear')){$('reset').click();return}
 let r=e.target.closest('.row');if(!r||e.target.closest('a'))return;
 let k=+r.dataset.key;
 if(e.target.closest('.history')){historyOf(items[k]);return}
 if(e.target.closest('.share')){share(k);return}
 if(k===active)toggle();else choose(k)
};
$('toggle').onclick=toggle;$('prev').onclick=()=>choose(active-1,true,true);$('next').onclick=()=>choose(active+1,true,true);
$('auto').onchange=()=>clearTimeout(timer);
$('seek').oninput=()=>{if(active>=0){if(audio.readyState===0)audio.preload='metadata';audio.currentTime=Number($('seek').value)*clips[items[active].i][1]/1000}};
for(let e of ['play','pause','loadedmetadata'])audio.addEventListener(e,ui);
audio.ontimeupdate=()=>{const cur=items[active];if(!cur)return;const d=clips[cur.i][1];$('time').textContent=fmt(audio.currentTime)+' / '+fmt(d);$('seek').value=1000*audio.currentTime/d};
audio.onended=()=>{ui();if(!$('ab').open&&$('auto').checked&&active+1<items.length)timer=setTimeout(()=>choose(active+1,true,true),390)};
window.addEventListener('keydown',e=>{if(!$('ab').open&&e.code==='Space'&&!/INPUT|BUTTON|SELECT|A|SUMMARY/.test(e.target.tagName)){e.preventDefault();toggle()}});
window.addEventListener('hashchange',deep);
if(!deep())nav(true);


