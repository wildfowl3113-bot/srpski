/* Cards Studio: lazy editorial illustrations, based on original studio geometry
   and the project's existing licensed icon vectors. No additional external service. */
(function(g){
"use strict";
const root='studio-design.json',esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const ink='#302B43',palette=['#EA776A','#E1A06E','#EFC363','#B3BF83','#88AD79','#91C2C5','#B5CBEA','#BAACE6','#C9A3C4','#E5AFAF'];
const trim=(n,a,b)=>Math.max(a,Math.min(b,n));
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const hex=a=>'#'+a.map(x=>trim(Math.round(x),0,255).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
const luma=a=>.2126*a[0]+.7152*a[1]+.0722*a[2];
function recolor(raw){
 let s=raw.toLowerCase();if(s.length===4)s='#'+[...s.slice(1)].map(x=>x+x).join('');
 const a=rgb(s),mx=Math.max(...a),mn=Math.min(...a),d=mx-mn,l=luma(a);
 if(d<20){return hex(mix(rgb(l>225?'#FFFCF6':l<52?ink:'#9C91A4'),[l,l,l],.35))}
 if(l<38)return hex(mix(rgb(ink),a,.22));
 let h=(mx===a[0]?((a[1]-a[2])/d+6)%6:mx===a[1]?(a[2]-a[0])/d+2:(a[0]-a[1])/d+4)*60;
 // Keep natural hue and illumination, shift chroma to the established palette.
 let k=h<15?0:h<43?1:h<71?2:h<99?3:h<158?4:h<194?5:h<240?6:h<290?7:h<329?8:9;
 const v=rgb(palette[k]),vl=luma(v);
 if(l>vl)return hex(mix(v,rgb('#FFFCF6'),trim((l-vl)/(250-vl),0,.87)));
 return hex(mix(v,rgb(ink),trim((vl-l)/(vl-38),0,.82)));
}
function make(icons,scenes){
 let design=null,designPromise=null,serial=0,seq=0;
 const packs=new Map(),words=new Map(),covers=new Map(),wordScene=new Map(),cache=new Map(),recolored=new Map();
 scenes.forEach((s,j)=>s.w.forEach(w=>wordScene.set(w.w,{s,j})));
 const json=async f=>{const r=await fetch(f);if(!r.ok)throw new Error(f+' '+r.status);return r.json()};
 // Zero requests for the new artwork on initial catalogue load. Pilot packs have
 // an implicit course-order index, keeping the first lesson independent of the
 // bigger shared design. Failed requests are retryable and don't block learning.
 function pack(k){if(!packs.has(k)){packs.set(k,json('studio-pilot-'+k+'.json').then(x=>{for(const [w,b] of Object.entries(x.words))words.set(w,b);for(const [id,b] of Object.entries(x.scenes))covers.set(id,b);return true}).catch(()=>{packs.delete(k);return false}))}return packs.get(k)}
 function loadDesign(){if(!designPromise){designPromise=json(root).then(d=>{design=d;return true}).catch(()=>{designPromise=null;return false})}return designPromise}
 async function prepare(list){const loads=new Set();for(const w of list){const rec=wordScene.get(typeof w==='string'?w:w.w);if(rec)loads.add(rec.j<27?pack(Math.floor(rec.j/3)):loadDesign())}await Promise.all(loads)}
 function preload(s){if(!s)return;const rec=wordScene.get(s.w[0].w);if(rec?.j<27)void pack(Math.floor(rec.j/3));else void loadDesign()}
 const idSource=()=> 'cs'+(++serial).toString(36)+'_';
 function scoped(body){const prefix=idSource(),ids=new Map();body=body.replace(/\bid="([^"]+)"/g,(_,id)=>{const s=prefix+ids.size;ids.set(id,s);return 'id="'+s+'"'});for(const [id,s] of ids){body=body.split('url(#'+id+')').join('url(#'+s+')').split('href="#'+id+'"').join('href="#'+s+'"')}return body}
 function restyled(name){
  if(recolored.has(name))return recolored.get(name);
  let b=icons[name]||'';
  // Existing vector contours retain their semantic form. Remap color values
  // without touching XML IDs, path geometry, clipping, or link attributes.
  b=b.replace(/((?:fill|stroke|stop-color)=")(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})(")/g,(_,a,c,z)=>a+recolor(c)+z);
  recolored.set(name,b);return b;
 }
 const group=(t,b)=>'<g transform="'+t+'">'+b+'</g>',
  rect=(x,y,w,h,fill,rx=2,stroke='none',sw=.4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>',
  ellipse=(x,y,rx,ry,fill,opacity=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" opacity="'+opacity+'"/>',
  circ=(x,y,r,fill,stroke='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".4"/>',
  path=(d,fill,stroke='none',sw=.4)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round"/>';
 function unit(name){
  if(design?.drawings[name])return scoped(design.drawings[name]);
  const b=restyled(name);
  if(!b)return path('M8 7H24V25H8Z','#B5CBEA',ink,.5)+path('M11 12h10m-10 4h8m-8 4h10','none',ink,.65);
  // 0.36-unit outside contour (approximately one and a half pixels on a card);
  // alpha morphology avoids drawing borders on gradients or internal details.
  // Use a unique ID for every inline SVG (including two matching-game cards).
  const id=idSource()+'outline';
  return '<defs><filter id="'+id+'" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius=".27" result="border"/><feFlood flood-color="'+ink+'" result="color"/><feComposite in="color" in2="border" operator="in" result="line"/><feMerge><feMergeNode in="line"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#'+id+')">'+scoped(b)+'</g>';
 }
 function object(name,x,y,size){return group('translate('+(x-size/2)+' '+(y-size/2)+') scale('+(size/32)+')',unit(name))}
 const symbols=/arrow|check-mark|cross-mark|question-mark|exclamation-mark|plus|minus|repeat-button|warning|prohibited|no-entry|keycap/;
 function concept(c){
  if(words.has(c.w))return words.get(c.w);
  if(!design)return null;
  const list=(design.override[c.w]?.split('|')||c.x||[c.i]).filter(Boolean),n=list.length;
  if(n===1)return ellipse(16,29,9.9,.95,ink,.08)+object(list[0],16,15.4,28);
  let body='';
  // Combine semantic elements in one image rather than the old row of
  // independent emoji. Signs become an annotation; comparisons keep peers
  // the same size; three objects have a single visual hierarchy.
  if(n===2&&symbols.test(list[1])&&!symbols.test(list[0])){
    body=ellipse(14,28,8.8,.9,ink,.07)+object(list[0],13.1,17,24.6)+circ(25,7.7,6.1,'#FFFCF6','#CEC1DF')+object(list[1],25,7.7,11);
  }else if(n===2&&symbols.test(list[0])&&!symbols.test(list[1])){
    body=ellipse(18,28,9,.9,ink,.07)+object(list[1],18.8,17,24.6)+circ(6.8,7.7,6.1,'#FFFCF6','#CEC1DF')+object(list[0],6.8,7.7,11);
  }else if(n===2){
    const relation=/^(одинаков|сравн|похож|разн|вместе|двое|оба|отлич|между|близ|среди)/.test(c.ru.toLowerCase());
    body=path('M5 25Q16 27 27 25','none','#C5B6D8',.6)+ellipse(8,26,5,.7,ink,.07)+ellipse(24,26,5,.7,ink,.07);
    if(relation){body+=object(list[0],8.7,15.2,17.0)+object(list[1],23,15.2,17.0)}
    else{body+=path('M14 18Q19 19 22 13','none','#9783B5',.55)+object(list[0],11.2,17.3,20.6)+circ(24,8,6.7,'#FFFCF6','#D4C7DF')+object(list[1],24,8,12.3)}
  }else{
    body=path('M6 8Q16 24 26 8M6 8Q16 3 26 8','none','#BAACD0',.65)+circ(6.9,8,6.4,'#FFFCF6','#DBD0E6')+circ(25.1,8,6.4,'#FFFCF6','#DBD0E6')+object(list[0],16,20,20.6)+object(list[1],6.9,8,11.9)+object(list[2],25.1,8,11.9);
    if(n>3)body+=object(list[3],25,25,11);
  }
  return body;
 }
 function word(c){const b=concept(c);return b?'<svg viewBox="0 0 32 32" data-card-art="true" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+scoped(b)+'</svg>':null}
 function scene(s,part){
  const k=s.id+':'+part;if(covers.has(k))return covers.get(k);
  if(!design)return null;
  const items=s.w.slice(part*5,part*5+5);
  const [bg,layout]=design.theme[s.id]||[s.bg==='nature'?'outdoor':s.bg==='street'?'city':'room','panel'];
  let body=design.backdrops[bg]||design.backdrops.room;
  // 400 x 250: five generous tap targets, even on the narrowest phone.
  // Physical scenes use a shared shelf/desk or a picnic/road foreground; abstract
  // words use contextual speech/resource panels, not literal floating objects.
  let slots=part?[[62,94,84],[200,94,84],[338,94,84],[124,198,96],[277,198,96]]:[[67,92,86],[200,92,86],[333,92,86],[123,196,96],[278,196,96]];
  if(layout==='ground')slots=part?[[59,108,81],[200,84,92],[343,109,83],[128,198,104],[283,204,92]]:[[63,103,91],[199,82,90],[339,106,86],[117,201,98],[283,196,104]];
  else if(layout==='shelf')slots=part?[[62,93,85],[200,93,86],[338,93,84],[125,192,99],[276,192,99]]:[[63,92,87],[200,92,90],[337,92,87],[123,191,100],[278,191,100]];
  else if(layout==='desk')slots=part?[[59,92,84],[200,91,84],[340,92,84],[124,193,103],[277,194,103]]:[[63,91,86],[200,91,86],[337,91,86],[124,192,102],[276,192,102]];
  let hs={};
  if(layout==='shelf'){
    body+=rect(8,125,384,8,'#D0AA89',3,'#A88D90',1.4)+rect(9,228,382,11,'#D0AA89',4,'#A88D90',1.4)
  }else if(layout==='ground'){
    if(bg==='animals'||bg==='weather'||bg==='outdoor')body+=path('M0 156Q70 142 120 161Q205 182 268 151Q330 130 400 162V250H0Z','#C8D7AD','none');
    else if(bg==='city'||bg==='transport'||bg==='streets')body+=path('M0 171H400V250H0Z','#B8AFB8','none')+path('M0 216h50m30 0h50m30 0h50m30 0h50m30 0h50','none','#F4EDE0',2.1);
  }else if(layout==='desk'){
    body+=path('M13 129H387L399 250H1Z','#E1C2A3','#AF979D',1.4)+path('M1 235H399','none','#C5A38A',2)
  }
  for(let i=0;i<5;i++){
    let [x,y,size]=slots[i];
    if(layout==='panel'){
      body+=rect(x-size/2-7,y-size/2-3,size+14,size+8,'#FBF4E9',13,'#B5A5C6',1.4);
      body+=path('M'+(x-size/2+5)+' '+(y+size/2+3)+'l-2 8 16 -8','#FBF4E9','#B5A5C6',1.3);
    }else{
      // A pale contextual surface preserves contrast against scenery. It is
      // deliberately unobtrusive, not a tile with a label.
      body+=ellipse(x,y+size*.38,size*.49,5,'#5A445B',.16);
      if(i<3&&layout==='desk')body+=rect(x-size/2-4,y-size/2+2,size+8,size+2,'#FCF7EB',9,'#D9C9D5',1.05);
    }
    const b=concept(items[i]);
    if(!b)return null;
    body+=group('translate('+(x-size/2)+' '+(y-size/2)+') scale('+(size/32)+')',scoped(b));
    hs[items[i].w]=[x,y-size*.50-4];
  }
  return {title:s.t+' · Часть '+(part+1),svg:'<svg viewBox="0 0 400 250" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>',hotspots:hs};
 }
 return {prepare,preload,word,scene,has:w=>words.has(w)||!!design,stats:()=>({pilotWords:words.size,pilotScenes:covers.size,designLoaded:!!design})}
}
g.CardsStudio={create:make};
})(window);
