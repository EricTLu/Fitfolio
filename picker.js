// Style tags for the photographed pieces. Uploaded pieces use their names.
const wardrobeTags = {
  'demo-0':'brown suede','demo-1':'cream knit','demo-2':'navy collared',
  'demo-3':'black orange tee','demo-4':'blue jeans','demo-5':'tan chinos',
  'demo-6':'black trousers','demo-7':'green cargo','demo-8':'gray trainer',
  'demo-9':'white green clean','demo-10':'black loafers','demo-11':'brown boots',
  'demo-12':'green','demo-13':'black','demo-14':'red','demo-15':'black',
  2310:'red knit',2311:'black jogger',2312:'gray hoodie',2313:'black hoodie',
  2314:'gray crew',2315:'black jeans',2316:'gray jogger',2317:'camo cargo',
  2318:'blue track',af1:'white clean',panda:'black white dunk',monarch:'black trainer',
  blackcap:'black',new11:'navy red accent',new3:'black tee',new5:'white tee',
  new7:'black blue tee',new9:'white blue tee',navy:'navy collared',new10:'black quarter',
  guess:'navy puffer',denim:'blue denim',puffer:'black puffer'
}
function styleTags(item){
  const name=item.name.toLowerCase()
  const known=wardrobeTags[item.id.replace(/^closet-/,'')]
  if(known)return new Set(known.split(' '))
  const tags=new Set(name.split(/[^a-z]+/))
  for(const [pattern,key] of [
    [/grey/,'gray'],[/jeans/,'jeans'],[/jogger|sweatpant/,'jogger'],[/button|polo/,'collared'],
    [/sweater/,'knit'],[/crewneck/,'crew'],[/t-shirt/,'tee'],[/charcoal/,'black']
  ])if(pattern.test(name))tags.add(key)
  return tags
}

const recentLooks=[]
window.pickFit=function(theme,items,current=[],locked=new Set(),degrees=null){
  const tags=new Map(items.map(item=>[item.id,styleTags(item)]))
  const has=(id,key)=>tags.get(id)?.has(key)??false
  const holiday=theme==='Christmas'
  const pools=categories.map((category,i)=>{
    const pool=items.filter(item=>item.category===category).map(item=>item.id)
    if(locked.has(category)&&pool.includes(current[i]))return [current[i]]
    if(category==='Accessories'&&!current[i])return [null]
    if(category==='Jackets'&&(degrees===null?!current[i]:degrees>=55))return [null]
    if(category==='Midlayers'&&(degrees===null?!current[i]&&!holiday:degrees>=68))return [null]
    return pool.length?pool:[null]
  })
  // Apply theme requirements only where the closet and locks permit them.
  function prefer(index,test){
    const matches=pools[index].filter(test)
    if(matches.length)pools[index]=matches
  }
  // Locks win, then temperature, then the outfit theme.
  if(Number.isFinite(degrees)){
    if(degrees<42)prefer(4,id=>has(id,'puffer')||has(id,'parka'))
    else if(degrees<55)prefer(4,id=>has(id,'denim')||has(id,'lightweight'))
    if(degrees>=78)prefer(0,id=>has(id,'tee')||has(id,'tank'))
    if(degrees>=78)prefer(1,id=>has(id,'shorts')||has(id,'linen'))
    else if(degrees<55)prefer(1,id=>!has(id,'track')&&!has(id,'shorts'))
  }
  if(holiday){
    prefer(5,id=>has(id,'red')||has(id,'knit')&&id==='demo-1')
    if(!pools[5].some(id=>has(id,'red')))prefer(3,id=>has(id,'red'))
    prefer(1,id=>has(id,'jeans')||has(id,'jogger'))
    prefer(2,id=>has(id,'white'))
  }else if(theme==='Movie night'){
    prefer(1,id=>has(id,'jogger'))
    prefer(5,id=>has(id,'hoodie')||has(id,'crew'))
    prefer(0,id=>has(id,'tee'))
  }else if(theme==='Date night'){
    prefer(1,id=>has(id,'jeans'))
    prefer(2,id=>has(id,'white'))
    prefer(5,id=>has(id,'quarter')||has(id,'knit'))
    prefer(3,id=>has(id,'black'))
  }else if(theme==='Halloween'){
    prefer(0,id=>has(id,'black')||has(id,'orange'))
    prefer(5,id=>has(id,'black')||has(id,'orange'))
    prefer(1,id=>has(id,'black')||has(id,'camo'))
    prefer(2,id=>has(id,'black'))
    prefer(4,id=>has(id,'puffer'))
  }
  function score([shirt,pants,shoe,cap,jacket,mid]){
    const top=mid||shirt
    const jeans=has(pants,'jeans'), sport=has(pants,'track')||has(pants,'jogger')
    const smart=has(shirt,'collared'), camo=has(pants,'camo')
    const red=has(top,'red'), white=has(shoe,'white')
    let points=0
    if(degrees>=78){
      if(has(pants,'track'))points+=4
      if(has(shirt,'white'))points+=2
      if(camo||has(pants,'jogger'))points-=2
    }
    // Match the formality of the shirt, pants and shoes.
    if(smart)points+=jeans||has(pants,'trousers')||has(pants,'chinos')?3:-8
    if(has(shoe,'loafers'))points+=smart?3:-5
    if(has(shoe,'boots')&&has(jacket,'suede'))points+=2
    if(smart&&mid&&!has(mid,'quarter'))points-=6
    if(has(mid,'quarter'))points+=jeans?3:-3
    if(has(shoe,'trainer'))points+=sport||camo?2:-4
    if(has(jacket,'denim'))points+=jeans||has(mid,'hoodie')?2:-2
    if(has(jacket,'puffer')&&has(mid,'hoodie'))points-=3
    // Echo a visible color and keep statement pieces from competing.
    if(white&&(has(top,'white')||has(top,'gray')||red))points+=2
    if(has(shoe,'black')&&has(pants,'black'))points++
    if(has(cap,'red'))points+=red?2:has(jacket,'navy')?1:-2
    if(camo)points+=red||has(cap,'red')?-6:has(top,'black')?2:0
    if(has(pants,'track'))points+=has(top,'blue')||has(top,'gray')?3:red?-6:0
    if(has(mid,'hoodie')&&has(mid,'black')!==has(shirt,'black'))points+=2
    if(holiday){
      if(has(shoe,'clean'))points+=2
      if(jeans||has(pants,'gray'))points++
      if(has(jacket,'puffer'))points+=3
    }
    if(theme==='Date night')points+=smart?4:has(shirt,'white')?2:0
    if(theme==='Movie night'&&has(mid,'hoodie'))points+=2
    if(theme==='Halloween')points+=camo?2:has(shoe,'trainer')?2:0
    if(theme==='Casual'&&has(shirt,'tee'))points+=2
    return points
  }
  // A hidden tee swap alone shouldn't count as a fresh look.
  const visible=([shirt,pants,shoe,cap,jacket,mid])=>
    [mid||shirt,pants,shoe,cap,jacket].join('|')
  const previous=visible(current)
  const candidates=[]
  function build(i,ids){
    if(i===pools.length){
      const key=visible(ids)
      const repeat=recentLooks.indexOf(key)
      const rank=score(ids)-(repeat<0?0:4-repeat)
      candidates.push({ids,key,rank})
      return
    }
    for(const id of pools[i])build(i+1,[...ids,id])
  }
  // Bound CPU and memory even if all six categories grow large.
  const budget=6000
  if(pools.reduce((n,p)=>n*p.length,1)<=budget)build(0,[])
  else for(let i=0;i<budget;i++){
    build(pools.length,pools.map(pool=>pool[Math.floor(Math.random()*pool.length)]))
  }
  let choices=candidates.filter(c=>c.key!==previous)
  if(!choices.length)choices=candidates.filter(c=>c.ids.some((id,i)=>id!==current[i]))
  if(!choices.length)return current.slice()
  const best=choices.reduce((n,c)=>Math.max(n,c.rank),-Infinity)
  const shortlist=choices.filter(c=>c.rank>=best-(theme==='Surprise me'?6:3))
  const choice=shortlist[Math.floor(Math.random()*shortlist.length)]
  recentLooks.unshift(choice.key)
  recentLooks.length=Math.min(4,recentLooks.length)
  return choice.ids
}
