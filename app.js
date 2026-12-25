const app=document.getElementById('app'),P=new URLSearchParams(location.search),code=P.get('p')||Math.random().toString(36).slice(2,6).toUpperCase(),phone=P.has('p');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),COL=['#ff5d73','#3ddcff','#8cff66','#ffd23f','#c792ff','#ff9f43'],rnd=a=>a[Math.random()*a.length|0];
const btn=(label,msg,off,cls='w')=>`<button class="${cls}" ${off?'disabled':''} data-m='${esc(JSON.stringify(msg))}'>${label}</button>`;
let id0;try{id0=localStorage.qid||(localStorage.qid=Math.random().toString(36).slice(2))}catch{id0=Math.random().toString(36).slice(2)}
const ch=supabase.createClient(CFG.url,CFG.key).channel('quiz-'+code,{config:{broadcast:{self:false}}});
const send=(event,payload)=>ch.send({type:'broadcast',event,payload});
let id=id0;
let S={phase:'lobby',players:[],score:[0,0,0,0,0,0],picks:[[],[],[],[],[],[]],used:[]},Q,timer,ac,last;
const VAL=[100,200,300,400,1000];const tname=t=>{const p=S.players.find(x=>x.team===t);return p&&p.tname?p.tname:'Squadra '+(t+1)};const teams=()=>[0,1,2,3,4,5].filter(t=>S.players.some(p=>p.team===t));
const bar=()=>S.end?`<div class="bar" style="animation-duration:${S.secs}s;animation-delay:-${Math.max(0,S.secs-(S.end-Date.now())/1000)}s"></div>`:'';
function beep(f){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.15;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.25)}
function clock(s,fn){clearTimeout(timer);S.secs=s;S.end=Date.now()+s*1000;timer=setTimeout(fn,s*1000)}
function stop(){clearTimeout(timer);S.end=0}
function sync(){send('s',{...S,right:S.phase==='reveal'?S.right:'',left:S.end?S.end-Date.now():0});host()}

/* HOST: unica fonte di verità. Le risposte giuste non arrivano mai ai telefoni prima della soluzione */
const pods=()=>`<div class="row">${teams().map(t=>`<div class="pod ${S.turn===t?'on':''}" style="--c:${COL[t]}"><div class="podteam">${esc(tname(t))}</div>${S.players.filter(p=>p.team===t).map(p=>esc(p.emoji+' '+p.name)+' <span class="dot '+(p.online===false?'off':'on')+'"></span>').join('<br>')}<b>${S.score[t]}</b></div>`).join('')}</div>`;
const board=click=>`<div class="row board" style="--cols:${S.cats.length<=4?2:3}">${S.cats.map(c=>`<div class="col"><h3>${c}</h3>${[0,1,2,3,4].map(i=>click?btn(VAL[i],{do:'q',c,i},S.used.includes(c+i)):`<div class="cell">${S.used.includes(c+i)?'·':VAL[i]}</div>`).join('')}</div>`).join('')}</div>`;
function host(){let h='';const f=S.phase;
if(f==='lobby')h=`<h1 class="logo"><span style="color:#ff5d73">T</span><span style="color:#ffd23f">a</span><span style="color:#3ddcff">b</span><span style="color:#8cff66">e</span><span style="color:#ff9f43">l</span><span style="color:#c792ff">l</span><span style="color:#ff5d73">o</span><span style="color:#ffd23f">n</span><span style="color:#3ddcff">e</span> <span style="color:#ff9f43">P</span><span style="color:#c792ff">a</span><span style="color:#ff5d73">r</span><span style="color:#ffd23f">t</span><span style="color:#3ddcff">y</span></h1><div id="qr"></div><p>Inquadra il QR. Partita <b>${code}</b></p><p>${S.players.length}/6 giocatori, una persona per squadra, servono almeno 2 squadre</p>${pods()}<h3>Premete PRONTO sui telefoni quando siete entrati tutti (${Object.keys(S.ready||{}).length}/${S.players.length})</h3>`;
if(f==='cats')h=`<h2>Ogni squadra sceglie ${S.need||3} argomenti dal telefono</h2>${teams().map(t=>`<h3 style="color:${COL[t]}">${esc(tname(t))} (${S.picks[t].length}/${S.need||3}): ${S.picks[t].join(' · ')||'…'}</h3>`).join('')}${pods()}`;
if(f==='pick')h=`<h2>Sceglie ${esc(tname(S.chooser))}</h2>${board()}${pods()}`;
if(['answer','buzz','reveal','read','vale'].includes(f))h=`<p>${S.label}</p><div class="qbox"><h2>${esc(S.q)}</h2></div>${bar()}<h3>${f==='vale'?'Era giusta? Votate sui telefoni':f==='read'?'Leggete la domanda…':f==='buzz'?'Prenotatevi! 15 secondi':f==='answer'?'Risponde '+esc(tname(S.turn)):''}</h3>${f==='reveal'?`<div class="banner">${esc(S.banner||'')}</div><h2>La risposta corretta era: ${esc(S.right)}</h2>`:''}${S.typed?`<p>Ha scritto: «${esc(S.typed)}»</p>`:''}${f==='reveal'?`<h3>Premete PRONTO sui telefoni (${Object.keys(S.ready||{}).length}/${S.players.length})</h3>`:''}${pods()}`;
if(f==='end'){const m=Math.max(...teams().map(t=>S.score[t]));const ord=[...teams()].sort((a,b)=>S.score[b]-S.score[a]);h=`<h1>🏆 Vince ${S.winner!=null?esc(tname(S.winner))+' (avversario disconnesso)':teams().filter(t=>S.score[t]===m).map(t=>esc(tname(t))).join(' e ')}</h1><div class="row podium">${ord.map((t,i)=>`<div class="pod step" style="--c:${COL[t]};--h:${180+Math.max(0,S.score[t])/(Math.max(1,m))*260}px"><div class="medal">${['🥇','🥈','🥉'][i]||''}</div><div class="podteam">${esc(tname(t))}</div>${S.players.filter(p=>p.team===t).map(p=>esc(p.emoji+' '+p.name)).join('<br>')}<b data-score="${S.score[t]}">0</b></div>`).join('')}</div><button onclick="location.reload()">Nuova partita</button>`}
app.innerHTML=h;if(f==='end'&&!S.counted){S.counted=1;const t0=Date.now();const iv=setInterval(()=>{const k=Math.min(1,(Date.now()-t0)/2500);document.querySelectorAll('[data-score]').forEach(e=>e.textContent=Math.round(+e.dataset.score*k));if(k>=1)clearInterval(iv)},50)}
if(f==='lobby'){new QRCode(document.getElementById('qr'),{text:location.origin+location.pathname+'?p='+code,width:220,height:220});}}
function ask(c,i,team){const [q,right,...wrong]=Q[c][i].split('|');S.used.push(c+i);Object.assign(S,{phase:'read',q,right,opts:[right,...wrong].sort(()=>Math.random()-.5),value:VAL[i],label:c+', '+VAL[i]+' punti',turn:null,tried:[],mode:null,typed:'',steal:null,elim:[],votes:{},ready:{},banner:''});clock(3+Math.random()*2,()=>{S.phase='buzz';clock(15,reveal);sync()});sync()}
function miss(wrong){S.banner='❌ Sbagliato, '+tname(S.turn)+'!';beep(150);if(wrong&&S.mode==='multi')S.elim.push(wrong);S.score[S.turn]-=S.value*(S.mode==='so'?2:1);const wasSo=S.mode==='so';if(wasSo)S.steal={team:S.turn,text:S.typed};S.mode=null;S.turn=null;S.votes={};
if(wasSo&&S.typed&&teams().some(t=>!S.tried.includes(t))){S.phase='vale';clock(15,decideVale);return sync()}
if(teams().every(t=>S.tried.includes(t)))return reveal();S.phase='buzz';clock(15,reveal);sync()}
function decideVale(){const others=teams().filter(t=>t!==S.steal.team);if(others.every(t=>S.votes[t]==='vale')){S.turn=S.steal.team;S.chooser=S.turn;S.score[S.turn]+=S.value*4;S.steal=null;beep(880);return reveal()}S.steal=null;if(teams().every(t=>S.tried.includes(t)))return reveal();S.phase='buzz';clock(15,reveal);sync()}
function reveal(){stop();S.phase='reveal';if(!S.banner)S.banner='⏰ Tempo scaduto!';sync()}
function win(){S.banner='✅ Risposta corretta, '+tname(S.turn)+'!';beep(880);S.score[S.turn]+=S.value*(S.mode==='so'?2:1);S.chooser=S.turn;reveal()}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'').replace(/^(il|la|lo|l|nei|i|le)(?=.{4})/,'');
function close(a,b){a=norm(a);b=norm(b);let r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(n[j-1]+1,r[j]+1,r[j-1]+(a[i-1]!==b[j-1]));r=n}return r[b.length]<=(b.length>5?2:b.length>3?1:0)}
function act(m){const p=S.players.find(p=>p.id===m.id),t=p?p.team:null,f=S.phase;
if(m.do==='join'){if(!p&&f==='lobby'&&[0,1,2,3,4,5].includes(m.team)&&S.players.filter(x=>x.team===m.team).length<1&&m.name)S.players.push({id:m.id,name:m.name.slice(0,14),emoji:m.emoji,team:m.team,tname:String(m.tname||'').slice(0,18),seen:Date.now(),online:true})}
else if(m.do==='ready'&&f==='reveal'&&p){S.ready=S.ready||{};S.ready[t]=1;if(teams().every(x=>S.ready[x])){S.ready={};if(S.used.length>=S.cats.length*5){S.phase='end'}else S.phase='pick';S.turn=null;S.steal=null}}
else if(m.do==='start'&&f==='lobby'&&p){S.ready=S.ready||{};S.ready[t]=1;if(teams().length>=2&&teams().every(x=>S.ready[x])){S.ready={};S.need=teams().length>4?1:2;S.phase='cats'}}
else if(!p)return;
else if(m.do==='cat'&&f==='cats'){if(S.picks.flat().includes(m.c)||S.picks[t].length>=(S.need||3))return;S.picks[t].push(m.c);if(teams().every(x=>S.picks[x].length>=(S.need||3))){S.cats=teams().flatMap(x=>S.picks[x]);Q={};for(const c of S.cats){const idx=BANK[c].map((_,i)=>i).sort(()=>Math.random()-.5).slice(0,5).sort((a,b)=>a-b);Q[c]=idx.map(i=>BANK[c][i])}S.chooser=rnd(teams());S.phase='pick'}}
else if(m.do==='q'&&f==='pick'&&t===S.chooser&&!S.used.includes(m.c+m.i))return ask(m.c,m.i,t);
else if(m.do==='buzz'&&f==='buzz'&&!S.tried.includes(t)){beep(520);S.turn=t;S.tried.push(t);S.phase='answer';S.typed='';clock(20,miss)}
else if(m.do==='mode'&&f==='answer'&&t===S.turn&&!S.mode)S.mode=m.v;
else if(m.do==='ans'&&f==='answer'&&t===S.turn&&S.mode){if(S.mode==='so'){S.typed=String(m.v).slice(0,60);return norm(S.typed)===norm(S.right)?win():miss()}return m.v===S.right?win():miss(m.v)}
else if(m.do==='vale'&&f==='vale'&&S.steal&&t!==S.steal.team){S.votes[t]=m.v;if(teams().filter(x=>x!==S.steal.team).every(x=>S.votes[x]))return decideVale()}
sync()}

/* TELEFONO */
let me={team:0,emoji:'🦊'},got=false;
function play(){const p=S.players.find(x=>x.id===id),f=S.phase;let h='';
if(!got)h='<h2>Collegamento alla TV…</h2>';
else if(!p)h=f!=='lobby'?'<h2>Partita già iniziata</h2>':`<h1 class="logo">Entra</h1><div class="entry"><input id="n" maxlength="14" placeholder="Il tuo nome"><input id="tn" maxlength="18" placeholder="Nome della squadra"><p>Scegli il tuo avatar</p><div class="avatars">${[...'🦊🐸🐙🦄🐼🦁👽🤖🍕🔥👑💀🐯🐵🦉🐺'].map(e=>`<button type="button" class="av ${me.emoji===e?'sel':''}" data-e="${e}">${e}</button>`).join('')}</div><div class="teams">${[0,1,2,3,4,5].map(t=>`<button class="w teambtn" style="background:${COL[t]}" data-t="${t}" ${S.players.filter(x=>x.team===t).length>0?'disabled':''}>Squadra ${t+1}${S.players.filter(x=>x.team===t).length?' · '+esc(S.players.find(x=>x.team===t).name):''}</button>`).join('')}</div></div>`;
else{const t=p.team,mine=t===S.turn;h=`<p style="color:${COL[t]}">${esc(p.emoji+' '+p.name)}, ${esc(tname(t))}: ${S.score[t]} punti</p>`;
if(f==='cats')h+=`<h2>Scegliete ${S.need||3} argomenti (${S.picks[t].length}/${S.need||3})</h2><p>${S.picks[t].join(' · ')}</p>`+(S.picks[t].length>=(S.need||3)?'<h2>Scelti! Aspettate gli altri</h2>':Object.keys(BANK).map(c=>btn(c,{do:'cat',c},S.picks.flat().includes(c))).join(''));
else if(f==='pick')h+=t===S.chooser?'<h2>Scegliete voi</h2>'+board(true):'<h2>Sta scegliendo un’altra squadra</h2>';
else if(f==='read')h='<h2>Leggete la domanda sulla TV…</h2><button class="buzzbig" disabled style="background:#555;box-shadow:none">PRENOTATI</button>';else if(f==='buzz')h=S.tried.includes(t)?'<h2>Avete già risposto, ora tocca agli altri</h2>':btn('PRENOTATI',{do:'buzz'},0,'buzzbig');
else if(f==='answer'&&mine)h+=`<h3>${esc(S.q)}</h3>`+(!S.mode?btn('Risposta multipla',{do:'mode',v:'multi'},0,'w multi')+btn('La so! (punti doppi)',{do:'mode',v:'so'},0,'w so'):S.mode==='multi'?S.opts.map(o=>btn(esc(o),{do:'ans',v:o},S.elim.includes(o))).join(''):'<input id="a" placeholder="Scrivi la risposta" autocomplete="off"><button class="w" id="ok">Invia</button>');
else if(f==='vale')h+=S.steal&&t===S.steal.team?'<h2>Gli altri stanno votando…</h2>':`<h3>Ha scritto «${esc(S.steal.text)}». Era giusta?</h3>`+(S.votes[t]?'<h2>Voto registrato, aspettate gli altri</h2>':btn('Vale',{do:'vale',v:'vale'},0,'w so')+btn('Non vale',{do:'vale',v:'non'},0,'w multi'));
else if(f==='reveal')h+=(S.ready&&S.ready[t])?'<h2>Pronto! Aspettate gli altri</h2>':btn('PRONTO',{do:'ready'},0,'w so');
else if(f==='lobby')h+='<h2>Siete dentro!</h2><p>Premete PRONTO solo quando siete entrati tutti</p>'+((S.ready&&S.ready[t])?'<h2>Pronto! Aspettate gli altri</h2>':btn('PRONTO',{do:'start'},0,'w so'));
else h+='<h2>Guardate la TV</h2>';
}
const key=h;if(key===last)return;last=key;app.innerHTML=h+bar();
app.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{me.emoji=b.dataset.e;last='';play()});app.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const n=document.getElementById('n').value.trim();if(n)send('a',{id,do:'join',name:n,emoji:me.emoji,team:+b.dataset.t,tname:document.getElementById('tn').value.trim()})});
const ok=document.getElementById('ok');if(ok)ok.onclick=()=>send('a',{id,do:'ans',v:document.getElementById('a').value})}
app.onclick=e=>{if(!phone&&!ac)try{ac=new AudioContext}catch{}const b=e.target.closest('[data-m]');if(!b)return;const m=JSON.parse(b.dataset.m);phone?send('a',{...m,id}):act(m)};
if(phone){app.className='phone';play();ch.on('broadcast',{event:'s'},({payload})=>{got=true;S=payload;S.end=S.left?Date.now()+S.left:0;const vals=['n','tn','a'].map(i=>document.getElementById(i)).filter(Boolean).map(e=>[e.id,e.value]);play();for(const [i,v] of vals)if(document.getElementById(i))document.getElementById(i).value=v}).subscribe(s=>{if(s==='SUBSCRIBED'){send('a',{do:'hello'});setInterval(()=>send('a',{id,do:'ping'}),2000);const iv=setInterval(()=>{if(got)clearInterval(iv);else send('a',{do:'hello'})},1500)}})}
else{host();setInterval(()=>{let changed=false;for(const p of S.players){const on=Date.now()-(p.seen||0)<15000;if(p.online!==on){p.online=on;changed=true}}if(changed)sync();if(S.phase!=='lobby'&&S.phase!=='end'&&S.players.length===2&&S.players.some(p=>p.online===false&&Date.now()-(p.seen||0)>12000)){const w=S.players.find(p=>p.online!==false);if(w){S.winner=w.team;S.phase='end';sync()}}},2000);ch.on('broadcast',{event:'a'},({payload})=>payload.do==='hello'?sync():payload.id&&act(payload)).subscribe(s=>{if(s==='SUBSCRIBED'){sync();setInterval(()=>{if(S.phase==='lobby')sync()},3000)}})}
