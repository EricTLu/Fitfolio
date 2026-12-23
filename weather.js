// A reading belongs to the current page, never to a saved outfit or account.
let weatherF=()=>null, resetWeather=()=>{}
function weatherAdvice(f){
  if(f<42)return 'Cold · Midlayer and puffer'
  if(f<55)return 'Chilly · Midlayer and light jacket'
  if(f<68)return 'Cool · Add a midlayer'
  if(f<78)return 'Warm · Skip extra layers'
  return 'Hot · Tee and lightweight bottoms'
}
document.addEventListener('DOMContentLoaded',()=>{
  const dialog=$('#climate'), field=$('#degrees'), units=$('#units')
  const locate=$('#locate'), status=$('#conditions'), trigger=$('#weather')
  let controller
  let reading=null, automatic=false, timer, request=0, updated=0
  weatherF=()=>reading
  const fromF=f=>units.value==='F'?f:(f-32)*5/9
  const label=f=>Math.round(fromF(f))+'°'+units.value
  const value=()=>units.value==='F'?field.valueAsNumber:field.valueAsNumber*9/5+32
  function preview(){
    field.min=units.value==='F'?-112:-80
    field.max=units.value==='F'?140:60
    $('#suggestion').textContent=field.validity.valid?weatherAdvice(value())+'. Locked pieces stay on.':''
  }
  function display(){
    const text=reading===null?'Weather':(automatic?'Feels ':'')+label(reading)
    $('#forecastSource').hidden=!automatic
    trigger.querySelector('span').textContent=text
    trigger.classList.toggle('enabled',reading!==null)
    trigger.setAttribute('aria-label','Weather settings, '+text)
    status.textContent=reading===null?'Set the temperature to dress for the weather. Locked pieces stay on.':
      (automatic?'Local · Feels like ':'Manual · ')+label(reading)+' · '+weatherAdvice(reading)
    $('#clearWeather').hidden=reading===null
    locate.disabled=false
    locate.textContent=automatic?'Refresh local weather':'Use local weather'
  }
  function cancel(){
    request++
    controller?.abort()
    clearTimeout(timer)
  }
  resetWeather=()=>{
    cancel()
    reading=null
    automatic=false
    updated=0
    field.value=''
    preview()
    display()
  }
  window.addEventListener('pagehide',resetWeather)
  function apply(f,auto,background=false){
    clearTimeout(timer)
    reading=f
    automatic=auto
    updated=Date.now()
    if(auto)timer=setTimeout(refresh,1800000)
    display()
    if(!background){
      dialog.close()
      if(f!==null)shuffle()
      else renderFit()
    }else renderFit()
  }
  function refresh(){
    if(automatic&&!document.hidden&&!dialog.open&&Date.now()-updated>=1800000){
      updated=Date.now()
      lookup(true)
    }
  }
  document.addEventListener('visibilitychange',refresh)
  function lookup(background=false){
    controller?.abort()
    const ticket=++request
    locate.disabled=true
    status.textContent='Checking local weather…'
    function fail(){
      if(ticket!==request)return
      if(background){
        apply(null,false,true)
        notify('Weather unavailable. Enter a temperature.')
      }else{
        display()
        status.textContent='Couldn’t get local weather. Check location access or enter a temperature below.'
      }
    }
    if(!navigator.geolocation)return fail()
    navigator.geolocation.getCurrentPosition(async ({coords})=>{
      if(ticket!==request)return
      try{
        const params=new URLSearchParams({latitude:coords.latitude.toFixed(1),longitude:coords.longitude.toFixed(1),current:'apparent_temperature',temperature_unit:'fahrenheit'})
        controller=new AbortController()
        const timeout=setTimeout(()=>controllerForRequest.abort(),10000)
        const controllerForRequest=controller
        const response=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{signal:controller.signal,referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store',redirect:'error'})
        if(!response.ok)return fail()
        const f=(await response.json()).current?.apparent_temperature
        clearTimeout(timeout)
        if(!Number.isFinite(f))return fail()
        if(ticket===request)apply(Math.round(f),true,background)
      }catch{fail()}
    },fail,{timeout:12000,maximumAge:300000})
  }
  trigger.onclick=()=>{
    request++
    controller?.abort()
    if(automatic&&locate.disabled)updated=0
    field.value=reading===null?'':Number(fromF(reading).toFixed(1))
    preview()
    display()
    dialog.showModal()
  }
  $('#closeWeather').onclick=()=>dialog.close()
  dialog.onclose=()=>{request++;controller?.abort();refresh()}
  field.oninput=preview
  units.onchange=()=>{
    if(field.value!==''){
      const n=field.valueAsNumber
      field.value=Number((units.value==='F'?n*9/5+32:(n-32)*5/9).toFixed(1))
    }
    preview()
    if(!locate.disabled)display()
  }
  locate.onclick=()=>lookup()
  $('#manual').onsubmit=e=>{
    e.preventDefault()
    cancel()
    apply(value(),false)
  }
  $('#clearWeather').onclick=()=>{resetWeather();dialog.close();renderFit()}
  display()
})
