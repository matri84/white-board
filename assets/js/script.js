const W=1600,H=900,$=s=>document.querySelector(s);
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const RANGE={pen:[1,30,'ضخامت'],eraser:[10,120,'اندازه پاک‌کن'],text:[14,100,'اندازه قلم']};
const sizes={pen:5,eraser:40,text:32};
let color='#1b2a6b',tool='pen',pages=[],cur=0,active=null,scale=1,drawing=false,last,mid;
const stage=$('#stage'),wrap=$('#wrap'),curEl=$('#cur');

/* ---------- چیدمان تمام‌صفحه ---------- */
function fit(){
  const w=wrap.clientWidth-24,h=wrap.clientHeight-24;
  scale=Math.min(w/W,h/H);
  stage.style.transform=`scale(${scale})`;
  stage.style.left=(wrap.clientWidth-W*scale)/2+'px';
  stage.style.top=(wrap.clientHeight-H*scale)/2+'px';
}
addEventListener('resize',fit);

const pt=e=>{const r=stage.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]};

/* ---------- صفحه‌ها ---------- */
function newPage(){
  const el=document.createElement('div');el.className='page';
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const il=document.createElement('div');il.className='il';
  const tl=document.createElement('div');tl.className='tl';
  el.append(il,cv,tl);stage.append(el);
  const p={el,cv,ctx:cv.getContext('2d'),tl,il};
  bind(p);pages.push(p);return p;
}
function show(i){
  cur=i;pages.forEach((p,j)=>{p.el.classList.toggle('on',j===i);p.el.classList.toggle('edit-images',tool==='select');});
  setActive(null);
  $('#lbl').textContent=`صفحه ${fa(i+1)} از ${fa(pages.length)}`;
  $('#prev').disabled=i===0;$('#next').disabled=i===pages.length-1;
  $('#del').disabled=pages.length===1;
  const d=$('#dots');d.innerHTML='';
  pages.forEach((_,j)=>{const b=document.createElement('button');b.className='dot'+(j===i?' on':'');b.textContent=fa(j+1);b.onclick=()=>show(j);d.append(b)});
}

/* ---------- نقاشی ---------- */
function bind(p){
  const cv=p.cv,ctx=p.ctx;
  const seg=(a,b)=>{
    ctx.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';
    ctx.strokeStyle=color;ctx.lineWidth=sizes[tool];ctx.lineCap=ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(mid[0],mid[1]);
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    ctx.quadraticCurveTo(a[0],a[1],m[0],m[1]);ctx.stroke();mid=m;
  };
  cv.addEventListener('pointerdown',e=>{
    const r=stage.getBoundingClientRect();p.rect=r;const q=[(e.clientX-r.left)/scale,(e.clientY-r.top)/scale];
    if(tool==='image'||tool==='select')return;
    if(tool==='text'){addText(p,q[0],q[1]);e.preventDefault();return}
    setActive(null);
    drawing=true;cv.setPointerCapture(e.pointerId);
    last=mid=q;
    ctx.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(q[0],q[1],sizes[tool]/2,0,7);ctx.fill();
  });
  cv.addEventListener('pointermove',e=>{
    const r=p.rect||stage.getBoundingClientRect();const events=drawing&&e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const ev of (events.length?events:[e])){const q=[(ev.clientX-r.left)/scale,(ev.clientY-r.top)/scale];if(drawing){seg(last,q);last=q;}if(ev===events[events.length-1])moveCur(q);}
  });
  const up=()=>{drawing=false};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('pointerleave',()=>{if(!drawing)curEl.style.display='none'});
}
function moveCur(q){
  if(tool==='text'||tool==='image'||tool==='select'){curEl.style.display='none';return}
  const s=sizes[tool];
  Object.assign(curEl.style,{display:'block',left:q[0]+'px',top:q[1]+'px',width:s+'px',height:s+'px',
    background:tool==='eraser'?'rgba(255,255,255,.7)':color,border:tool==='eraser'?'2px solid #8a90a8':'0'});
}

/* ---------- تصاویر ---------- */
$('#upload').onchange=e=>{
 const f=e.target.files[0];if(!f)return;
 const img=new Image(),url=URL.createObjectURL(f);
 img.onload=()=>{URL.revokeObjectURL(url);const p=pages[cur],b=document.createElement('div');b.className='ib';
 const w=Math.min(500,img.naturalWidth,W),h=w*img.naturalHeight/img.naturalWidth;
 Object.assign(b.style,{left:'550px',top:Math.max(35,(H-h)/2)+'px',width:w+'px',height:h+'px'});
 b.innerHTML='<div class="ctl"><span class="mv" title="جابه‌جایی">✥</span><span class="x" title="حذف">✕</span></div>'+['n','s','e','w','nw','ne','sw','se'].map(d=>'<span class="resize" data-dir="'+d+'" title="تغییر اندازه"></span>').join('');
 b.prepend(img);p.il.append(b);
 b.addEventListener('pointerdown',ev=>{setActive(b);if(ev.target===b||ev.target===img)startDrag(ev,b,null);});
 b.querySelector('.x').onclick=()=>{b.remove();setActive(null)};
 const startDrag=(ev,handle,dir)=>{ev.stopPropagation();ev.preventDefault();setActive(b);handle.setPointerCapture(ev.pointerId);const sx=ev.clientX,sy=ev.clientY,ox=b.offsetLeft,oy=b.offsetTop,ow=b.offsetWidth,oh=b.offsetHeight,k=1/scale;const move=e=>{const dx=(e.clientX-sx)*k,dy=(e.clientY-sy)*k;if(!dir){b.style.left=ox+dx+'px';b.style.top=oy+dy+'px';return;}let l=ox,t=oy,r=ox+ow,bt=oy+oh;if(dir.includes('e'))r=Math.max(l+30,r+dx);if(dir.includes('w'))l=Math.min(r-30,l+dx);if(dir.includes('s'))bt=Math.max(t+30,bt+dy);if(dir.includes('n'))t=Math.min(bt-30,t+dy);Object.assign(b.style,{left:l+'px',top:t+'px',width:(r-l)+'px',height:(bt-t)+'px'});};const stop=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',stop);handle.removeEventListener('pointercancel',stop);};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',stop);handle.addEventListener('pointercancel',stop);};
 b.querySelector('.mv').onpointerdown=ev=>startDrag(ev,ev.currentTarget,null);
 b.querySelectorAll('.resize').forEach(h=>h.onpointerdown=ev=>startDrag(ev,h,h.dataset.dir));setTool('select');setActive(b);
 };
 img.onerror=()=>{URL.revokeObjectURL(url);toast('تصویر قابل خواندن نیست',3000)};
 img.src=url;e.target.value='';
};
/* ---------- متن ---------- */
function setActive(tb){
  if(active)active.classList.remove('sel');
  active=tb;if(tb)tb.classList.add('sel');
}
function addText(p,x,y){
  const tb=document.createElement('div');tb.className='tb';
  tb.style.left=Math.max(0,x-10)+'px';tb.style.top=Math.max(0,y-sizes.text)+'px';
  tb.style.fontSize=sizes.text+'px';tb.style.color=color;
  tb.innerHTML='<div class="ctl"><span class="mv" title="جابه‌جایی">✥</span><span class="x" title="حذف">✕</span></div><div class="txt" contenteditable="true" dir="auto"></div>';
  p.tl.append(tb);
  const t=tb.querySelector('.txt'),mv=tb.querySelector('.mv');
  t.addEventListener('focus',()=>{setActive(tb);syncSlider()});
  t.addEventListener('blur',()=>{if(!t.innerText.trim())tb.remove()});
  tb.querySelector('.x').onclick=()=>{tb.remove();if(active===tb)active=null};
  let sx,sy,ox,oy,dr=false;
  mv.addEventListener('pointerdown',e=>{dr=true;mv.setPointerCapture(e.pointerId);sx=e.clientX;sy=e.clientY;ox=tb.offsetLeft;oy=tb.offsetTop;setActive(tb);e.preventDefault()});
  mv.addEventListener('pointermove',e=>{if(!dr)return;const k=W/stage.getBoundingClientRect().width;
    tb.style.left=ox+(e.clientX-sx)*k+'px';tb.style.top=oy+(e.clientY-sy)*k+'px'});
  mv.addEventListener('pointerup',()=>{dr=false;t.focus()});
  setActive(tb);t.focus();
}

/* ---------- ابزارها ---------- */
function syncSlider(){
  const [mn,mx,l]=RANGE[tool]||RANGE.pen,s=$('#size');
  s.min=mn;s.max=mx;
  s.value=(tool==='text'&&active)?parseFloat(active.style.fontSize):sizes[tool];
  $('#slbl').textContent=l;$('#sval').textContent=fa(Math.round(s.value));
}
function setTool(t){
  tool=t;pages.forEach(p=>p.el.classList.toggle('edit-images',t==='select'));const b=document.querySelector('[data-tool="'+t+'"]');
  document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('on',x===b));
  if(tool!=='text'&&tool!=='select')setActive(null);
  stage.style.cursor=tool==='text'?'text':tool==='select'?'default':'none';
  curEl.style.display='none';syncSlider();
}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{if(b.dataset.tool==='image'){$('#upload').click();return;}setTool(b.dataset.tool);});
document.querySelectorAll('.sw').forEach(b=>b.onclick=()=>{
  color=b.dataset.c;
  document.querySelectorAll('.sw').forEach(x=>x.classList.toggle('on',x===b));
  if(active&&active.classList.contains('tb'))active.style.color=color;
});
$('#size').oninput=e=>{
  const v=+e.target.value;$('#sval').textContent=fa(v);
  if(tool==='text'){sizes.text=v;if(active&&active.classList.contains('tb'))active.style.fontSize=v+'px'}else sizes[tool]=v;
};
stage.style.cursor='none';

/* ---------- پنجره تأیید ---------- */
function ask(q){return new Promise(r=>{
  $('#mq').textContent=q;$('#modal').classList.add('on');
  const done=v=>{$('#modal').classList.remove('on');r(v)};
  $('#yes').onclick=()=>done(true);$('#no').onclick=()=>done(false);
})}
function toast(m,ms=0){const t=$('#toast');t.textContent=m;t.style.display='block';if(ms)setTimeout(()=>t.style.display='none',ms)}

$('#clear').onclick=async()=>{
  if(!await ask('کل این تخته (نوشته‌ها، نقاشی‌ها و متن‌ها) به‌طور کامل پاک شود؟'))return;
  const p=pages[cur];p.ctx.clearRect(0,0,W,H);p.tl.innerHTML='';p.il.innerHTML='';active=null;
};
$('#add').onclick=()=>{newPage();show(pages.length-1)};
$('#prev').onclick=()=>show(cur-1);
$('#next').onclick=()=>show(cur+1);
$('#del').onclick=async()=>{
  if(pages.length<2||!await ask(`صفحه ${fa(cur+1)} حذف شود؟`))return;
  pages[cur].el.remove();pages.splice(cur,1);show(Math.min(cur,pages.length-1));
};
addEventListener('keydown',e=>{
  if(e.target.isContentEditable||$('#modal').classList.contains('on'))return;
  if(e.key==='ArrowRight'&&cur>0)show(cur-1);
  if(e.key==='ArrowLeft'&&cur<pages.length-1)show(cur+1);
});

/* ---------- خروجی PDF (بدون کتابخانه) ---------- */
function buildPDF(jpgs,pw,ph){
  const enc=new TextEncoder(),parts=[],offs=[];let off=0;
  const push=d=>{if(typeof d==='string')d=enc.encode(d);parts.push(d);off+=d.length};
  const obj=(id,body)=>{offs[id]=off;push(`${id} 0 obj\n${body}\nendobj\n`)};
  const n=jpgs.length,PW=960,PH=Math.round(960*ph/pw);
  push('%PDF-1.4\n');
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');
  obj(2,`<</Type/Pages/Count ${n}/Kids[${jpgs.map((_,i)=>(3+3*i)+' 0 R').join(' ')}]>>`);
  jpgs.forEach((j,i)=>{
    const p=3+3*i,c=`q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
    obj(p,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PW} ${PH}]/Resources<</XObject<</Im0 ${p+2} 0 R>>>>/Contents ${p+1} 0 R>>`);
    obj(p+1,`<</Length ${c.length}>>\nstream\n${c}\nendstream`);
    offs[p+2]=off;
    push(`${p+2} 0 obj\n<</Type/XObject/Subtype/Image/Width ${pw}/Height ${ph}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`);
    push(j);push('\nendstream\nendobj\n');
  });
  const total=3*n+3,xo=off;let x=`xref\n0 ${total}\n0000000000 65535 f \n`;
  for(let i=1;i<total;i++)x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
  push(x+`trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${xo}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'});
}
$('#pdf').onclick=async()=>{
  const name=prompt('نام فایل PDF را وارد کنید:','whiteboard');if(name===null)return;
  toast('در حال ساخت PDF…');setActive(null);
  try{
    if(document.fonts)await document.fonts.ready;
    const jpgs=[];
    for(const p of pages){
      const c=document.createElement('canvas');c.width=W;c.height=H;
      const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);p.il.querySelectorAll('.ib').forEach(b=>x.drawImage(b.querySelector('img'),b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight));x.drawImage(p.cv,0,0);
      p.tl.querySelectorAll('.tb').forEach(tb=>{
        const t=tb.querySelector('.txt'),fs=parseFloat(tb.style.fontSize),lh=fs*1.6;
        x.font=`${fs}px Vazirmatn,Tahoma,"Segoe UI",sans-serif`;x.fillStyle=tb.style.color;x.textBaseline='middle';
        const left=tb.offsetLeft+10,right=left+t.offsetWidth,top=tb.offsetTop+6;
        t.innerText.replace(/\n+$/,'').split('\n').forEach((ln,i)=>{
          const rtl=/[\u0600-\u06FF]/.test(ln);
          x.direction=rtl?'rtl':'ltr';x.textAlign=rtl?'right':'left';
          x.fillText(ln,rtl?right:left,top+i*lh+lh/2);
        });
      });
      const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));
      jpgs.push(new Uint8Array(await b.arrayBuffer()));
    }
    const url=URL.createObjectURL(buildPDF(jpgs,W,H));
    const a=document.createElement('a');a.href=url;a.download=(name.trim()||'whiteboard').replace(/\\.pdf$/i,'')+'.pdf';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
    toast('✅ فایل PDF آماده شد',2500);
  }catch(err){toast('خطا در ساخت PDF',3000)}
};

newPage();fit();show(0);syncSlider();
