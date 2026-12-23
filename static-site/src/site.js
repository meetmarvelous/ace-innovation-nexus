{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const WA='https://wa.me/2348133915634?text=';
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

/* Menu */
const menu=$('.menu'),nav=$('.nav');
const close=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='Menu'};
menu.onclick=()=>{const o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',o);menu.textContent=o?'Close':'Menu'};
addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){close();menu.focus()}});
nav.addEventListener('click',e=>e.target.closest('a')&&close());

/* Single-file preview only: show one view per #name. The deployed site uses real pages. */
if(document.body.dataset.preview!==undefined){
  const views=$$('main');
  const go=()=>{
    const id=location.hash.slice(1)||'home',el=document.getElementById(id)||$('#home'),v=el.closest('main')||$('#home');
    views.forEach(m=>m.hidden=m!==v);
    $$('.nav a').forEach(a=>a.getAttribute('href')==='#'+(v.dataset.nav||v.id)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
    if(el===v)scrollTo({top:0,behavior:'instant'});else el.scrollIntoView();
  };
  addEventListener('hashchange',go);if(location.hash)go();
}

/* Hero mark: the logo path stacked in depth, so it turns as a solid object */
const spin=$('.spin');
if(spin){
  const n=innerWidth<760?20:34,d=innerWidth<760?1.8:2;
  spin.innerHTML=Array.from({length:n},(_,i)=>`<svg viewBox="15 32 366 326" aria-hidden="true" style="transform:translateZ(${((i-n/2)*d).toFixed(1)}px);color:${i===n-1?'#fff':i===0?'#7fb0f2':`rgb(${Math.round(105+i/n*70)},${Math.round(160+i/n*45)},${240})`}"><use href="#mk"/></svg>`).join('');
  const stage=$('.stage'),mark=$('.mark');
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$('.hero').addEventListener('pointermove',e=>{
    const r=stage.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/innerWidth,y=(e.clientY-r.top-r.height/2)/innerHeight;
    mark.style.setProperty('--ry',(-20+x*46).toFixed(1)+'deg');mark.style.setProperty('--rx',(6-y*26).toFixed(1)+'deg');
  });
}

/* Findability check */
const chk=$('#check');
if(chk){
  const Q=[
    ['We have a claimed Google Business Profile','Claim your Google Business Profile with address, hours and phone.','map'],
    ['Customers have left us 10 or more Google reviews','Ask your last twenty happy customers for a Google review.','rev'],
    ['Our website loads quickly on a phone','Get a fast mobile website, even a single good page.','web'],
    ['We use our own recent photos','Book one proper photo session of your place, people and product.','pic'],
    ['Our name and logo match on every platform','Use one name, one handle and one logo everywhere.','ava'],
    ['We posted something this week','Commit to a posting rhythm you can keep for three months.','post'],
    ['People can message or book us in one tap','Put a WhatsApp or booking button wherever people find you.','wa'],
    ['We know where our last ten customers came from','Ask every new customer how they found you, and write it down.','trk']];
  const saved=store.get('ace-check')||{t:[0,5],n:''},order=[0,2,6,1,3,4,7,5];
  $('#q').innerHTML=Q.map((q,i)=>`<li><label><input type="checkbox" id="q${i}" ${saved.t.includes(i)?'checked':''}><span>${q[0]}</span></label></li>`).join('');
  const nm=$('#biz');nm.value=saved.n||'';
  const off=t=>`<div class="off">${t}</div>`;
  const draw=()=>{
    const on=Q.map((_,i)=>$('#q'+i).checked),s=on.filter(Boolean).length,name=nm.value.trim()||'Your business';
    store.set('ace-check',{t:on.flatMap((v,i)=>v?i:[]),n:nm.value});
    $('#listing').innerHTML=`<div class="bizh"><span class="ava ${on[4]?'on':''}"></span><b></b></div>`+
      (on[1]?'<div class="on1"><span class="star" aria-hidden="true">★★★★★</span> 10+ reviews</div>':off('No reviews to go on'))+
      (on[0]?'<div class="on1">Address, opening hours and phone number shown</div>':off('Not on the map'))+
      (on[3]?'<div class="pics" role="img" aria-label="Photo strip"><i></i><i></i><i></i></div>':off('No recent photos'))+
      (on[2]?'<div class="on1" style="color:var(--link);font-weight:600">Visit website</div>':off('No website people will wait for'))+
      (on[5]?'<div class="on1">Latest post: this week</div>':off('Nothing posted lately'))+
      (on[6]?'<div><span class="wa">Message us</span></div>':off('No quick way to reach you'))+
      (on[7]?'<div class="on1">You can see which channel brings customers</div>':off('No idea what is working'));
    $('.ava').textContent=on[4]?name[0].toUpperCase():'?';$('.bizh b').textContent=name;
    $('#score').textContent=`${s} of 8: `+(s<3?'hard to find':s<6?'found, but easy to skip':s<8?'nearly there':'easy to find');
    const todo=order.filter(i=>!on[i]);
    $('#fix').innerHTML=todo.length?todo.slice(0,3).map(i=>`<li>${Q[i][1]}</li>`).join(''):'<li>Your basics are in place. The next gain is paid ads and search.</li>';
    $('#sendcheck').href=WA+encodeURIComponent(`Hello Ace, I did the findability check on your website.\n\nBusiness: ${name}\nScore: ${s} of 8\n`+(todo.length?`Missing:\n${todo.map(i=>'- '+Q[i][0]).join('\n')}\n\nWhat should we fix first?`:'\nWe have the basics. What would you do next?'));
  };
  chk.addEventListener('input',draw);draw();
}

/* Client filter */
const chips=$('#sectors');
if(chips)chips.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  $$('button',chips).forEach(x=>x.setAttribute('aria-pressed',x===b));
  $$('.org').forEach(o=>o.hidden=b.dataset.s!=='All'&&o.dataset.s!==b.dataset.s)};

/* Project brief: composes a message, sends nothing by itself */
const form=$('#brief');
if(form){
  const old=store.get('ace-brief');
  if(old)for(const e of form.elements)if(e.name)/radio|checkbox/.test(e.type)?e.checked=(old[e.name]||[]).includes(e.value):e.value=(old[e.name]||[''])[0];
  let msg='';
  const draw=()=>{
    const d=new FormData(form),o={};for(const k of new Set(d.keys()))o[k]=d.getAll(k);store.set('ace-brief',o);
    const v=k=>(d.get(k)||'').trim(),need=d.getAll('need');
    msg=['Hello Ace,',(v('name')||v('biz'))&&`I'm ${[v('name'),v('biz')&&(v('name')?'from ':'with ')+v('biz')].filter(Boolean).join(' ')}.`,need.length&&`We need help with: ${need.join(', ')}.`,v('goal')&&`Main goal: ${v('goal')}.`,v('when')&&`Timing: ${v('when')}.`,v('site')&&`Find us at: ${v('site')}`,v('more')].filter(Boolean).join('\n');
    $('#msg').textContent=msg;$('#wa').href=WA+encodeURIComponent(msg);
    $('#mail').href='mailto:aceinnovationnexus@gmail.com?subject='+encodeURIComponent('New project'+(v('biz')?': '+v('biz'):''))+'&body='+encodeURIComponent(msg);
  };
  form.addEventListener('input',draw);form.addEventListener('submit',e=>e.preventDefault());draw();
  $('#copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(msg);b.textContent='Copied'}catch{b.textContent='Select the text above to copy'}setTimeout(()=>b.textContent='Copy message',2200)};
}
}
