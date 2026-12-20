const $=s=>document.querySelector(s), modal=$('dialog'), esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
$('#logo').insertAdjacentHTML('afterbegin',sun)
$('#flowers').innerHTML=[[65,113],[180,128],[329,147],[861,131],[1020,101],[1150,122]].map(([x,y],i)=>`<g transform="translate(${x} ${y}) scale(${i%2?.65:1})"><path stroke="#53af71" stroke-width="4" d="M0 0v24l-9-10"/>${[0,72,144,216,288].map(a=>`<circle transform="rotate(${a})" cy="-9" r="7" fill="white"/>`).join('')}<circle r="6" fill="#ffbe30"/></g>`).join('')
const key='sunny-steps:'+location.pathname
let state={plans:[
{name:'Morning routine',start:'06:30',end:'07:30',notes:'Breakfast: oatmeal, berries and milk.\nPack water bottles before leaving.',tasks:[['Brush teeth','Tooth'],['Make bed','Bed'],['Breakfast','Toast'],['Go potty','Potty'],['Get dressed','Shirt']]},
{name:'Bedtime routine',start:'19:00',end:'20:00',notes:'Pick a bedtime story together.',tasks:[['Pajamas','Shirt'],['Go potty','Potty'],['Brush teeth','Tooth'],['Story time','Star'],['Lights out','Moon']]}
]}
const warning=()=>$('#warn').textContent='Storage unavailable. Changes may be lost when you close this page.'
try{state=JSON.parse(localStorage.getItem(key))||state}catch{warning()}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{warning()}}
const plans=state.plans, fmt=s=>(+s.slice(0,2)%12||12)+s.slice(2)+(+s.slice(0,2)<12?' AM':' PM'), span=p=>fmt(p.start)+' – '+fmt(p.end)
const faces=['🐻','🐰','🐯','🦊','🐼','🐸','🦁','🐨','🐵','🐱','🐶','🦄']
if(!state.kids){
 state.kids=[{name:'Kid 1',face:faces[0]}]
 state.selected=0
 plans.forEach(p=>p.tasks.forEach(t=>t[2]=[!!t[2]]))
 save()
}
const kids=state.kids
function countDone(plan,index){return plan.tasks.filter(t=>t[2]?.[index]).length}
function selectKid(index){
 state.selected=index
 save()
 tick(true)
}
function kidButtons(){
 $('#kids').innerHTML=kids.map(({face,name},i)=>
  `<button aria-pressed="${i===state.selected}" onclick="selectKid(${i})"><span>${face}</span>${esc(name)}<small>${countDone(current,i)}/${current.tasks.length}</small></button>`
 ).join('')+(kids.length===1?'<button onclick="editKid(-1)">+ Add kid</button>':'')
}
function editKid(index){
 let kid=kids[index],face=kid?.face||faces.find(f=>!kids.some(k=>k.face===f))||faces[0]
 show(kid?'Edit kid':'Add kid',`<form><label>First name or nickname<input id=kidName required maxlength=20 value="${esc(kid?.name||'')}"></label>
 <h3>Choose a picture</h3><div id=faces></div><p id=kidError role=alert></p>
 <div class=row><button type=button onclick="settings()">Cancel</button><button class=primary>Save kid</button></div></form>
 ${kid&&kids.length>1?'<button id=removeKid>Remove kid</button>':''}`)
 function renderFaces(){
  $('#faces').innerHTML=faces.map(f=>`<button type=button aria-pressed="${face===f}">${f}</button>`).join('')
 }
 renderFaces()
 $('#faces').onclick=e=>{
  if(e.target.tagName==='BUTTON'){face=e.target.textContent;renderFaces()}
 }
 if(kid&&kids.length>1)$('#removeKid').onclick=()=>{
  if(!confirm('Remove '+kid.name+' and their checkmarks?'))return
  kids.splice(index,1)
  plans.forEach(p=>p.tasks.forEach(t=>t[2].splice(index,1)))
  selectKid(state.selected===index?0:state.selected>index?state.selected-1:state.selected)
  settings()
 }
 $('form').onsubmit=e=>{
  e.preventDefault()
  const name=$('#kidName').value.trim()
  if(!name||kids.some((k,i)=>i!==index&&k.name.toLowerCase()===name.toLowerCase())){
   $('#kidError').textContent='Enter a different name for each kid.'
   return
  }
  if(kid)kids[index]={name,face}
  else kids.push({name,face})
  selectKid(kid?index:kids.length-1)
  modal.close()
 }
}
let manual=null,auto,current,previous='',draft
function tick(force=false){
 const now=new Date(), hm=now.toTimeString().slice(0,5), day=now.toDateString()
 $('time').innerHTML=fmt(hm).replace(' ',' <small>')+'</small>'
 if(day!==state.day){state.day=day;plans.forEach(p=>p.tasks.forEach(t=>t[2]=[]));manual=null;save();force=true}
 let active=plans.find(p=>p.start<=hm&&hm<p.end)
 auto=active||plans.find(p=>p.start>hm)||plans[0]
 let phase=auto.start+!!active
 if(previous!==phase)manual=null
 previous=phase
 if(!force&&current===(manual||auto))return
 current=manual||auto
 $('#title').textContent=current.name
 $('#range').textContent=span(current)
 $('section').innerHTML=current.tasks.map(([name,k,done],i)=>`<button class="card" style="background:${['#b6e5ff','#d9ccff','#ffe29a','#b9efda','#ffc9c1'][i%5]}" aria-pressed="${!!done?.[state.selected]}" onclick="toggleTask(${i})">${picture(k)}${esc(name)}<i></i></button>`).join('')
 progress()
}
function progress(){
 kidButtons()
 let n=countDone(current,state.selected),total=current.tasks.length
 $('footer').innerHTML=svg(star)+`<aside><div style="width:${100*n/total}%"></div></aside>${n===total?'All done!':n+' of '+total+' done'}`
}
function toggleTask(i){
 const t=current.tasks[i];t[2][state.selected]=!t[2][state.selected];save()
 if(t[2][state.selected])chime(countDone(current,state.selected)===current.tasks.length)
 $('section').children[i].setAttribute('aria-pressed',t[2][state.selected]);progress()
}
function show(title,body){
 modal.innerHTML=`<div class=row><h2>${title}</h2><button aria-label="Close" onclick="modal.close()">✕</button></div>`+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function choose(){show('Choose routine',plans.map((p,i)=>`<button class="wide ${p===current?'primary':''}" onclick="manual=plans[${i}];modal.close();tick(true)">${esc(p.name)} · ${span(p)}</button>`).join('')+'<button class=wide onclick="manual=null;modal.close();tick(true)">Follow the clock</button><p>Manual choices last until the next schedule change.</p>')}
function routineNotes(){show('Routine notes',parentTabs('Notes')+plans.map(p=>`<h3>${esc(p.name)}</h3>${span(p)}<p>${esc(p.notes)||'No notes yet.'}</p>`).join('')+'<button class="primary wide" onclick="settings()">Edit routines & notes</button>')}
function settings(){show('Settings','<button class=wide aria-pressed="'+(state.sound!==false)+'" onclick="toggleSound(this)">Sound effects · '+(state.sound===false?'Off':'On')+'</button><h3>Kids</h3>'+kids.map((k,i)=>`<button class=wide onclick="editKid(${i})">${k.face} ${esc(k.name)} · Edit</button>`).join('')+'<button class="primary wide" onclick="editKid(-1)">+ Add kid</button><h3>Shared routines</h3><p>Choose a routine to edit its times, checklist and parent notes.</p>'+plans.map((p,i)=>`<button class=wide onclick="edit(${i})">${esc(p.name)} · ${span(p)}</button>`).join('')+'<button class="primary wide" onclick="edit(-1)">+ Add routine</button><p>Saved on this browser only. Checks reset at midnight. Between routines the board shows the next one.</p>')}
function edit(i){
 const editDay=state.day
 draft=i<0?{name:'',start:'15:00',end:'16:00',notes:'',tasks:[['','Star',[]]]}:JSON.parse(JSON.stringify(plans[i]))
 show(i<0?'Add routine':'Edit routine',`<form><label>Name<input required maxlength=40 id=name value="${esc(draft.name)}"></label><div class=row><label>Start<input required type=time id=start value="${draft.start}"></label><label>End<input required type=time id=end value="${draft.end}"></label></div><h3>Checklist</h3><div id=tasks></div><button type=button onclick="draft.tasks.push(['','Star',[]]);rows();$('#tasks').lastElementChild.firstElementChild.focus()">+ Add task</button><label>Parent notes & menu<textarea rows=3 id=notes>${esc(draft.notes)}</textarea></label><div id=error role=alert style="color:#ab2828"></div><div class=row><button type=button onclick="settings()">Cancel</button><button class=primary>Save routine</button></div></form>${i>=0&&plans.length>1?`<button onclick="removePlan(${i})">Delete routine</button>`:''}`)
 rows()
 $('form').onsubmit=e=>{
 e.preventDefault()
 for(let k of ['name','start','end','notes']) draft[k]=$('#'+k).value.trim()
 let {name,start,end,tasks}=draft,err=$('#error')
 if(!name||tasks.some(t=>!t[0].trim()))return err.textContent='Enter a name for the routine and each task.'
 if(start>=end)return err.textContent='End time must be later on the same day.'
 if(plans.some((p,j)=>i!==j&&p.start<end&&start<p.end))return err.textContent='Choose times that do not overlap another routine.'
 if(state.day!==editDay)tasks.forEach(t=>t[2]=[])
 if(i<0)plans.push(draft);else plans[i]=draft
 plans.sort((a,b)=>a.start.localeCompare(b.start));finish()
 }
}
function rows(){
 $('#tasks').innerHTML=draft.tasks.map(([name,k],j)=>`<div class=row><input aria-label="Task ${j+1}" required maxlength=36 value="${esc(name)}" oninput="draft.tasks[${j}][0]=this.value"><select aria-label="Picture" onchange="draft.tasks[${j}][1]=this.value">${Object.keys(art).map(a=>`<option ${a===k?'selected':''}>${a}</option>`).join('')}</select><button aria-label="Remove task" type=button ${draft.tasks.length===1?'disabled':''} onclick="draft.tasks.splice(${j},1);rows()">✕</button></div>`).join('')
}
function removePlan(i){if(confirm('Delete this routine and its notes?')){plans.splice(i,1);finish()}}
function finish(){manual=null;save();tick(true);settings()}
tick();setInterval(()=>tick(),1000);document.addEventListener('visibilitychange',()=>tick())
startKitchen()
