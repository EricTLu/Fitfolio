const $ = selector => document.querySelector(selector)
const categories = ['Shirts','Bottoms','Shoes','Accessories','Jackets','Midlayers']
const wearOrder = [0,5,4,1,2,3]
const layerControls = [['Midlayers','#mid','Midlayer'],['Jackets','#layer','Jacket'],['Accessories','#accessory','Accessory']]
const themes = {'Casual':'sun','Movie night':'moon','Christmas':'gift','Halloween':'ghost','Date night':'heart','Surprise me':'sparkles'}
const samples=['Brown suede jacket','Cream cable knit sweater','Navy striped rugby shirt','Charcoal racing tee','Blue relaxed jeans','Tan pleated chinos','Black trousers','Olive cargo pants','Silver runners','White-and-green court sneakers','Black penny loafers','Brown suede boots','Green cap','Black sunglasses','Red beanie','Black crossbody bag']
const mocks=samples.map((name,i)=>({id:'demo-'+i,name,category:categories[[4,5,0,0,1,1,1,1,2,2,2,2,3,3,3,3][i]],src:'images/'+i+'.webp'}))
const items=[],uploads=[]
let saved=[],fit=[],personal=false,busy=false
function openWardrobe(data){
  resetWeather()
  personal=!!data
  $('#manage').hidden=!personal
  $('#clearDemo').hidden=personal
  const pieces=data?data.pieces:mocks
  items.splice(0,items.length,...pieces)
  uploads.splice(0,uploads.length,...(data?pieces:[]))
  const byId=new Map(items.map(i=>[i.id,i]))
  const first=c=>items.find(i=>i.category===c)?.id??null
  saved=(data?data.saved:closet.demoSaved()).filter(s=>s && typeof s.theme==='string'&&Object.hasOwn(themes,s.theme)&&Array.isArray(s.fit)&&s.fit.length<=6&&s.fit.some(Boolean)&&s.fit.every(id=>id===null||byId.has(id)))
    .map(s=>({theme:s.theme,fit:categories.map(c=>s.fit.find(id=>byId.get(id)?.category===c)??(c==='Shirts'?first(c):null))}))
  fit=categories.map(c=>['Jackets','Accessories'].includes(c)?null:first(c))
  theme='Casual'
  filter='All'
  query.value=''
  query.hidden=true
  $('#search').setAttribute('aria-expanded','false')
  $('#search i').innerHTML=icon('search')
  locked.clear()
  recentLooks.length=0
  $('#closet-name').textContent=data?data.name+'’s Closet':'Demo closet'
  $('#add').hidden=!personal
  $('#profile span').textContent=data?'Lock':'My closet'
  $('#profile i').innerHTML=icon(data?'lock-keyhole':'lock-open')
  $('#profile').setAttribute('aria-label',data?'Lock my closet':'My closet')
  $('#looks').replaceChildren()
  $('.choices').replaceChildren()
  $('#announcement').textContent=''
  $('#vibe').textContent=''
  $('#toast').textContent=''
  renderGrid()
  renderFit()
  show(0)
}
async function persist(pieces,looks){
  if(busy)return false
  busy=true
  try{
    if(personal)await closet.store(pieces,looks)
    else localStorage.setItem('fitfolio-demo-saved',JSON.stringify(looks))
    return true
  }catch(e){
    notify(e.name==='ConflictError'?'Closet changed in another tab. Reopen it.':'Couldn’t save. Check browser storage.')
    return false
  }finally{busy=false}
}
let theme='Casual', filter='All', page=0, timer
const locked = new Set()
const findItem = id=>items.find(item=>item.id===id)
const icon = name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
function notify(message){
  clearTimeout(timer)
  $('#toast').textContent=message
  $('#toast').classList.add('show')
  timer=setTimeout(()=>$('#toast').classList.remove('show'),2000)
}
function show(index){
  page=index
  $('#hero').hidden=index!==0||!items.length
  $('#closet').hidden=index===2
  $('#saved').hidden=index!==2
  document.querySelectorAll('nav button').forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-pressed',i===index)})
  if(index===2) renderSaved()
  for(const section of ['closet','saved']){
    const title=$('#'+section+' h2')
    title.setAttribute('role','heading')
    title.setAttribute('aria-level',index===0&&items.length?'2':'1')
  }
  document.title='Fitfolio — '+(index===2?'Saved fits':index===1||!items.length?'Closet':'Outfit picker')
  window.scrollTo(0,0)
}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{show(i);$(!i&&items.length?'#hero h1':i===2?'#saved h2':'#closet h2').focus({preventScroll:true})})
$('.brand').onclick=()=>show(0)
const trigger=$('.theme'), menu=$('#themes')
const options=Object.entries(themes).map(([name,symbol])=>{
  const option=document.createElement('button')
  option.setAttribute('role','menuitemradio')
  option.tabIndex=-1
  option.dataset.theme=name
  option.innerHTML='<i>'+icon(symbol)+'</i>'+name+'<i>'+icon('check')+'</i>'
  option.onclick=()=>{
    menu.hidePopover()
    trigger.focus({preventScroll:true})
    if(theme!==name){
      theme=name
      if(theme==='Date night'&&!locked.has('Accessories'))fit[categories.indexOf('Accessories')]=null
      shuffle()
    }
  }
  menu.append(option)
  return option
})
function positionMenu(){
  if(!menu.matches(':popover-open'))return
  const rect=trigger.getBoundingClientRect()
  const below=innerHeight-rect.bottom-20, above=rect.top-20
  const centered=Math.max(above,below)<menu.scrollHeight+2
  const flip=!centered && below<menu.scrollHeight+2 && above>below
  menu.style.maxHeight=(centered?innerHeight-24:flip?above:below)+'px'
  menu.style.top=(centered?(innerHeight-menu.offsetHeight)/2:flip?rect.top-10-menu.offsetHeight:rect.bottom+10)+'px'
  menu.style.left=(Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,rect.left+rect.width/2-menu.offsetWidth/2)))+'px'
  menu.style.transformOrigin=centered?'center':flip?'bottom':'top'
}
menu.addEventListener('toggle',()=>{
  const open=menu.matches(':popover-open')
  trigger.setAttribute('aria-expanded',open)
  if(open){
    positionMenu()
    menu.querySelector('[aria-checked=true]').focus({preventScroll:true})
  }
})
window.addEventListener('resize',positionMenu)
window.addEventListener('scroll',positionMenu,{passive:true})
trigger.onkeydown=e=>{
  if(['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault()
    menu.showPopover()
  }
}
menu.onkeydown=e=>{
  const index=options.indexOf(document.activeElement), n=options.length
  const next={ArrowDown:(index+1)%n,ArrowUp:(index+n-1)%n,Home:0,End:n-1}[e.key]
  if(typeof next==='number'){
    e.preventDefault()
    options[next].focus()
  }
  if(e.key==='Tab'){
    menu.hidePopover()
    trigger.focus({preventScroll:true})
  }
}
function shuffle(){
  const next=pickFit(theme,items,fit,locked,weatherF())
  if(next.every((id,i)=>id===fit[i]))notify('Unlock a piece for more options')
  fit=next
  renderFit()
  $('#announcement').textContent=wearOrder.map(i=>findItem(fit[i])?.name).filter(Boolean).join(', ')
}
$('#shuffle').onclick=shuffle
for(const [category,selector] of layerControls){
  const index=categories.indexOf(category)
  $(selector).onclick=()=>{
    if(!fit[index])return swap(category)
    locked.delete(category)
    fit[index]=null
    renderFit()
  }
}
const savedIndex=()=>saved.findIndex(s=>s.fit.join()===fit.join())
function renderFit(){
  for(const [category,selector,label] of layerControls){
    const active=Boolean(fit[categories.indexOf(category)])
    const button=$(selector)
    button.hidden=!items.some(i=>i.category===category)
    button.innerHTML=icon(active?'x':'plus')+label
    button.title=(active?'Remove ':'Add ')+label.toLowerCase()
    button.setAttribute('aria-label',button.title)
    button.classList.toggle('worn',active)
  }
  trigger.setAttribute('aria-label','Choose theme, '+theme)
  options.forEach(option=>option.setAttribute('aria-checked',option.dataset.theme===theme))
  $('#vibe').textContent=theme
  $('#mood').innerHTML=icon(themes[theme])
  const notes={
    'Christmas':!personal?'Cream knit · Green accents':fit[5]==='closet-2310'?'Red knit · Winter neutrals':fit[3]==='closet-new11'?'Holiday red · Yankees cap':'Try the red sweater or red-logo cap',
    'Date night':'Dark denim · Clean sneakers',
    'Movie night':'Soft layers · Relaxed fit',
    'Halloween':'Dark tones · Black or camo',
    'Surprise me':'A wider mix of colors and styles'
  }
  if(weatherF()!==null)notes[theme]=weatherAdvice(weatherF())
  $('.hint').innerHTML=notes[theme]?icon(themes[theme])+notes[theme]:icon('lock-keyhole')+'Lock pieces to keep them when you shuffle'
  const marked=savedIndex()>=0
  $('#save').disabled=!fit.some(Boolean)
  $('#save').setAttribute('aria-pressed',marked)
  $('#save').setAttribute('aria-label',marked?'Unsave fit':'Save fit')
  $('.stage').classList.toggle('pair',!fit[2]&&!fit[3])
  fit.forEach((id,index)=>{
    const item=findItem(id), category=categories[index]
    let slot=$('.p'+index)
    if(!item){slot?.remove();return}
    if(!slot){
      slot=document.createElement('div')
      slot.className='piece p'+index
      slot.innerHTML='<button class="product"><img></button><button class="round"><i></i></button>'
      $('#pieces').append(slot)
      slot.firstChild.onclick=()=>swap(category)
      slot.lastChild.onclick=()=>{
        if(locked.has(category))locked.delete(category)
        else locked.add(category)
        renderFit()
      }
    }
    const button=slot.firstChild, lock=slot.lastChild, pinned=locked.has(category)
    if(button.dataset.id!==id){
      button.dataset.id=id
      button.firstChild.src=item.src
      button.firstChild.alt='Change '+item.name+' ('+category+')'
      button.title=category+' · '+item.name
      button.getAnimations().forEach(a=>{a.cancel();a.play()})
    }
    lock.classList.toggle('locked',pinned)
    lock.firstChild.innerHTML=icon(pinned?'lock-keyhole':'lock-open')
    lock.title=(pinned?'Unlock ':'Lock ')+item.name
    lock.setAttribute('aria-label',lock.title)
  })
}
$('#save').onclick=async()=>{
  const i=savedIndex(), next=saved.slice()
  if(i>=0)next.splice(i,1)
  else next.unshift({theme,fit:fit.slice()})
  if(!await persist(uploads,next))return
  saved=next
  notify(i>=0?'Removed from saved':'Fit saved')
  renderFit()
}
function renderSaved(){
  const root=$('#looks')
  root.innerHTML=saved.length?'':'<p class="empty">Tap the bookmark on a fit to save it here.</p>'
  saved.forEach((s,index)=>{
    const card=document.createElement('article')
    card.innerHTML='<button class="look"></button><div class="row"><span></span><button aria-label="Remove saved fit"><i>'+icon('trash-2')+'</i></button></div>'
    card.querySelector('span').textContent=s.theme
    const description=s.theme+' fit '+(index+1)+', '+wearOrder.map(i=>findItem(s.fit[i])?.name).filter(Boolean).join(', ')
    card.querySelector('.row button').setAttribute('aria-label','Remove '+description)
    card.firstChild.setAttribute('aria-label','Wear '+description)
    wearOrder.map(i=>s.fit[i]).filter(Boolean).forEach(id=>{
      const img=new Image()
      img.src=findItem(id).src
      img.alt=findItem(id).name
      card.firstChild.append(img)
    })
    card.firstChild.onclick=()=>{
      theme=s.theme;fit=s.fit.slice();locked.clear();renderFit();show(0);$('#hero h1').focus()
    }
    card.querySelector('.row button').onclick=async()=>{
      const next=saved.filter(x=>x!==s)
      if(!await persist(uploads,next))return
      saved=next
      notify('Saved fit removed')
      renderSaved();renderFit()
      const buttons=document.querySelectorAll('#looks .row button')
      ;(buttons[Math.min(index,buttons.length-1)]||$('nav button:last-child')).focus()
    }
    root.append(card)
  })
}
const dialog=$('#swap')
dialog.querySelector('button').onclick=()=>dialog.close()
function swap(category){
  dialog.querySelector('h2').textContent=category
  $('.choices').replaceChildren(...items.filter(i=>i.category===category).map(i=>tile(i,true)))
  dialog.showModal()
}
function tile(item,choice=false){
  const card=document.createElement('button')
  card.className='tile'+(choice&&fit.includes(item.id)?' chosen':'')
  card.innerHTML='<span class="photo"><img alt=""></span><strong></strong><small></small>'
  card.querySelector('img').src=item.src
  card.querySelector('strong').textContent=item.name
  card.querySelector('small').textContent=item.category
  card.title='Wear '+item.name
  card.onclick=()=>{
    fit[categories.indexOf(item.category)]=item.id
    if(choice)dialog.close()
    renderFit();show(0)
    $('.p'+categories.indexOf(item.category)+' .product')?.focus({preventScroll:true})
  }
  return card
}
const query=$('input[type=search]')
function renderGrid(){
  const matches=items.filter(i=>(filter==='All'||i.category===filter)&&i.name.toLowerCase().includes(query.value.trim().toLowerCase()))
  $('#count').textContent=matches.length
  $('#results').textContent=matches.length?matches.length+' matching pieces in '+filter:'No matching pieces'
  $('#grid').replaceChildren(...matches.map(closetTile))
  if(!items.length)$('#grid').innerHTML='<p class="empty">Your closet is ready. Use Add item to start with a shirt, bottoms and shoes.</p>'
  else if(!matches.length)$('#grid').innerHTML='<p class="empty">No matching pieces. Try a different name or category.</p>'
  document.querySelectorAll('#filters button').forEach(b=>{
    b.hidden=b.textContent!=='All'&&!items.some(i=>i.category===b.textContent)
    b.setAttribute('aria-pressed',b.textContent===filter)
    b.classList.toggle('active',b.textContent===filter)
  })
}
for(const category of ['All',...wearOrder.map(i=>categories[i])]){
  const b=document.createElement('button')
  b.textContent=category
  b.onclick=()=>{filter=category;renderGrid()}
  $('#filters').append(b)
}
query.oninput=renderGrid
$('#search').onclick=()=>{
  query.hidden=!query.hidden
  $('#search').setAttribute('aria-expanded',!query.hidden)
  $('#search').setAttribute('aria-label',query.hidden?'Search closet':'Close search')
  query.value=''
  $('#search i').innerHTML=icon(query.hidden?'search':'x')
  if(!query.hidden)query.focus()
  renderGrid()
}
$('#add').onclick=async()=>{
  if(!personal)return closet.open()
  const item=await addPiece()
  if(!item||!personal)return
  if(!await persist([item,...uploads],saved))return
  uploads.unshift(item);items.unshift(item)
  filter='All';query.value='';renderGrid()
  fit[categories.indexOf(item.category)]=item.id
  renderFit();show(0);notify('Added to your closet')
}
$('#clearDemo').onclick=()=>{
  if(personal||!confirm('Remove all demo bookmarks in this browser?'))return
  try{localStorage.removeItem('fitfolio-demo-saved')}catch{return notify('Storage unavailable')}
  saved=[]
  renderSaved()
  renderFit()
  notify('Demo saves cleared')
}
openWardrobe(null)
closet.init()

function closetTile(item){
  const card=tile(item)
  if(!item.back&&!uploads.includes(item))return card
  const wrapper=document.createElement('div')
  wrapper.className='personal'
  if(item.back){
    const flip=document.createElement('button')
    flip.className='round flip'
    flip.innerHTML='<i>'+icon('rotate-ccw')+'</i>'
    let reversed=false
    const update=()=>{
      flip.title='Show '+(reversed?'front':'back')+' of '+item.name
      flip.setAttribute('aria-label',flip.title)
      card.querySelector('img').alt=reversed?'Back view':'Front view'
      card.querySelector('img').src=reversed?item.back:item.src
    }
    flip.onclick=()=>{
      reversed=!reversed
      update()
      if(!document.documentElement.classList.contains('paused')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        card.querySelector('img').animate([{transform:'rotateY(85deg)'},{transform:'rotateY(0)'}],{duration:260})
      }
    }
    update()
    wrapper.append(card,flip)
    if(!personal)return wrapper
  }
  const remove=document.createElement('button')
  remove.className='round'
  remove.innerHTML='<i>'+icon('trash-2')+'</i>'
  remove.setAttribute('aria-label','Delete '+item.name)
  remove.onclick=async()=>{
    const keep=saved.filter(s=>!s.fit.includes(item.id))
    if(!confirm('Delete '+item.name+(keep.length<saved.length?' and all saved fits containing it':'')+'?'))return
    if(!await persist(uploads.filter(x=>x!==item),keep))return
    saved=keep
    items.splice(items.indexOf(item),1)
    uploads.splice(uploads.indexOf(item),1)

    if(fit.includes(item.id)){
      locked.delete(item.category)
      fit[fit.indexOf(item.id)]=items.find(i=>i.category===item.category)?.id??null
    }
    if(!items.some(i=>i.category===filter))filter='All'
    renderFit()
    renderGrid()
    show(0)
    $('#add').focus()
  }
  if(!item.back)wrapper.append(card)
  wrapper.append(remove)
  return wrapper
}
