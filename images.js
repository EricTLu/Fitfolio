// Inspect image dimensions before asking the browser to allocate decoded pixels.
function imagePixels(bytes,stored=false){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const word=(i)=>v.getUint16(i), tag=(i)=>v.getUint32(i)
  let w,h
  if(!stored&&tag(0)===0x89504e47&&tag(4)===0x0d0a1a0a&&tag(12)===0x49484452){
    w=tag(16);h=tag(20)
    for(let i=8;i+8<=bytes.length;i+=tag(i)+12){
      if(tag(i+4)===0x6163544c)throw Error('animation')
      if(tag(i+4)===0x49444154)break
    }
  }else if(tag(0)===0x52494646&&tag(8)===0x57454250){
    if(tag(12)===0x56503858){
      if(bytes[20]&2)throw Error('animation')
      w=1+(v.getUint32(24,true)&0xffffff)
      h=1+(v.getUint32(26,true)>>>8)
    }else if(tag(12)===0x5650384c){
      const size=v.getUint32(21,true)
      w=(size&16383)+1;h=((size>>>14)&16383)+1
    }else if(tag(12)===0x56503820){
      w=v.getUint16(26,true)&16383;h=v.getUint16(28,true)&16383
    }
  }else if(word(0)===0xffd8){
    let pos=2
    while(pos+4<bytes.length&&bytes[pos]===255){
      while(bytes[pos]===255)pos++
      const marker=bytes[pos++]
      if(marker===0xda||marker===0xd9)break
      const len=word(pos)
      if(len<2)break
      if([192,193,194].includes(marker)){
        h=word(pos+3);w=word(pos+5);break
      }
      pos+=len
    }
  }
  if(!w||!h||Math.max(w,h)>(stored?4096:16384)||w*h>(stored?4000000:60000000))throw Error('dimensions')
  return w*h
}
function storedPixels(src){
  if(typeof src!=='string'||src.length>4000000||!/^data:image\/(jpeg|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(src))throw Error('format')
  const raw=atob(src.slice(src.indexOf(',')+1))
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
  if(src.startsWith('data:image/jpeg')!==(bytes[0]===255))throw Error('type')
  return imagePixels(bytes,true)
}
