let audioCtx
function toggleSound(button){
 state.sound=state.sound===false
 save()
 button.textContent='Sound effects · '+(state.sound?'On':'Off')
 button.setAttribute('aria-pressed',state.sound)
 if(state.sound)chime(false)
}
function chime(complete){
 if(state.sound===false)return
 try{
  audioCtx??=new (window.AudioContext||window.webkitAudioContext)()
  const ctx=audioCtx
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  const notes=complete?[523,659,784,1047,1319]:[659,880]
  notes.forEach((frequency,i)=>{
   const osc=ctx.createOscillator(),level=ctx.createGain()
   const at=ctx.currentTime+i*(complete?.12:.075),end=at+(complete?.44:.22)
   osc.frequency.value=frequency
   level.gain.setValueAtTime(0,at)
   level.gain.linearRampToValueAtTime(.105,at+.012)
   level.gain.exponentialRampToValueAtTime(.0001,end)
   osc.connect(level).connect(ctx.destination)
   osc.start(at);osc.stop(end+.01)
  })
 }catch{/* Keep the checklist usable without audio support. */}
}

const slots=['Breakfast','Lunch','Dinner']
const examples=[
 {name:'Berry oatmeal',ingredients:'1 cup rolled oats\n2 cups milk\n1 cup berries',steps:'Simmer oats and milk for 5 minutes, stirring until creamy. Divide between two bowls and top with berries.'},
 {name:'Hummus wraps',ingredients:'2 tortillas\n4 tbsp hummus\n½ cucumber\n1 carrot',steps:'Slice the cucumber thinly and grate the carrot. Spread hummus over the tortillas, add vegetables and roll tightly.'},
 {name:'Tomato basil pasta',ingredients:'180 g pasta\n1 cup tomato passata\n1 tbsp olive oil\n6 basil leaves',steps:'Cook pasta according to the packet and drain. Simmer passata and oil for 8 minutes. Toss with pasta and torn basil.'}
]
let dayPick,weekStart
function dateKey(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function plusDays(key,n){
 const d=new Date(key+'T12:00:00')
 d.setDate(d.getDate()+n)
 return dateKey(d)
}
function pretty(key,format={month:'short',day:'numeric'}){
 return new Date(key+'T12:00:00').toLocaleDateString('en-US',format)
}
function parentTabs(active){
 return '<div class=tabs>'+['Meals','Pantry','Recipes','Notes'].map((label,i)=>
  `<button class="${active===label?'active':''}" onclick="${['meals','pantry','recipes','routineNotes'][i]}()">${label}</button>`).join('')+'</div>'
}
function parents(){
 weekStart=dayPick=dateKey()
 token=state.sheet?.token||''
 if(token)refreshKitchen()
 meals()
}
function moveWeek(n){
 weekStart=plusDays(weekStart,n)
 dayPick=weekStart
 meals()
}
function meals(){
 const today=dateKey(),hour=new Date().getHours(),now=hour<11?0:hour<16?1:2
 const days=Array.from({length:7},(_,i)=>plusDays(weekStart,i))
 show('Family meals',parentTabs('Meals')+`
 <div class=row><button aria-label="Previous week" onclick="moveWeek(-7)">‹</button>
 <b>${pretty(weekStart)} – ${pretty(days[6])}</b>
 <button aria-label="Next week" onclick="moveWeek(7)">›</button></div>
 <div class=days>${days.map(d=>`<button class="${d===dayPick?'active':''}" onclick="dayPick='${d}';meals()">${d===today?'Today':pretty(d,{weekday:'short'})}<b>${Number(d.slice(-2))}</b></button>`).join('')}</div>
 ${slots.map((slot,i)=>{
  const m=mealAt(dayPick,i)
  return `<button class=meal style="background:${['#fff0c8','#d8f5e9','#e8e2ff'][i]}" ${m?'onclick="recipe('+i+')"':'disabled'}>
  <strong>${['🥣','🥪','🍲'][i]}</strong><span><small>${slot}${dayPick===today&&i===now?' · Now':''}${m?.sample?' · Example':''}</small>${m?esc(m.name):'No meal planned'}</span><em>${m?'View recipe':''}</em></button>`
 }).join('')}
 ${syncBar()}
 ${dayPick!==today?'<button class=wide onclick="parents()">Back to today</button>':''}`)
}
let token='',syncMessage='',loading=false
function foodData(){
 return state.food||{recipes:examples,pantry:[],meals:{}}
}
function mealAt(day,i){
 if(!state.food)return day===dateKey()?{...examples[i],sample:true}:null
 const name=state.food.meals[day]?.[i]
 return name?{name,...state.food.recipes.find(r=>r.name===name)}:null
}
function recipe(i){showRecipe(mealAt(dayPick,i),slots[i]+' · '+pretty(dayPick),'meals')}
function showRecipe(m,title,back){
 const activeDay=dayPick,slot=back==='meals'?slots.findIndex(s=>title.startsWith(s)):null
 show(title,`<h3>${esc(m.name)}</h3><h3>Ingredients</h3><p class=recipe>${esc(m.ingredients||'No ingredients listed.')}</p><h3>Directions</h3><p class=recipe>${esc(m.steps||'No directions listed.')}</p>
 <button class=wide onclick="${back}()">Back</button>`)
 modal.liveRecipe=()=>{
  if(!modal.open||!$('.recipe'))return
  const updated=back==='meals'?mealAt(activeDay,slot):foodData().recipes.find(r=>r.name===m.name)
  if(updated)showRecipe(updated,title,back)
  else if(back==='meals')meals()
  else recipes()
 }
}
function recipes(){
 show('Recipes',parentTabs('Recipes')+foodData().recipes.map((m,i)=>`<button class=wide onclick="showRecipe(foodData().recipes[${i}],'Recipe','recipes')">${esc(m.name)}</button>`).join('')+syncBar())
}
function pantry(){
 const items=foodData().pantry
 show('Pantry',parentTabs('Pantry')+(items.length?items.map(({name,qty,unit})=>`<div class="row stock"><b>${esc(name)}</b><span>${esc(qty)} ${esc(unit)}</span></div>`).join(''):'<p>No pantry items yet.</p>')+syncBar())
}
function syncBar(){
 const status=state.food?'Last updated '+new Date(state.food.updated).toLocaleString():'Preview · Example recipes only'
 return `<div id=sync><small>${esc(status)}</small><p role=status>${esc(syncMessage||(state.sheet&&!token?"Reconnect to refresh.":""))}</p>
 <button class=wide onclick="sheetSetup()">${state.sheet?'Kitchen connection':'Connect kitchen'}</button></div>`
}
function sheetSetup(){
 show('Connect kitchen',`<p>Enter the private kitchen service address and read token once. This browser remembers both and keeps a copy of the last plan.</p>
 <form><label>Cloudflare Worker URL<input type=url required id=address placeholder="https://your-worker.workers.dev" value="${esc(state.sheet?.url||'')}"></label>
 <label>Read token<input type=password required minlength=32 autocomplete=off id=readToken></label>
 <p id=problem role=status></p><button class="wide primary" id=signin>Connect and refresh</button></form>
 <button class=wide onclick="meals()">Back to meals</button>
 ${state.sheet?'<button class=wide onclick="disconnectSheet()">Disconnect and clear cached food data</button>':''}`)
 $('form').onsubmit=async e=>{
  e.preventDefault()
  const url=new URL($('#address').value.trim()),message=$('#problem')
  if(url.protocol!=='https:'||!url.hostname.endsWith('.workers.dev')||url.username||url.password){
   message.textContent='Use your HTTPS workers.dev address.';return
  }
  message.textContent='Loading meals…'
  await refreshKitchen($('#readToken').value.trim(),{url:url.origin})
  if(modal.contains(message))message.textContent=syncMessage
 }
}
function disconnectSheet(){
 if(!confirm('Clear the food data from this browser?'))return
 token='';syncMessage='';delete state.sheet;delete state.food;save();meals()
}
function readSheet(data){
 const [days,recipes,pantry]=data.valueRanges.map(r=>(r.values||[]).filter(row=>row[0]?.trim()).map(row=>row.map(s=>s.trim())))
 const food={meals:{},recipes:recipes.map(([name,ingredients,steps])=>({name,ingredients,steps})),pantry:pantry.map(([name,qty='',unit=''])=>({name,qty,unit})),updated:Date.now()}
 for(const [date,...names] of days){
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||plusDays(date,0)!==date||food.meals[date])throw Error('dates')
  food.meals[date]=names
 }
 return food
}
async function refreshKitchen(access=token,config=state.sheet){
 if(!access||loading)return
 loading=true
 const previous=state.sheet
 try{
  const response=await fetch(config.url+'/kitchen',{headers:{Authorization:'Bearer '+access},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)})
  if(response.status===401){if(token===access)token='';throw Error('expired')}
  if(!response.ok)throw Error('sheet')
  const food=readSheet(await response.json())
  if(previous!==state.sheet||config!==previous&&!modal.open)return
  const changed=JSON.stringify({...food,updated:0})!==JSON.stringify({...state.food,updated:0})
  if(!changed&&access===token&&config===state.sheet&&!syncMessage)return
  state.food=food;state.sheet={...config,token:access};token=access;syncMessage=''
  save()
  if(modal.open&&$('#signin'))return meals()
  modal.liveRecipe?.()
 }catch(e){
  syncMessage=e.message==='expired'?'Reconnect to refresh.':e.message==='dates'?'Use one row per date in YYYY-MM-DD format.':'Refresh failed. Showing saved data. Check the service and sheet permissions.'
 }finally{loading=false}
 if(modal.open&&$('#sync')){
  const tab=$('.tabs .active').textContent,scroll=modal.scrollTop
  ;({Meals:meals,Recipes:recipes,Pantry:pantry})[tab]()
  modal.scrollTop=scroll
 }
}
function startKitchen(){token=state.sheet?.token||'';if(token)refreshKitchen()}
setInterval(()=>{if(!document.hidden&&token)refreshKitchen()},15000)

document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token)refreshKitchen()})
