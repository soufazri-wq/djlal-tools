'use strict';
const $ = id => document.getElementById(id);
function msg(id, text, kind){ const el=$(id); el.textContent=text||''; el.className='msg'+(text?' '+(kind||'info'):''); }
function downloadBlob(blob, name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},4000);
}
function baseName(name){ return (name||'file').replace(/\.[^.]+$/,'') || 'file'; }

/* التنقل بين الأدوات */
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>{
  $('home').style.display='none';
  document.querySelectorAll('section.tool').forEach(s=>s.classList.remove('open'));
  $('tool-'+b.dataset.open).classList.add('open');
  window.scrollTo(0,0);
}));
document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('section.tool').forEach(s=>s.classList.remove('open'));
  $('home').style.display='block'; window.scrollTo(0,0);
}));
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('on'));
  document.querySelectorAll('.pane').forEach(x=>x.classList.remove('on'));
  b.classList.add('on'); $(b.dataset.pane).classList.add('on');
}));

/* ===== الرسم المشترك ===== */
const BGS={
  night:['#04101f','#0c2a4d','#07182b'],
  emerald:['#03231d','#0b5c4a','#04241e'],
  desert:['#2a1a05','#7a5514','#241503'],
  plum:['#1d0512','#57152f','#1a0410'],
  black:['#000000','#161616','#000000']
};
function drawBg(ctx,W,H,preset,img){
  if(img){
    const s=Math.max(W/img.width,H/img.height);
    const w=img.width*s,h=img.height*s;
    ctx.drawImage(img,(W-w)/2,(H-h)/2,w,h);
    ctx.fillStyle='rgba(3,10,20,0.55)'; ctx.fillRect(0,0,W,H);
  }else{
    const c=BGS[preset]||BGS.night;
    const g=ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,c[0]); g.addColorStop(.5,c[1]); g.addColorStop(1,c[2]);
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    ctx.save(); ctx.globalAlpha=.16; ctx.fillStyle='#f0d98c';
    const step=Math.round(W/9);
    for(let y=step/2;y<H;y+=step)for(let x=step/2;x<W;x+=step){
      ctx.save(); ctx.translate(x,y); ctx.rotate(Math.PI/4);
      const r=step*0.10; ctx.fillRect(-r,-r,2*r,2*r); ctx.restore();
    }
    ctx.restore();
  }
  ctx.strokeStyle='rgba(212,175,55,.9)'; ctx.lineWidth=Math.max(3,W*0.005);
  const m=W*0.035; ctx.strokeRect(m,m,W-2*m,H-2*m);
  ctx.strokeStyle='rgba(212,175,55,.45)'; ctx.lineWidth=Math.max(1.5,W*0.002);
  const m2=W*0.055; ctx.strokeRect(m2,m2,W-2*m2,H-2*m2);
}
function wrapLines(ctx,text,maxW){
  const out=[];
  String(text).split('\n').forEach(par=>{
    const words=par.trim().split(/\s+/).filter(Boolean);
    if(!words.length){out.push('');return;}
    let line=words[0];
    for(let i=1;i<words.length;i++){
      const t=line+' '+words[i];
      if(ctx.measureText(t).width<=maxW) line=t;
      else{out.push(line); line=words[i];}
    }
    out.push(line);
  });
  return out;
}
function drawCentered(ctx,W,H,text,font,size,color,centerY,alpha){
  ctx.save();
  ctx.globalAlpha=(alpha==null?1:alpha);
  ctx.font=size+'px "'+font+'"';
  ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.shadowColor='rgba(0,0,0,.65)'; ctx.shadowBlur=size*0.12; ctx.shadowOffsetY=2;
  const lines=wrapLines(ctx,text,W*0.84);
  const lh=size*1.85, total=lh*lines.length;
  let y=centerY-total/2+lh/2;
  lines.forEach(l=>{ctx.fillText(l,W/2,y); y+=lh;});
  ctx.restore();
  return total;
}
function loadImgFile(file){
  return new Promise((res,rej)=>{
    const img=new Image();
    img.onload=()=>res(img); img.onerror=rej;
    img.src=URL.createObjectURL(file);
  });
}

/* ===== ريلز قرآن ===== */
const SURAHS=[[1,'الفاتحة'],[36,'يس'],[55,'الرحمن'],[56,'الواقعة'],[67,'الملك'],[78,'النبأ'],[87,'الأعلى'],[93,'الضحى'],[94,'الشرح'],[97,'القدر'],[99,'الزلزلة'],[103,'العصر'],[105,'الفيل'],[106,'قريش'],[107,'الماعون'],[108,'الكوثر'],[109,'الكافرون'],[110,'النصر'],[111,'المسد'],[112,'الإخلاص'],[113,'الفلق'],[114,'الناس']];
SURAHS.forEach(([n,name])=>{
  const o=document.createElement('option'); o.value=n; o.textContent='سورة '+name;
  if(n===112)o.selected=true;
  $('reelSurah').appendChild(o);
});
let reelBgImage=null, reelIdx=0;
function reelVerses(){
  return $('reelText').value.split('\n').map(s=>s.trim()).filter(Boolean);
}
function drawReel(alpha){
  const cv=$('reelCanvas'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
  drawBg(ctx,W,H,$('reelBg').value,reelBgImage);
  const title=$('reelTitle').value.trim();
  if(title) drawCentered(ctx,W,H,title,'Amiri',46,'#f0d98c',H*0.115,1);
  const verses=reelVerses();
  const v=verses[Math.min(reelIdx,Math.max(0,verses.length-1))]||'اكتب آية هنا';
  drawCentered(ctx,W,H,v,$('reelFont').value,+$('reelSize').value,$('reelColor').value,H*0.5,alpha);
  if(verses.length>1){
    ctx.save(); ctx.fillStyle='rgba(240,217,140,.95)';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font='34px Amiri';
    ctx.fillText('الآية '+(reelIdx+1)+' من '+verses.length,W/2,H*0.915); ctx.restore();
  }
}
['reelTitle','reelText','reelFont','reelBg','reelColor'].forEach(id=>{
  $(id).addEventListener('input',()=>{reelIdx=0;drawReel(1);});
});
$('reelSize').addEventListener('input',e=>{$('reelSizeVal').textContent=e.target.value;drawReel(1);});
$('reelSec').addEventListener('input',e=>{$('reelSecVal').textContent=e.target.value;});
$('reelPrev').addEventListener('click',()=>{const n=reelVerses().length; if(n)reelIdx=(reelIdx-1+n)%n; drawReel(1);});
$('reelNext').addEventListener('click',()=>{const n=reelVerses().length; if(n)reelIdx=(reelIdx+1)%n; drawReel(1);});
$('reelBgImg').addEventListener('change',async e=>{
  if(e.target.files[0]){ reelBgImage=await loadImgFile(e.target.files[0]); drawReel(1); }
});
$('reelFetch').addEventListener('click',async()=>{
  const n=$('reelSurah').value;
  const name=$('reelSurah').selectedOptions[0].textContent;
  msg('reelMsg','جارٍ جلب آيات '+name+'…','info');
  try{
    const r=await fetch('https://api.alquran.cloud/v1/surah/'+n+'/quran-uthmani');
    if(!r.ok) throw new Error('HTTP '+r.status);
    const j=await r.json();
    let ayahs=j.data.ayahs.map(a=>a.text.trim());
    if(+n!==1 && +n!==9 && ayahs.length){
      // المصدر يلصق البسملة (٤ كلمات) بأول آية؛ نحذفها لتبقى الآية وحدها
      const words=ayahs[0].split(/\s+/);
      if(words.length>4) ayahs[0]=words.slice(4).join(' ');
    }
    const from=Math.max(1,+$('reelFrom').value||1);
    const to=Math.min(ayahs.length,Math.max(from,+$('reelTo').value||ayahs.length));
    $('reelText').value=ayahs.slice(from-1,to).join('\n');
    $('reelTitle').value=name;
    reelIdx=0; drawReel(1);
    msg('reelMsg','تم جلب الآيات من '+from+' إلى '+to+' من '+name+' (مجموع آياتها '+ayahs.length+'). راجع النص ثم أنشئ الفيديو.','ok');
  }catch(err){
    msg('reelMsg','تعذّر جلب السورة (تحقق من الإنترنت). يمكنك كتابة الآيات بنفسك في خانة النص، وسيعمل إنشاء الفيديو دون إنترنت.','err');
  }
});
$('reelPng').addEventListener('click',()=>{
  drawReel(1);
  $('reelCanvas').toBlob(b=>{downloadBlob(b,'quran-reel.png');msg('reelMsg','تم تنزيل صورة الآية الحالية.','ok');},'image/png');
});
let reelCancelFlag=false;
$('reelCancel').addEventListener('click',()=>{reelCancelFlag=true;});
$('reelVideo').addEventListener('click',async()=>{
  const verses=reelVerses();
  if(!verses.length){msg('reelMsg','اكتب آية واحدة على الأقل أو اجلب سورة أولًا.','err');return;}
  if(!window.MediaRecorder){msg('reelMsg','متصفح هذا الجهاز لا يدعم إنشاء الفيديو من الصفحة. جرّب متصفحًا أحدث، أو نزّل صورة كل آية.','err');return;}
  const sec=+$('reelSec').value, totalMs=verses.length*sec*1000;
  const cv=$('reelCanvas');
  const stream=cv.captureStream(30);
  let audioEl=null;
  const audioFile=$('reelAudio').files[0];
  if(audioFile){
    try{
      audioEl=new Audio(URL.createObjectURL(audioFile));
      audioEl.crossOrigin='anonymous';
      await new Promise((res,rej)=>{audioEl.oncanplaythrough=res;audioEl.onerror=rej;audioEl.load();});
      const aStream=audioEl.captureStream?audioEl.captureStream():audioEl.mozCaptureStream();
      aStream.getAudioTracks().forEach(t=>stream.addTrack(t));
    }catch(e){ audioEl=null; msg('reelMsg','تعذّر دمج الصوت في هذا المتصفح؛ سيُنشأ الفيديو دون صوت.','info'); }
  }
  const mimes=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  const mime=mimes.find(m=>{try{return MediaRecorder.isTypeSupported(m);}catch(e){return false;}}) || '';
  const ext=mime.includes('mp4')?'mp4':'webm';
  let rec;
  try{ rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:6000000}:undefined); }
  catch(e){ msg('reelMsg','تعذّر بدء تسجيل الفيديو في هذا المتصفح.','err'); return; }
  const chunks=[]; rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const done=new Promise(res=>rec.onstop=res);
  reelCancelFlag=false;
  $('reelVideo').disabled=true; $('reelCancel').style.display='block';
  const prog=$('reelProg'); prog.style.display='block'; prog.value=0;
  msg('reelMsg','جارٍ إنشاء الفيديو ('+verses.length+' آيات، نحو '+Math.round(totalMs/1000)+' ثانية)… لا تغلق الصفحة.','info');
  rec.start(250);
  if(audioEl){ try{await audioEl.play();}catch(e){} }
  const t0=performance.now();
  await new Promise(resolve=>{
    function frame(now){
      const el=now-t0;
      if(reelCancelFlag || el>=totalMs){resolve();return;}
      const idx=Math.min(verses.length-1,Math.floor(el/(sec*1000)));
      const within=(el-idx*sec*1000)/1000;
      let alpha=1;
      if(within<0.5)alpha=within/0.5;
      else if(within>sec-0.5)alpha=Math.max(0,(sec-within)/0.5);
      reelIdx=idx; drawReel(alpha);
      prog.value=Math.round(el/totalMs*100);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  if(audioEl)audioEl.pause();
  rec.stop(); await done;
  $('reelVideo').disabled=false; $('reelCancel').style.display='none'; prog.style.display='none';
  reelIdx=0; drawReel(1);
  if(reelCancelFlag){msg('reelMsg','أُلغي إنشاء الفيديو.','info');return;}
  const blob=new Blob(chunks,{type:mime||'video/webm'});
  // بعض المتصفحات تدّعي MP4 وتنتج WebM فعلًا؛ نفحص بصمة الملف ونسمّيه بامتداده الحقيقي
  let realExt=ext;
  try{
    const head=new Uint8Array(await blob.slice(0,12).arrayBuffer());
    const isWebm=head[0]===0x1A&&head[1]===0x45&&head[2]===0xDF&&head[3]===0xA3;
    const isMp4=String.fromCharCode(head[4],head[5],head[6],head[7])==='ftyp';
    if(isWebm)realExt='webm'; else if(isMp4)realExt='mp4';
  }catch(e){}
  downloadBlob(blob,'quran-reel.'+realExt);
  msg('reelMsg','تم إنشاء الفيديو وتنزيله بصيغة '+realExt.toUpperCase()+' ('+Math.max(1,Math.round(blob.size/1024))+' كيلوبايت).'+(realExt==='webm'?' إن رفضته منصة النشر فجرّب إنشاءه من متصفح يدعم MP4.':''),'ok');
});

/* ===== بطاقات وقصص ===== */
let cardBgImage=null;
function drawCard(){
  const [W,H]=$('cardSize').value.split('x').map(Number);
  const cv=$('cardCanvas'); cv.width=W; cv.height=H;
  const ctx=cv.getContext('2d');
  drawBg(ctx,W,H,$('cardBg').value,cardBgImage);
  const size=+$('cardFontSize').value*(W/1080);
  const pos=$('cardPos').value;
  const cy=pos==='top'?H*0.30:(pos==='bottom'?H*0.70:H*0.5);
  const used=drawCentered(ctx,W,H,$('cardText').value||'اكتب نصك هنا',$('cardFont').value,size,$('cardColor').value,cy,1);
  const sub=$('cardSub').value.trim();
  if(sub) drawCentered(ctx,W,H,sub,'Amiri',Math.max(30,size*0.42),'#f0d98c',cy+used/2+size*0.75,1);
}
['cardText','cardSub','cardSize','cardFont','cardBg','cardPos','cardColor'].forEach(id=>{
  $(id).addEventListener('input',drawCard);
});
$('cardFontSize').addEventListener('input',e=>{$('cardSizeVal').textContent=e.target.value;drawCard();});
$('cardBgImg').addEventListener('change',async e=>{
  if(e.target.files[0]){ cardBgImage=await loadImgFile(e.target.files[0]); drawCard(); }
});
$('cardPng').addEventListener('click',()=>{
  drawCard();
  $('cardCanvas').toBlob(b=>{downloadBlob(b,'card.png');msg('cardMsg','تم تنزيل البطاقة PNG بمقاس '+$('cardSize').value.replace('x','×')+'.','ok');},'image/png');
});
$('cardJpg').addEventListener('click',()=>{
  drawCard();
  $('cardCanvas').toBlob(b=>{downloadBlob(b,'card.jpg');msg('cardMsg','تم تنزيل البطاقة JPG بمقاس '+$('cardSize').value.replace('x','×')+'.','ok');},'image/jpeg',0.92);
});

/* ===== تحويل الصور ===== */
$('imgQ').addEventListener('input',e=>{$('imgQVal').textContent=e.target.value;});
$('imgGo').addEventListener('click',async()=>{
  const f=$('imgFile').files[0];
  if(!f){msg('imgMsg','اختر صورة أولًا.','err');return;}
  try{
    const img=await loadImgFile(f);
    let w=img.width,h=img.height;
    const maxW=+$('imgMaxW').value||0;
    if(maxW>0 && w>maxW){h=Math.round(h*maxW/w);w=maxW;}
    const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
    const ctx=cv.getContext('2d');
    const fmt=$('imgFmt').value;
    if(fmt==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}
    ctx.drawImage(img,0,0,w,h);
    const ext=fmt==='image/png'?'png':(fmt==='image/jpeg'?'jpg':'webp');
    cv.toBlob(b=>{
      if(!b){msg('imgMsg','متصفح هذا الجهاز لا يدعم التحويل إلى هذه الصيغة. جرّب PNG أو JPG.','err');return;}
      downloadBlob(b,baseName(f.name)+'.'+ext);
      msg('imgMsg','تم التحويل: '+w+'×'+h+' بكسل، '+Math.max(1,Math.round(b.size/1024))+' كيلوبايت.','ok');
    },fmt,+$('imgQ').value/100);
  }catch(e){ msg('imgMsg','تعذّرت قراءة هذه الصورة. تأكد أنها صورة سليمة.','err'); }
});

/* ===== PDF ===== */
if(window.pdfjsLib){
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}
let pdfDoc=null,pdfName='document';
$('pdfFile').addEventListener('change',async e=>{
  const f=e.target.files[0]; pdfDoc=null;
  if(!f)return;
  if(!window.pdfjsLib){msg('pdfMsg','مكتبة قراءة PDF لم تُحمَّل؛ تحقق من الإنترنت ثم أعد فتح الصفحة.','err');return;}
  pdfName=baseName(f.name);
  msg('pdfInfo','جارٍ فتح الملف…','info');
  try{
    pdfDoc=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;
    msg('pdfInfo','تم فتح «'+f.name+'»: '+pdfDoc.numPages+' صفحة. اختر التحويل الذي تريده.','ok');
    msg('pdfMsg','','info');
  }catch(err){
    msg('pdfInfo','تعذّر فتح هذا الملف؛ تأكد أنه PDF سليم وغير محمي بكلمة سر.','err');
  }
});
function needPdf(){
  if(!pdfDoc){msg('pdfMsg','اختر ملف PDF أولًا وانتظر فتحه.','err');return false;}
  return true;
}
$('pdfImages').addEventListener('click',async()=>{
  if(!needPdf())return;
  const fmt=$('pdfImgFmt').value, scale=+$('pdfScale').value;
  const ext=fmt==='image/png'?'png':'jpg';
  const prog=$('pdfProg'); prog.style.display='block'; prog.value=0;
  try{
    const zip=new JSZip();
    for(let i=1;i<=pdfDoc.numPages;i++){
      const page=await pdfDoc.getPage(i);
      const vp=page.getViewport({scale});
      const cv=document.createElement('canvas'); cv.width=vp.width; cv.height=vp.height;
      const ctx=cv.getContext('2d');
      ctx.fillStyle='#fff'; ctx.fillRect(0,0,cv.width,cv.height);
      await page.render({canvasContext:ctx,viewport:vp}).promise;
      const blob=await new Promise(r=>cv.toBlob(r,fmt,0.92));
      zip.file('page-'+String(i).padStart(2,'0')+'.'+ext,blob);
      prog.value=Math.round(i/pdfDoc.numPages*100);
      msg('pdfMsg','جارٍ تحويل الصفحة '+i+' من '+pdfDoc.numPages+'…','info');
    }
    const out=await zip.generateAsync({type:'blob'});
    downloadBlob(out,pdfName+'-pages.zip');
    msg('pdfMsg','تم: '+pdfDoc.numPages+' صفحة صورةً داخل ملف ZIP واحد.','ok');
  }catch(e){ msg('pdfMsg','حدث خطأ أثناء التحويل؛ جرّب دقة أخف أو ملفًا أصغر.','err'); }
  prog.style.display='none';
});
async function extractPdfText(){
  const pages=[];
  for(let i=1;i<=pdfDoc.numPages;i++){
    const page=await pdfDoc.getPage(i);
    const tc=await page.getTextContent();
    let text='',lastY=null;
    tc.items.forEach(it=>{
      const y=Math.round(it.transform[5]);
      if(lastY!==null && Math.abs(y-lastY)>2) text+='\n';
      else if(text && !text.endsWith('\n') && !text.endsWith(' ')) text+=' ';
      text+=it.str; lastY=y;
    });
    pages.push(text.trim());
  }
  return pages;
}
$('pdfTextBtn').addEventListener('click',async()=>{
  if(!needPdf())return;
  msg('pdfMsg','جارٍ استخراج النص…','info');
  try{
    const pages=await extractPdfText();
    const all=pages.join('\n\n');
    const out=$('pdfTextOut'); out.style.display='block'; out.value=all;
    $('pdfTxtDl').style.display='block';
    if(all.replace(/\s/g,'').length<5)
      msg('pdfMsg','لم يُعثر على نص قابل للنسخ في هذا الملف؛ يبدو أنه صور ممسوحة، وتحويله إلى صور هو المتاح هنا.','err');
    else msg('pdfMsg','تم استخراج النص من '+pages.length+' صفحة. يمكنك نسخه أو تعديله ثم تنزيله.','ok');
  }catch(e){ msg('pdfMsg','حدث خطأ أثناء استخراج النص.','err'); }
});
$('pdfTxtDl').addEventListener('click',()=>{
  downloadBlob(new Blob(['\ufeff'+$('pdfTextOut').value],{type:'text/plain;charset=utf-8'}),pdfName+'.txt');
});
function escXml(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
async function makeDocx(pages){
  const paras=[];
  pages.forEach((page,pi)=>{
    page.split('\n').map(s=>s.trim()).filter(Boolean).forEach(line=>{
      const arabic=/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(line);
      paras.push('<w:p><w:pPr>'+(arabic?'<w:bidi/><w:jc w:val="right"/>':'')+
        '<w:spacing w:after="160" w:line="360" w:lineRule="auto"/></w:pPr>'+
        '<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:cs="Amiri"/><w:sz w:val="28"/><w:szCs w:val="32"/>'+
        (arabic?'<w:rtl/>':'')+'</w:rPr><w:t xml:space="preserve">'+escXml(line)+'</w:t></w:r></w:p>');
    });
    if(pi<pages.length-1) paras.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
  });
  if(!paras.length) paras.push('<w:p><w:r><w:t></w:t></w:r></w:p>');
  const documentXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+
    paras.join('')+
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:bottom="1134" w:left="1134" w:right="1134"/></w:sectPr>'+
    '</w:body></w:document>';
  const zip=new JSZip();
  zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.folder('_rels').file('.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.folder('word').file('document.xml',documentXml);
  return zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
$('pdfWord').addEventListener('click',async()=>{
  if(!needPdf())return;
  msg('pdfMsg','جارٍ استخراج النص وبناء ملف Word…','info');
  try{
    const pages=await extractPdfText();
    if(pages.join('').replace(/\s/g,'').length<5){
      msg('pdfMsg','لم يُعثر على نص قابل للنسخ؛ هذا الملف يبدو صورًا ممسوحة فلا يمكن تحويله إلى Word هنا. حوّله إلى صور بدلًا من ذلك.','err');
      return;
    }
    const blob=await makeDocx(pages);
    downloadBlob(blob,pdfName+'.docx');
    msg('pdfMsg','تم إنشاء ملف Word من نص '+pages.length+' صفحة. تذكّر: النص فقط، دون التنسيق والجداول والصور كما في الأصل.','ok');
  }catch(e){ msg('pdfMsg','حدث خطأ أثناء إنشاء ملف Word.','err'); }
});

/* ===== Word إلى PDF ===== */
$('wordGo').addEventListener('click',async()=>{
  const f=$('wordFile').files[0];
  if(!f){msg('wordMsg','اختر ملف Word ‏(DOCX) أولًا.','err');return;}
  if(!window.mammoth||!window.html2canvas||!window.jspdf){
    msg('wordMsg','مكتبات التحويل لم تُحمَّل؛ تحقق من الإنترنت ثم أعد فتح الصفحة.','err');return;
  }
  msg('wordMsg','جارٍ قراءة المستند وبناء PDF… قد يستغرق قليلًا في الملفات الطويلة.','info');
  try{
    const result=await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()});
    const holder=$('wordRender');
    holder.innerHTML=result.value.replace(/<script[\s\S]*?<\/script>/gi,'');
    await document.fonts.ready;
    const canvas=await html2canvas(holder,{scale:1.6,backgroundColor:'#ffffff',logging:false});
    holder.innerHTML='';
    const {jsPDF}=window.jspdf;
    const pdf=new jsPDF({unit:'mm',format:'a4',orientation:'portrait'});
    const pageW=210,pageH=297;
    const sliceH=Math.floor(canvas.width*pageH/pageW);
    const pages=Math.max(1,Math.ceil(canvas.height/sliceH));
    for(let i=0;i<pages;i++){
      const h=Math.min(sliceH,canvas.height-i*sliceH);
      const c=document.createElement('canvas'); c.width=canvas.width; c.height=h;
      const ctx=c.getContext('2d');
      ctx.fillStyle='#fff'; ctx.fillRect(0,0,c.width,c.height);
      ctx.drawImage(canvas,0,i*sliceH,canvas.width,h,0,0,canvas.width,h);
      if(i>0)pdf.addPage();
      pdf.addImage(c.toDataURL('image/jpeg',0.9),'JPEG',0,0,pageW,pageH*(h/sliceH));
    }
    downloadBlob(pdf.output('blob'),baseName(f.name)+'.pdf');
    msg('wordMsg','تم التحويل: '+pages+' صفحة PDF. راجع التنسيق؛ فالمعقّد منه قد يختلف عن الأصل.','ok');
  }catch(e){
    msg('wordMsg','تعذّر تحويل هذا الملف؛ تأكد أنه DOCX سليم (لا DOC قديم ولا ملف محمي).','err');
  }
});

/* ===== تنزيل ملف برابط مباشر ===== */
$('dlGo').addEventListener('click',async()=>{
  const url=$('dlUrl').value.trim();
  if(!/^https?:\/\//i.test(url)){msg('dlMsg','الصق رابطًا مباشرًا كاملًا يبدأ بـ https://','err');return;}
  msg('dlMsg','جارٍ محاولة تنزيل الملف…','info');
  try{
    const r=await fetch(url);
    if(!r.ok) throw new Error('HTTP '+r.status);
    const blob=await r.blob();
    let name='download';
    try{
      const p=new URL(url).pathname.split('/').filter(Boolean).pop();
      if(p) name=decodeURIComponent(p);
    }catch(e){}
    downloadBlob(blob,name);
    msg('dlMsg','تم تنزيل «'+name+'» ('+Math.max(1,Math.round(blob.size/1024))+' كيلوبايت).','ok');
  }catch(e){
    msg('dlMsg','منع الموقعُ المصدرُ جلبَ الملف من هنا، ففتحنا الرابط في تبويب جديد لتنزّله من مصدره مباشرة.','info');
    window.open(url,'_blank','noopener');
  }
});

/* البداية */
document.fonts.ready.then(()=>{drawReel(1);drawCard();});
drawReel(1); drawCard();
