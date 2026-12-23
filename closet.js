// Local-only prototype. No username, passphrase or wardrobe is sent to a server.
const closet=(()=>{
  const encoder=new TextEncoder()
  let db,key,id,salt,name,version,creating=true
  const random=n=>crypto.getRandomValues(new Uint8Array(n))
  function readList(k){
    try{const v=JSON.parse(localStorage.getItem(k));return Array.isArray(v)?v:[]}catch{return []}
  }
  function connect(){
    if(db)return Promise.resolve(db)
    return new Promise((resolve,reject)=>{
      const r=indexedDB.open('fitfolio-closets',1)
      r.onupgradeneeded=()=>r.result.createObjectStore('profiles')
      r.onsuccess=()=>{db=r.result;resolve(db)}
      r.onerror=()=>reject(r.error)
    })
  }
  async function get(k){
    const connection=await connect()
    return new Promise((resolve,reject)=>{
      const r=connection.transaction('profiles').objectStore('profiles').get(k)
      r.onsuccess=()=>resolve(r.result)
      r.onerror=()=>reject(r.error)
    })
  }
  async function derive(pass,seed){
    const material=await crypto.subtle.importKey('raw',encoder.encode(pass),'PBKDF2',false,['deriveKey'])
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:seed},material,
      {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  }
  async function store(pieces,saved){
    if(pieces.length>300||saved.length>3000)throw Error('limit')
    if(pieces.length>uploads.length)validate(pieces)
    const iv=random(12)
    const plain=encoder.encode(JSON.stringify({name,pieces,saved}))
    if(plain.length>64000000)throw new Error('size')
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain)
    const next=version+1
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('profiles','readwrite')
      const profiles=tx.objectStore('profiles')
      const request=profiles.get(id)
      request.onsuccess=()=>{
        if((request.result?.version??0)!==version||(version&&!sameSalt(request.result.salt))){
          reject(new DOMException('Reopen closet','ConflictError'))
          tx.abort()
          return
        }
        profiles.put({iv,salt,data,version:next},id)
      }
      tx.oncomplete=resolve
      tx.onabort=()=>reject(tx.error)
    })
    version=next
  }
  function validate(rows){
    if(!Array.isArray(rows)||rows.length>300)throw Error('count')
    let pixels=0
    const seen=new Set()
    return rows.map(({id,name,category,src,back})=>{
      if(category==='Tops')category=/jacket|coat|puffer/i.test(name)?'Jackets':/hoodie|sweater|crewneck|sweatshirt|quarter.zip/i.test(name)?'Midlayers':'Shirts'
      if(typeof id!=='string'||!/^(piece|closet)-[a-zA-Z0-9-]{1,80}$/.test(id)||seen.has(id)||
        typeof name!=='string'||!name.trim()||name.length>60||!categories.includes(category))throw new Error('format')
      pixels+=storedPixels(src)+(back==null?0:storedPixels(back))
      if(pixels>120000000)throw Error('total size')
      seen.add(id)
      return {id,name,category,src,back}
    })
  }
  function mode(create){
    creating=create
    $('#setup').hidden=!create
    $('#repeat').required=create
    $('#secret').autocomplete=create?'new-password':'current-password'
    $('#intro').textContent=create?'Your passphrase encrypts this closet in this browser. No cloud sync or password recovery.':'Enter the name and passphrase for a closet created in this browser.'
    $('#enter').textContent=create?'Create local closet':'Unlock closet'
    $('#toggleSetup').textContent=create?'Unlock an existing closet':'Create a local closet'
    $('#vaultMessage').textContent=''
    $('#secret').value=$('#repeat').value=''
    $('#importFile').value=''
  }
  function open(){
    let returning=false
    try{returning=localStorage.getItem('fitfolio-local')==='yes'}catch{}
    mode(!returning)
    $('#legacy').hidden=!readList('drape-uploads').length&&!readList('drape-saved').length
    $('#vault').showModal()
  }
  const idleTime=15*60*1000
  let deadline=0,alarm,channel,pending=false
  function touch(){
    if(!personal||$('#idle').open)return
    deadline=Date.now()+idleTime
    clearTimeout(alarm)
    alarm=setTimeout(checkTime,idleTime-60000)
  }
  function checkTime(){
    if(!personal)return
    clearTimeout(alarm)
    const remaining=deadline-Date.now()
    if(remaining<=0)return lock()
    if(remaining<=60000){
      if(!$('#idle').open)$('#idle').showModal()
      alarm=setTimeout(checkTime,remaining)
    }else alarm=setTimeout(checkTime,remaining-60000)
  }
  function lock(send=true){
    if(!personal)return
    if(send){
      channel?.postMessage('lock')
      if(!channel)try{localStorage.setItem('fitfolio-lock',String(Date.now()))}catch{}
    }
    resetWeather()
    if(busy){
      if(!pending){
        pending=true
        document.body.inert=true
        document.body.style.visibility='hidden'
        const wait=setInterval(()=>{
          if(busy)return
          clearInterval(wait)
          pending=false
          lock(false)
          document.body.inert=false
          document.body.style.visibility=''
        },50)
      }
      return
    }
    clearTimeout(alarm)
    document.querySelectorAll('dialog[open]').forEach(d=>d.close())
    if($('#themes').matches(':popover-open'))$('#themes').hidePopover()
    key=id=salt=name=version=null
    openWardrobe(null)
    $('#manageStatus').textContent=''
    $('#profile').focus()
    notify('Closet locked')
  }
  function installControls(){
    try{
      channel=new BroadcastChannel('fitfolio-session')
      channel.onmessage=e=>{if(e.data==='lock')lock(false)}
    }catch{}
    window.addEventListener('storage',e=>{if(e.key==='fitfolio-lock')lock(false)})
    for(const event of ['pointerdown','keydown','wheel','input']){
      document.addEventListener(event,()=>{
        if(personal&&Date.now()>=deadline)checkTime()
        else touch()
      },{capture:true,passive:true})
    }
    document.addEventListener('visibilitychange',checkTime)
    window.addEventListener('pagehide',()=>lock(false))
    $('#continue').onclick=()=>{$('#idle').close();touch()}
    $('#idle').oncancel=e=>{e.preventDefault();$('#continue').click()}
    $('#lockNow').onclick=()=>lock()
    const settings=$('#settings'),status=$('#manageStatus')
    $('#manage').onclick=()=>{
      if(!personal||busy)return
      $('#oldData').hidden=!readList('drape-uploads').length&&!readList('drape-saved').length
      status.textContent=''
      settings.showModal()
    }
    $('#closeSettings').onclick=()=>settings.close()
    $('#backup').onclick=async()=>{
      if(!personal||busy)return
      busy=true
      try{
        const record=await get(id)
        if(record?.version!==version||!sameSalt(record.salt))throw Error('changed')
        const link=document.createElement('a')
        link.href=URL.createObjectURL(new Blob(['FFB1',record.salt,record.iv,record.data],{type:'application/octet-stream'}))
        link.download='Fitfolio-'+new Date().toISOString().slice(0,10)+'.ffbackup'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),30000)
        status.textContent='Backup requested. Check your downloads and test a restore before deleting anything.'
      }catch{status.textContent='Could not export. Lock and reopen your closet, then retry.'}
      finally{busy=false}
    }
    $('#eraseOld').onclick=()=>{
      if(!personal||busy||!confirm('Permanently remove the previous unencrypted uploads and saved fits shared by this browser? Verify your backups first.'))return
      try{
        localStorage.removeItem('drape-uploads')
        localStorage.removeItem('drape-saved')
        $('#oldData').hidden=true
        status.textContent='Previous local copies removed.'
        $('#backup').focus()
      }catch{status.textContent='Could not clear all older records.'}
    }
    $('#deleteProfile').onclick=async()=>{
      if(!personal||busy||!confirm('Permanently delete “'+name+'” and its saved outfits from this browser? You will need a backup to restore it.'))return
      busy=true
      try{
        await new Promise((resolve,reject)=>{
          const tx=db.transaction('profiles','readwrite')
          const profiles=tx.objectStore('profiles')
          const read=profiles.get(id)
          read.onsuccess=()=>{
            if(read.result?.version!==version||!sameSalt(read.result.salt))return tx.abort()
            profiles.delete(id)
          }
          tx.oncomplete=resolve
          tx.onabort=()=>reject(tx.error)
        })
        busy=false
        lock()
        notify('Local closet deleted')
      }catch{status.textContent='Could not delete. Reopen your closet and try again.'}
      finally{busy=false}
    }
  }
  function sameSalt(value){
    return value.length===salt.length&&value.every((n,i)=>n===salt[i])
  }

  function init(){
    const dialog=$('#vault'),form=$('#unlockForm')
    $('#profile').onclick=()=>personal?lock():open()
    installControls()
    window.addEventListener('pageshow',e=>{if(e.persisted&&personal)location.reload()})
    $('#toggleSetup').onclick=()=>mode(!creating)
    $('#leave').onclick=()=>dialog.close()
    dialog.oncancel=e=>{if(busy)e.preventDefault()}
    dialog.onclose=()=>form.reset()
    form.onsubmit=async e=>{
      e.preventDefault()
      if(busy)return
      const message=$('#vaultMessage')
      name=$('#owner').value.trim()
      if(!name){message.textContent='Enter a closet name.';return}
      const pass=$('#secret').value
      if(creating&&pass!==$('#repeat').value){message.textContent='Passphrases do not match.';return}
      busy=true
      message.textContent='Opening closet…'
      const controls=[...dialog.querySelectorAll('input,button')]
      controls.forEach(el=>el.disabled=true)
      let error='Browser storage unavailable. Try a regular browser window.'
      try{
        id=await crypto.subtle.digest('SHA-256',encoder.encode(name.normalize('NFC').toLowerCase()))
        const record=await get(id)
        let data
        if(creating){
          if(record){error='Name already in use on this browser. Try unlocking it.';throw new Error()}
          const file=$('#importFile').files[0]
          error='Use a valid wardrobe file up to 24 MB or an encrypted backup with its original passphrase.'
          let bundle={pieces:[],saved:[]}
          if(file&&file.name.toLowerCase().endsWith('.ffbackup')){
            if(file.size>64000048)throw Error('backup size')
            const bytes=new Uint8Array(await file.arrayBuffer())
            if(new TextDecoder().decode(bytes.slice(0,4))!=='FFB1')throw Error('version')
            const backupKey=await derive(pass,bytes.slice(4,20))
            const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(20,32)},backupKey,bytes.slice(32))
            bundle=JSON.parse(new TextDecoder().decode(raw))
          }else if(file){
            if(file.size>24000000)throw Error('size')
            bundle=JSON.parse(await file.text())
            if(bundle.version!==1)throw Error('version')
            bundle.saved=[]
          }
          const old=$('#includeOld').checked
          if(!Array.isArray(bundle.pieces)||bundle.pieces.length>300||!Array.isArray(bundle.saved))throw Error('format')
          data={name,pieces:validate([...bundle.pieces,...(old?readList('drape-uploads'):[])]),saved:[...bundle.saved,...(old?readList('drape-saved'):[])]}
          error='Could not create the closet. Check storage and try again.'
          salt=random(16)
          version=0
          key=await derive(pass,salt)
          // Only persist saved fits from recognized themes with plain item IDs.
          data.saved=data.saved.filter(s=>s&&typeof s.theme==='string'&&Object.hasOwn(themes,s.theme)&&Array.isArray(s.fit)&&s.fit.length<=6&&s.fit.every(i=>i===null||typeof i==='string'))
          await store(data.pieces,data.saved)
        }else{
          error='Could not unlock. Check your closet name, browser and passphrase.'
          if(!record)throw new Error()
          salt=record.salt
          version=record.version
          key=await derive(pass,salt)
          const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv},key,record.data)
          data=JSON.parse(new TextDecoder().decode(plain))
          data.pieces=validate(data.pieces)
          name=data.name
        }
        try{localStorage.setItem('fitfolio-local','yes')}catch{}
        openWardrobe(data)
        touch()
        dialog.close()
      }catch{
        key=id=salt=name=version=null
        message.textContent=error
      }finally{
        controls.forEach(el=>el.disabled=false)
        busy=false
      }
    }
  }
  return {store,open,init,demoSaved:()=>readList('fitfolio-demo-saved')}
})()
