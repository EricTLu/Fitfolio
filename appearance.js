;(()=>{
  const root=document.documentElement
  const key='fitfolio-appearance'
  const modes=['light','dark','christmas']
  let mode=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'
  try{
    const saved=localStorage.getItem(key)
    if(modes.includes(saved))mode=saved
  }catch{}
  root.dataset.mode=mode
  document.addEventListener('DOMContentLoaded',()=>{
    const controls=document.querySelectorAll('.palette button')
    function apply(next){
      root.dataset.mode=next
      controls.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===next))
    }
    controls.forEach(b=>b.onclick=()=>{
      apply(b.dataset.mode)
      try{localStorage.setItem(key,b.dataset.mode)}catch{}
    })
    apply(mode)
    const scene=document.querySelector('#scenery')
    // Hang the lights along the same curve as the wire at every screen width.
    function decorate(){
      const width=scene.clientWidth
      if(!width)return
      const count=Math.ceil(width/49)
      const y=x=>5+20*Math.sin(x/width*Math.PI*3)**2
      const wire=Array.from({length:151},(_,i)=>i*width/150+','+y(i*width/150)).join(' ')
      const lights=Array.from({length:count},(_,i)=>{
        const x=(i+.5)*width/count
        const color=['#ffc96b','#ff7363','#b6ead1','#ffedac'][i%4]
        return '<g transform="translate('+x+' '+y(x)+') rotate('+(15*Math.cos(i*2))+')"><path d="M0 0v7" stroke="#071e1b" stroke-width="4"/><ellipse cy="11" rx="3.3" ry="5.5" fill="'+color+'" class="bulb"/></g>'
      }).join('')
      scene.innerHTML='<svg class="wire" width="100%" height="56"><polyline fill="none" stroke="#0a211d" stroke-width="2" points="'+wire+'"/>'+lights+'</svg>'
      for(let i=0;i<width/11;i++){
        const dot=document.createElement('b')
        dot.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;width:'+(1+Math.random()*3)+'px;animation-delay:-'+Math.random()*14+'s;animation-duration:'+(8+Math.random()*9)+'s'
        scene.append(dot)
      }
    }
    new ResizeObserver(decorate).observe(scene)
  })
})()
;(()=>{
  const key='fitfolio-pause'
  let paused=false
  try{paused=localStorage.getItem(key)==='yes'}catch{}
  document.documentElement.classList.toggle('paused',paused)
  document.addEventListener('DOMContentLoaded',()=>{
    const button=document.getElementById('motion')
    function update(){
      button.textContent=paused?'Resume motion':'Pause motion'
      document.documentElement.classList.toggle('paused',paused)
    }
    button.onclick=()=>{
      paused=!paused
      update()
      try{localStorage.setItem(key,paused?'yes':'no')}catch{}
    }
    update()
  })
})()
