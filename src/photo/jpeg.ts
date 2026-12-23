// Match the largest canvas in expose(). Inspect the frame before passing
// untrusted bytes to the browser for a full decode.
const maxBytes=5*1024*1024
const maxSide=1920

// Only stuffed bytes and restart markers can appear inside scan data.
// Progressive JPEGs can have several scans, each with its own header.
function scanEnd(bytes:Uint8Array,start:number){
  let i=start
  while((i=bytes.indexOf(0xff,i))>=0){
    const next=bytes[i+1]
    if(next!==0&&!(next>=0xd0&&next<=0xd7))return i
    i+=2
  }
  throw Error('Truncated JPEG')
}

function checkJpeg(bytes:Uint8Array){
  const word=(i:number)=>bytes[i]*256+bytes[i+1]
  if(bytes.length>maxBytes||word(0)!==0xffd8)throw Error('Invalid JPEG')
  let components=0,scan=false
  let i=2
  while(i<bytes.length){
    if(bytes[i++]!==0xff)break
    while(bytes[i]===0xff)i++
    const marker=bytes[i++]
    if(marker===0xd9&&scan&&i===bytes.length)return
    const length=word(i),end=i+length
    if(!(length>=2&&end<=bytes.length))break
    if(marker>=0xc0&&marker<=0xc2){
      const height=word(i+3),width=word(i+5),count=bytes[i+7]
      if(components||bytes[i+2]!==8||length!==8+3*count||!count||count>4||
        !height||height>maxSide||!width||width>maxSide)break
      components=count
    }else if(marker===0xda){
      if(!bytes[i+2]||bytes[i+2]>components||length!==6+2*bytes[i+2])break
      scan=true
      i=scanEnd(bytes,end)
      if(i===end)break
      continue
    }else if(marker!==0xc4&&marker!==0xdb&&marker!==0xdd&&marker!==0xfe&&
      !(marker>=0xe0&&marker<=0xef))break
    i=end
  }
  throw Error('Invalid JPEG')
}

export function decodePrint(jpeg:unknown):ArrayBuffer{
  if(typeof jpeg!=='string'||jpeg.length>4*Math.ceil(maxBytes/3))throw Error('Invalid print')
  const binary=atob(jpeg)
  // atob alone accepts whitespace, missing padding and nonzero pad bits.
  if(binary.length>maxBytes||btoa(binary)!==jpeg)throw Error('Invalid base64')
  const bytes=new Uint8Array(binary.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
  checkJpeg(bytes)
  return bytes.buffer
}

export async function encodePrint(blob:Blob){
  if(blob.size>maxBytes)throw Error('Print too large')
  const bytes=new Uint8Array(await blob.arrayBuffer())
  checkJpeg(bytes)
  let binary=''
  for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(binary)
}
