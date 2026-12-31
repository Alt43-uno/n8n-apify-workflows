'use strict';
(() => {

function setup(root) {
  const scope = root.closest('[data-frame]') ? root.dataset.tool+'-' : '';
  const $ = s => root.querySelector(s.replace('#','#'+scope));
  const say = (count, detail) => {
    $('#count').textContent = count;
    $('#detail').textContent = detail;
    $('#feedback').textContent = '';
  };
  const offer = (name, getContent) => {
    $('#save').onclick = () => {
      const file = getContent();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file instanceof Blob ? file : new Blob([file],{type:'text/plain;charset=utf-8'}));
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      $('#feedback').textContent = 'Exported ' + name;
    };
  };
  const react = (fields, calc) => {
    const run = () => {
      $('#save').disabled = false;
      try { calc(); }
      catch (err) {
        $('#save').disabled = true;
        say('Check the input', err.message);
      }
    };
    for (const f of fields) $(f).oninput = run;
    run();
    return run;
  };
  // ZIP store method for this small, fixed set of generated SVGs and a CSV.
  function buildZip(files) {
    const local = [], index = [], bytes = s => new TextEncoder().encode(s);
    const u16 = n => Uint8Array.of(n,n>>>8);
    const u32 = n => Uint8Array.of(n,n>>>8,n>>>16,n>>>24);
    let start = 0;
    for (const [filename, content] of files) {
      const name = bytes(filename), data = bytes(content);
      let crc = -1;
      for (const byte of data) {
        crc ^= byte;
        for (let i=0; i<8; i++) crc = (crc>>>1) ^ ((crc&1) ? 0xedb88320 : 0);
      }
      const common = [u16(20),u16(0),u16(0),u16(0),u16(33),u32(~crc),u32(data.length),u32(data.length),u16(name.length),u16(0)];
      local.push(u32(0x04034b50),...common,name,data);
      index.push(u32(0x02014b50),u16(20),...common,u16(0),u16(0),u16(0),u32(0),u32(start),name);
      start += 30 + name.length + data.length;
    }
    const directory = new Blob(index);
    return new Blob([...local,directory,u32(0x06054b50),u32(0),u16(files.length),u16(files.length),
      u32(directory.size),u32(start),u16(0)],{type:'application/zip'});
  }
  function zip() {
    const draw = (paper, shapes) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 136" width="360" height="408"><rect width="120" height="136" fill="'+paper+'"/><ellipse cx="60" cy="111" rx="35" ry="5" fill="#223c35" opacity=".14"/>'+shapes+'</svg>';
    const products = {
      mug: draw('#fce2c5','<path d="M77 58c34-12 28 34-1 32" fill="none" stroke="#bb4b22" stroke-width="10"/><path d="M22 44h62v45q0 19-18 19H41q-19 0-19-19z" fill="#ed7238"/><ellipse cx="53" cy="44" rx="31" ry="7" fill="#ffab66"/><ellipse cx="53" cy="44" rx="26" ry="4" fill="#822e11"/><path d="M29 57v29q0 10 6 12" fill="none" stroke="#ffa965" stroke-linecap="round" stroke-width="5"/><path d="M55 62l4 10 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#fff0d9"/>'),
      tote: draw('#d9e9dc','<rect x="45" y="22" width="30" height="55" rx="15" fill="none" stroke="#17483f" stroke-width="6"/><path d="M26 45h68l5 62H21z" fill="#196e5e"/><path d="M29 45l-2 62H18l5-62z" fill="#0e433b"/><path d="M38 95q26-28 46-4M38 85q26-28 46-4M38 75q26-28 46-4" stroke="#cce994" stroke-width="5" fill="none"/>'),
      lamp: draw('#e1e5f5','<path d="M60 50v54" stroke="#223549" stroke-width="7"/><rect x="33" y="101" width="54" height="9" rx="4" fill="#2f4776"/><circle cx="60" cy="63" r="14" fill="#ffc05b"/><path d="M20 62a40 38 0 0180 0z" fill="#5473be"/><path d="M32 52q5-14 19-19" fill="none" stroke="#93ade9" stroke-linecap="round" stroke-width="5"/>')
    };
    react(['#known'], () => {
      const seen = new Set($('#known').checked ? ['mug'] : []);
      const files = [], rows = ['sku,asset,status'];
      $('#items').replaceChildren();
      ['mug','tote','mug','lamp'].forEach((item,i) => {
        const duplicate = seen.has(item), sku = 'SK-0'+(i+1);
        const status = item==='mug' && $('#known').checked ? 'Saved earlier' : duplicate ? 'Duplicate' : 'New';
        if (!duplicate) files.push([item+'.svg',products[item]]);
        rows.push([sku,item+'.svg',status].join(','));
        seen.add(item);
        const div = document.createElement('div'), img = new Image(), label = document.createElement('small');
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(products[item]);
        img.alt = item;
        label.textContent = status;
        div.append(img,sku,label);
        if (duplicate) div.className = 'skipped';
        $('#items').append(div);
      });
      say(files.length+' new images','+ SKU manifest (CSV)');
      offer('supplier.zip',() => buildZip([...files,['manifest.csv',rows.join('\r\n')+'\r\n']]));
    });
  }
  function prices() {
    const read = s => {
      const data = new Map();
      const rows = $(s).value.trim().split(/\r?\n/);
      if (rows.length>1000) throw Error('Try up to 1,000 rows.');
      rows.forEach((row,i) => {
        if (!i && /^sku\s*,\s*price$/i.test(row)) return;
        const fields = row.split(',').map(t=>t.trim());
        const [sku,price] = fields;
        if(fields.length!==2 || !sku || !/^\d{1,10}(\.\d{1,2})?$/.test(price)) throw Error(s.slice(1)+' line '+(i+1)+' needs SKU,price.');
        if(data.has(sku)) throw Error('Duplicate SKU in '+s.slice(1)+' on line '+(i+1));
        data.set(sku,Number(price));
      });
      if(!data.size) throw Error('Add one SKU to each list.');
      return data;
    };
    react(['#previous','#current'],() => {
      const prev=read('#previous'), curr=read('#current'), diff=[];
      let added=0,missing=0;
      for(const sku of new Set([...prev.keys(),...curr.keys()])) {
        const from=prev.get(sku) ?? null,to=curr.get(sku) ?? null;
        if(from===to) continue;
        const type=from===null?'new':to===null?'missing':'changed';
        if(type==='new') added++;
        if(type==='missing') missing++;
        diff.push({sku,type,from,to,percent:type==='changed' && from!==0 ? Number(((to/from-1)*100).toFixed(2)):null});
      }
      const first=diff.find(row=>row.type==='changed');
      say(first ? first.sku+' '+(first.percent===null ? 'from zero' : (first.percent>0?'+':'')+first.percent+'%') : 'No price changes',
        (diff.length-added-missing)+' changed · '+added+' new · '+missing+' missing');
      offer('prices.json',()=>JSON.stringify(diff,null,2));
    });
  }
  function pdf() {
    const pages=['Packing list\nDispatch number 4821\nItem / Blue notebooks\nQuantity / 24','Delivery record\nDispatch number 4821\nDestination Bishkek\nReceived in full\nПоставка принята\nКоличество 24'];
    const show = i => {
      root.querySelectorAll('[data-page]').forEach((b,n)=> b.setAttribute('aria-pressed',String(n===i)));
      $('#passage').textContent=pages[i];
    };
    root.querySelectorAll('[data-page]').forEach((b,i)=> b.onclick=()=>show(i));
    show(0);
    offer('dispatch.md',()=> '# Dispatch 4821 · Excerpts\n\n'+pages.map((p,i)=>'## [Dispatch 4821, p. '+(i+1)+', '+(i?'OCR':'native text')+']\n\n'+p.replaceAll('\n','  \n')).join('\n\n'));
  }
  function video() {
    const times=[[0,1.667,0.833],[1.667,3,2.5],[3,4.667,3.833],[4.667,6,5.167]];
    const player=$('.clip');
    times.forEach(([, ,mid], i)=>{
      const b=document.createElement('button'), img=new Image();
      img.src='assets/scene-'+(i+1)+'.jpg';
      img.alt='Shot '+(i+1)+' at ';
      b.append(img,mid+'s');
      b.onclick=()=>{player.pause();player.currentTime=mid;};
      $('#scenes').append(b);
    });
    const select=()=>root.querySelectorAll('#'+scope+'scenes button').forEach((b,i)=>b.setAttribute('aria-pressed',String(player.currentTime>=times[i][0] && (player.currentTime<times[i][1] || i===3))));
    player.ontimeupdate=select;
    select();
    offer('markers.csv',()=> 'title,startSeconds,durationSeconds,endSeconds,sampleSeconds\r\n'+times.map(([a,b,m],i)=>['Frame 00'+(i+1),a,(b-a).toFixed(3),b,m].join(',')).join('\r\n'));
  }
  function rss() {
    const known = new Set();
    let fresh = [];
    const run = react(['#feed'],()=>{
      fresh = [];
      $('#remember').disabled = true;
      const xml = $('#feed').value;
      if(xml.length>150000 || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error('Use a short RSS feed without a DTD.');
      const doc = new DOMParser().parseFromString(xml,'application/xml');
      if(doc.querySelector('parsererror') || !doc.querySelector('rss > channel')) throw Error('Use valid RSS XML with a channel.');
      const items=doc.querySelectorAll('channel > item'), seen=new Set(known);
      let invalid=0;
      for(const item of items){
        let url;
        try {url=new URL(item.querySelector('link')?.textContent.trim());}
        catch { invalid++;continue; }
        if(!/^https?:$/.test(url.protocol) || url.username || url.password){invalid++;continue;}
        url.hash='';
        if(seen.has(url.href)) continue;
        seen.add(url.href);
        fresh.push({title:item.querySelector('title')?.textContent || '',url:url.href});
      }
      say(fresh.length+' new', (items.length-fresh.length-invalid)+' repeated · '+invalid+' invalid');
      $('#remember').disabled=!fresh.length;
      offer('feed.json',()=>JSON.stringify(fresh,null,2));
    });
    $('#remember').onclick=()=>{fresh.forEach(r=>known.add(r.url));run();};
    $('#clear').onclick=()=>{known.clear();run();};
  }
  ({zip,prices,video,rss,pdf})[root.dataset.tool]();
}
document.querySelectorAll('.work').forEach(setup);

const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const rail = document.querySelector('.rail');
if (rail) {
  const frames = [...rail.children], choices = [...document.querySelectorAll('[data-select]')];
  let current = 1, dest = null, timer;
  function light(i) {
    current = i;
    frames.forEach((f,n) => {
      if(i!==n) f.querySelector('video')?.pause();
      f.inert = n!==i;
      f.classList.toggle('current',n===i);
    });
    choices.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.select===frames[i].dataset.frame)));
  }
  const position = f => f.offsetLeft - (rail.clientWidth-f.offsetWidth)/2;
  function settle() {
    const deltas=frames.map(f=>Math.abs(position(f)-rail.scrollLeft));
    light(deltas.indexOf(Math.min(...deltas)));
    dest=null;
  }
  function move(i, smooth=true) {
    dest = (i + frames.length) % frames.length;
    const animate = motion && smooth && Math.abs(dest-current) === 1;
    light(dest);
    rail.scrollTo({left:position(frames[dest]),behavior:animate?'smooth':'instant'});
    if (!animate) { dest=null; }
    else { clearTimeout(timer); timer=setTimeout(settle,650); }
  }
  function change(dir) {
    const from=dest ?? current;
    const order = choices.findIndex(b => b.dataset.select === frames[from].dataset.frame);
    choices[(order + dir + choices.length)%choices.length].click();
  }
  choices.forEach(b=>b.onclick=()=>move(frames.findIndex(f=>f.dataset.frame===b.dataset.select)));
  document.querySelector('#back').onclick=()=>change(-1);
  document.querySelector('#forth').onclick=()=>change(1);
  rail.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(settle,100);},{passive:true});
  rail.addEventListener('keydown',e=>{
    if(e.target!==rail || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();change(e.key==='ArrowLeft'?-1:1);
  });
  let drag;
  rail.onpointerdown=e=>{
    if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('input,button,a,label,video,textarea')) return;
    drag={x:e.clientX,start:rail.scrollLeft};
    rail.setPointerCapture(e.pointerId);
    rail.classList.add('drag');
  };
  rail.onpointermove=e=>{if(drag)rail.scrollLeft=drag.start+drag.x-e.clientX;};
  rail.onlostpointercapture=()=>{drag=null;rail.classList.remove('drag');settle();};
  move(1,false);
  window.addEventListener('resize',()=>move(current,false));
}
if (motion && 'IntersectionObserver' in window) {
  document.querySelectorAll('.reel a').forEach(link=>{
    const clip=link.querySelector('video');
    function play(){clip.play().then(()=>clip.classList.add('previewing')).catch(()=>{});}
    function pause(){clip.pause();clip.classList.remove('previewing');}
    link.onmouseenter=link.onfocus=play;
    link.onmouseleave=link.onblur=pause;
  });
  const enter=new IntersectionObserver(log=>{
    log.forEach(({target,isIntersecting})=>{
      if (!isIntersecting) return;
      enter.unobserve(target);
      const order = [...target.parentNode.children].indexOf(target);
      target.style.setProperty('--delay',Math.min(4,order)*65+'ms');
      target.classList.add('entered');
    });
  },{threshold:0.05});
  document.querySelectorAll('.selector .choices button, .jog, .current .work, .story > *, .intro > *, .record, .reel a, .sub, .end > *, .col a, .credit, .resources, .bench h1, .bench p, article h2').forEach(el=>enter.observe(el));
}


})();