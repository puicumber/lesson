async function inspectFile(base64){
 const buf=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
 const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
 const ok=v=>{if(!v)throw Error('Unsupported file')};
 let html;
 if(buf[0]===80&&buf[1]===75){
  const view=new DataView(buf.buffer),u16=n=>view.getUint16(n,true),u32=n=>view.getUint32(n,true);
  let end=buf.length-22;
  while(end>=0&&u32(end)!==0x06054b50)end--;
  ok(end>=0&&u16(end+10)<=100);
  const files=new Map();let total=0;
  for(let i=0,pos=u32(end+16);i<u16(end+10);i++){
   ok(u32(pos)===0x02014b50&&!(u16(pos+8)&1));
   const len=u16(pos+28),name=decode(buf.slice(pos+46,pos+46+len)),off=u32(pos+42),method=u16(pos+10),size=u32(pos+24),packed=u32(pos+20);
   pos+=46+len+u16(pos+30)+u16(pos+32);
   if(name.endsWith('/')||name.includes('__MACOSX'))continue;
   ok((total+=size)<=12000000&&!files.has(name)&&u32(off)===0x04034b50);
   const start=off+30+u16(off+26)+u16(off+28);
   const raw=buf.slice(start,start+packed);
   let bytes=raw;
   if(method===8){
    const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    bytes=new Uint8Array(size);let n=0;
    for(;;){const {value,done}=await reader.read();if(done)break;if(n+value.length>size){await reader.cancel();throw Error()}bytes.set(value,n);n+=value.length}
    ok(n===size)
   }else ok(method===0&&bytes.length===size);
   files.set(name,bytes)
  }
  const pages=[...files.keys()].filter(k=>/(^|\/)index\.html$/.test(k));ok(pages.length===1);
  html=decode(files.get(pages[0]));const root=pages[0].slice(0,-10);
  const types={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',webp:'image/webp',mp3:'audio/mpeg',wav:'audio/wav',mp4:'video/mp4',woff2:'font/woff2',woff:'font/woff'};
  for(const [path,bytes] of files){
   const mime=types[path.split('.').pop().toLowerCase()];if(!mime||!path.startsWith(root))continue;
   const name=path.slice(root.length);
   const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(new Blob([bytes],{type:mime}))});
   for(const [a,b] of [['"','"'],["'","'"],['(',')']])for(const pre of ['','./']){
    const parts=html.split(a+pre+name+b);ok(html.length+(parts.length-1)*url.length<18000000);html=parts.join(a+url+b)
   }
  }
 }else html=decode(buf);
 ok(/<(html|body|section|main|article)\b/i.test(html));
 const match=html.match(/<script\b[^>]*\bid=["']desk-questions["'][^>]*>([\s\S]*?)<\/script>/i);
 const questions=match?JSON.parse(match[1]):[];
 ok(Array.isArray(questions)&&questions.length<=100);
 for(const [q,options,index,why] of questions)ok(typeof q==='string'&&q.trim()&&Array.isArray(options)&&options.length>=2&&options.length<=12&&new Set(options).size===options.length&&options.every(v=>typeof v==='string'&&v.trim())&&Number.isInteger(index)&&index>=0&&index<options.length&&typeof why==='string');
 return {html,questions}
}
