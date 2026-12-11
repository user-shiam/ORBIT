// Postcard: a PNG of the player's own system, composed from the live canvases on this device.
// Nothing is uploaded; the image is offered as a normal browser download.
const SIZE={width:1080,height:1350};

export function postcardFilename(name,date=new Date()){
  const slug=String(name||'my-system').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'my-system';
  return `orbit-${slug}-${date.toISOString().slice(0,10)}.png`;
}

export function postcardLines(g){
  const habitable=g.planets.filter(p=>p.surface==='habitable').length,rings=g.planets.filter(p=>p.ringMass>0).length;
  const facts=[`${g.planets.length} ${g.planets.length===1?'planet':'planets'}`,`${g.moons.length} ${g.moons.length===1?'moon':'moons'}`];
  if(rings)facts.push(`${rings} ${rings===1?'ring':'rings'}`);
  if(habitable)facts.push(`${habitable} living ${habitable===1?'world':'worlds'}`);
  return {title:String(g.name||'My system').slice(0,28),facts:facts.join(' · '),found:(n=>`${n} ${n===1?'discovery':'discoveries'}`)((g.discovered||[]).length)};
}

// sources: canvases in paint order (WebGL particles first, Canvas overlay on top).
export function drawPostcard(target,sources,g,{starName='',date=new Date()}={}){
  const c=target.getContext('2d');target.width=SIZE.width;target.height=SIZE.height;
  const bg=c.createRadialGradient(540,560,40,540,560,900);bg.addColorStop(0,'#123236');bg.addColorStop(1,'#050d11');c.fillStyle=bg;c.fillRect(0,0,SIZE.width,SIZE.height);
  const box={x:60,y:170,size:960};
  c.save();c.beginPath();c.roundRect(box.x,box.y,box.size,box.size,28);c.clip();c.fillStyle='#061216';c.fillRect(box.x,box.y,box.size,box.size);
  for(const s of sources){if(!s?.width||!s?.height)continue;const scale=Math.max(box.size/s.width,box.size/s.height),w=s.width*scale,h=s.height*scale;c.drawImage(s,box.x+(box.size-w)/2,box.y+(box.size-h)/2,w,h);}
  c.restore();
  c.strokeStyle='#d6b87666';c.lineWidth=2;c.beginPath();c.roundRect(box.x,box.y,box.size,box.size,28);c.stroke();
  const {title,facts,found}=postcardLines(g);
  c.fillStyle='#a6e2d2';c.font='600 26px Arial, sans-serif';c.letterSpacing='8px';c.fillText('ORBIT',60,92);
  c.fillStyle='#91a5a6';c.font='22px Arial, sans-serif';c.letterSpacing='3px';c.textAlign='right';c.fillText(date.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}).toUpperCase(),1020,92);c.textAlign='left';
  c.letterSpacing='0px';c.fillStyle='#e3eae3';c.font='64px Georgia, serif';c.fillText(title,60,1220);
  c.fillStyle='#e4c185';c.font='28px Arial, sans-serif';c.fillText([starName,facts].filter(Boolean).join(' · '),60,1272);
  c.fillStyle='#91a5a6';c.font='22px Arial, sans-serif';c.fillText(`${found} · made with gravity`,60,1312);
  return target;
}

export async function savePostcard(sources,g,options={}){
  const canvas=drawPostcard(document.createElement('canvas'),sources,g,options);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)return false;
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=postcardFilename(g.name,options.date);document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);return true;
}
