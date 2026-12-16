const BUS_OLD=`<svg viewBox="0 0 210 96" width="100%" aria-hidden="true"><rect x="6" y="14" width="190" height="56" rx="14" fill="#1FA463"/><rect x="6" y="48" width="190" height="8" fill="#F6B72B"/><g fill="#DDF3EC"><rect x="18" y="24" width="26" height="20" rx="4"/><rect x="50" y="24" width="26" height="20" rx="4"/><rect x="82" y="24" width="26" height="20" rx="4"/><rect x="114" y="24" width="26" height="20" rx="4"/><path d="M150 24h30q10 0 14 12v8h-44z"/></g><rect x="4" y="12" width="14" height="6" rx="3" fill="#0B3D2E"/><g><circle cx="48" cy="72" r="14" fill="#0B3D2E"/><g class="wheel"><circle cx="48" cy="72" r="7" fill="#D2E6D9"/><rect x="47" y="65" width="2" height="14" fill="#0B3D2E"/></g><circle cx="156" cy="72" r="14" fill="#0B3D2E"/><g class="wheel"><circle cx="156" cy="72" r="7" fill="#D2E6D9"/><rect x="155" y="65" width="2" height="14" fill="#0B3D2E"/></g></g></svg>`;
const BUS='';
const $=s=>document.querySelector(s);
const F=n=>n.toLocaleString("fr-FR")+" F";
const deps=[
 {id:1,line:"Dakar",day:"Samedi",time:"08h",price:15000,taken:[1,2,5,6,9]},
 {id:2,line:"Fouta",day:"Samedi",time:"08h",price:5000,taken:[1,4,7,8,10,11]},
 {id:3,line:"Dakar",day:"Mercredi",time:"07h",price:15000,taken:[3],pos:3},
 {id:4,line:"Fouta",day:"Dimanche",time:"09h",price:5000,taken:[]},
 {id:5,line:"Dakar",dir:"Dakar → Gounass",day:"Mercredi",time:"06h",price:15000,taken:[2,3],special:"Daaka"},
 {id:6,line:"Dakar",dir:"Gounass → Dakar",day:"Samedi",time:"14h",price:15000,taken:[1,2,3,4,5,6,7,8,9,10,11,12],special:"Daaka"}
];
const route=d=>d.dir||("Gounass → "+d.line);
const STOPS={Dakar:["Médina Gounass","Tambacounda","Kaffrine","Kaolack","Thiès","Dakar"],Fouta:["Médina Gounass","Tambacounda","Bakel","Matam","Ourossogui"]};
const stops=d=>{const a=d.arrets||STOPS[d.line]||[];return d.dir&&d.dir.indexOf("Gounass")!==0?a.slice().reverse():a};
function statusText(d){const st=stops(d),n=st.length,p=d.pos==null?-1:d.pos;return p<0?"🕓 Pas encore parti":p>=n-1?"✅ Arrivé à "+st[n-1]:p===0?"🚌 Parti de "+st[0]:"🚌 Passé à "+st[p]}
function trkCards(){return deps.filter(d=>!d.cancelled&&d.pos!=null&&d.pos>=0&&d.pos<stops(d).length-1).map(d=>`<button class="dep" data-tr="${d.id}"><div class="row"><span class="when">${d.day} ${d.time}</span><span class="badge g">🚌 En route</span></div><div class="sub">${route(d)}</div><b>${statusText(d)}</b><span class="line">Voir où est le minibus</span></button>`).join("")}
let cur,sel=new Set(),filt="Tous",bag=0,pay=0,bookings=[],notice="",waitlist=[];
const BAGS=[["",0]],PAYS=["Wave","Orange Money","Au chauffeur"];
let scr="sp";function show(id){if(id!=="tour")scr=id;const gv=["home","seats","tk","bil","trk","ver","aid"].includes(id)?"block":"none";document.querySelectorAll(".gbtn").forEach(b=>b.style.display=gv);document.querySelectorAll(".screen").forEach(e=>e.classList.toggle("on",e.id===id));$("#"+id).scrollTop=0;$("#tabs").classList.toggle("v",["home","bil","aid","ver"].includes(id));document.querySelectorAll("#tabs button").forEach(b=>b.classList.toggle("on",b.dataset.t===id))}
$("#drive1").innerHTML=BUS_OLD+"<i class='dust'></i>".repeat(5);$("#mini").innerHTML="<span class='vis'>Visiter le minibus</span>";
/* splash -> onboarding */
let t1=setTimeout(()=>show("ob"),4200);
$("#sp").onclick=()=>{clearTimeout(t1);show("ob")};
/* onboarding */
const sl=[
 ["Choisis ton départ","Fouta ou Dakar, le jour et l’heure.","M20 70h80M30 70V40h60v30M40 40V25h40v15",1],
 ["Choisis ta place","Un minibus de 12 places. Prends la tienne, ou toutes les places libres d’un coup.","M30 30h20v30H30zM70 30h20v30H70zM30 70h60"],
 ["Reçois ton billet","Tu reçois un billet avec un code. Montre-le au chauffeur, c’est tout.","M25 55l20 20 50-50"],
 ["Lawol Diamm","Bon voyage !","M15 75C40 20 70 90 105 30"]
];
let i=0,timer;
$("#track").innerHTML=sl.map(s=>`<div class="slide"><div class="art">${s[3]?"<div class='b3 vis'><span>360°</span></div><span class='tap'>Touche pour visiter le minibus</span>":""}<svg ${s[3]?'style="display:none" ':""}width="120" height="100" viewBox="0 0 120 100" fill="none" stroke="#F6B72B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="${s[2]}"/></svg></div><h2>${s[0]}</h2><p>${s[1]}</p></div>`).join("");
$("#dots").innerHTML=sl.map(()=>"<i></i>").join("");
function go(n){i=n;$("#track").style.transform=`translateX(-${i*100}%)`;[...$("#dots").children].forEach((d,k)=>d.classList.toggle("on",k===i));$("#next").textContent=i===sl.length-1?"Commencer":"Suivant"}
function auto(){clearInterval(timer);timer=setInterval(()=>{if(i<sl.length-1)go(i+1)},3800)}
go(0);auto();
$("#next").onclick=()=>{if(i<sl.length-1){go(i+1);auto()}else{clearInterval(timer);renderHome();show("home")}};
/* home */
function renderHome(){
 $("#chips").innerHTML=["Tous","Dakar","Fouta","Daaka"].map(c=>`<button class="chip ${c===filt?"on":""}" data-c="${c}">${c}</button>`).join("");
 $("#chips").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{filt=b.dataset.c;renderHome()});
 $("#list").innerHTML=trkCards()+deps.filter(d=>!d.cancelled&&(filt==="Tous"||(filt==="Daaka"?!!d.special:d.line===filt))).map(d=>{
  const free=12-d.taken.length;
  return `<button class="dep" data-id="${d.id}"><div class="row"><span class="when">${d.day} ${d.time}${d.special?` <span class="badge o" style="vertical-align:middle">${d.special}</span>`:""}</span><span class="line">${route(d)}</span></div><div class="dots12">${Array.from({length:12},(_,n)=>`<i class="${d.taken.includes(n+1)?"t":""}"></i>`).join("")}</div><div class="row"><span class="badge ${free===0?"r":free<=4?"o":"g"}">${free===0?"Complet":free<=4?"Presque plein : "+free+" libres":free+" places libres"}</span><b>${F(d.price)} / place</b></div></button>`}).join("");
 $("#list").querySelectorAll(".dep").forEach(b=>b.onclick=()=>b.dataset.tr?openTrack(+b.dataset.tr):openSeats(+b.dataset.id));
}
/* seats */
function openSeats(id){cur=deps.find(d=>d.id===id);sel=new Set();
 bag=0;pay=0;$("#who").value="";$("#tel").value="";$("#sTitle").textContent=route(cur);$("#sSub").textContent=cur.day+" à "+cur.time+" · "+F(cur.price)+" / place";
 pills();drawSeats();show("seats")}
function pills(){
 
 $("#pays").innerHTML=PAYS.map((p,k)=>`<button class="pill ${k===pay?"on":""}" data-k="${k}">${p}</button>`).join("");
 
 $("#pays").querySelectorAll(".pill").forEach(b=>b.onclick=()=>{pay=+b.dataset.k;pills()});
}
function drawSeats(){
 let h="";
 for(let n=1;n<=12;n++){
  const t=cur.taken.includes(n),s=sel.has(n);
  h+=`<button class="seat ${t?"t":""} ${s?"s":""}" data-n="${n}" ${t?"disabled":""} aria-label="Place ${n}">${n}</button>`;
  if(n%3===2)h+="<span></span>";
 }
 $("#grid").innerHTML=h;
 $("#grid").querySelectorAll(".seat:not(.t)").forEach(b=>b.onclick=()=>{const n=+b.dataset.n;sel.has(n)?sel.delete(n):sel.add(n);drawSeats()});
 const free=12-cur.taken.length,all=sel.size===free&&free>0;
 $("#all").textContent=all?"Annuler : toutes les places":"Prendre toutes les places libres ("+free+")";
 $("#all").onclick=()=>{if(all)sel.clear();else for(let n=1;n<=12;n++)if(!cur.taken.includes(n))sel.add(n);drawSeats()};
 $("#cnt").textContent=!sel.size?"Aucune place choisie":sel.size>4?sel.size+" places":(sel.size>1?"Places ":"Place ")+[...sel].sort((a,b)=>a-b).join(", ");
 $("#sum").textContent=F(sel.size*cur.price+(sel.size?BAGS[bag][1]:0));
 const full=free===0;$("#go").textContent=full?"Me mettre en liste d’attente":"✅ Réserver";$("#go").disabled=!full&&sel.size===0;$("#all").style.display=full?"none":"";
}
$("#back").onclick=()=>show("home");
$("#go").onclick=()=>doReserve();
function doReserve(){if(12-cur.taken.length===0){waitlist.push({dep:cur});notice="Tu es sur la liste d’attente. Si une place se libère, tu seras prévenu.";renderBil();show("bil");return}const seats=[...sel].sort((a,b)=>a-b),code="GX-"+Math.random().toString(36).slice(2,6).toUpperCase();cur.taken.push(...seats);
 const bk={code,dep:cur,seats,total:seats.length*cur.price,pay:PAYS[pay],who:$("#who").value.trim(),tel:$("#tel").value.trim(),at:new Date().toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"}),used:false};bookings.push(bk);showTicket(bk);burst()}
$("#home2").onclick=()=>{renderHome();show("home")};
const PH=[{"src": "assets/photos/p0.jpg", "w": 946, "h": 579, "fit": "slice"}, {"src": "assets/photos/p1.jpg", "w": 967, "h": 612, "fit": "slice"}, {"src": "assets/photos/p2.jpg", "w": 1002, "h": 646, "fit": "slice"}, {"src": "assets/photos/p3.jpg", "w": 970, "h": 616, "fit": "slice"}, {"src": "assets/photos/p4.jpg", "w": 993, "h": 625, "fit": "slice"}, {"src": "assets/photos/p5.jpg", "w": 930, "h": 680, "fit": "slice"}, {"src": "assets/photos/p6.jpg", "w": 963, "h": 577, "fit": "slice"}, {"src": "assets/photos/p7.jpg", "w": 928, "h": 570, "fit": "slice"}, {"src": "assets/photos/p8.jpg", "w": 977, "h": 610, "fit": "slice"}, {"src": "assets/photos/p9.jpg", "w": 880, "h": 621, "fit": "slice"}];
let tour=0,cc=[400,260],kk=1,moving=0,gid=0,drag=null,moved=0,yaw=0,ang=0,spinOff=0,auto2=0;
const TURN=[7,8,2,5,9,3,6];
function mp(ph,u,v){const sc=ph.fit==='meet'?Math.min(800/ph.w,520/ph.h):Math.max(800/ph.w,520/ph.h),dw=ph.w*sc,dh=ph.h*sc,ox=(800-dw)/2,oy=(520-dh)/2;return [ox+u*dw,oy+v*dh,ox,oy,dw,dh]}
$('#tsvg').insertAdjacentHTML('afterbegin',`<defs>${PH.map((o,i)=>{const m=mp(o,0,0);return `<image id='ph${i}' href='${o.src}' x='${m[2]}' y='${m[3]}' width='${m[4]}' height='${m[5]}'/>`}).join('')}</defs>`);
const STEPS=[
 {ph:7,turn:1,t:'Fais le tour du minibus',cap:'Tour à 360°',d:'Un Toyota HiAce. Glisse le doigt pour tourner autour, ou laisse-le tourner tout seul.',k:1},
 {ph:2,u:.69,v:.69,k:2.2,l:'Porte coulissante',cap:'Porte coulissante',t:'La porte coulissante',d:'Tu montes et tu descends par là. Laisse le passage libre aux autres voyageurs.'},
 {ph:4,u:.65,v:.45,k:2,l:'Ta place',cap:'Ta place',t:'Ta place assise',d:'Chaque place a son numéro. Dans l’app, tu touches le même numéro pour la réserver.'},
 {ph:4,u:.60,v:.85,k:2.8,l:'Ceinture',cap:'Ceinture',t:'La ceinture',d:'Chaque place a sa ceinture, avec une boucle rouge. Attache-la dès que tu t’assois.'},
 {ph:0,u:.50,v:.80,k:2,l:'Allée centrale',cap:'Allée centrale',t:'L’allée centrale',d:'Avance par l’allée jusqu’à ta rangée. Les places sont en rangées de trois.'},
 {ph:0,u:.57,v:.09,k:2.4,l:'Éclairage',cap:'Éclairage',t:'L’éclairage',d:'Des lumières au plafond pour voyager de nuit ou à l’aube.'},
 {ph:1,u:.23,v:.65,k:2,l:'Chauffeur',cap:'Le chauffeur',t:'Le poste du chauffeur',d:'Ton chauffeur est devant. Son numéro est sur ton billet, tu peux l’appeler.'},
 {ph:1,u:.44,v:.58,k:2.6,l:'Climatisation',cap:'Climatisation',t:'L’aération',d:'Des bouches d’aération et la climatisation à l’avant pour voyager à l’aise.'},
 {ph:1,u:.06,v:.37,k:2.4,l:'Poignée',cap:'Poignée',t:'La poignée',d:'Une poignée pour te tenir en montant, en descendant ou sur une route abîmée.'},
 {ph:9,u:.65,v:.45,k:1.8,l:'Arrière',cap:'Vue arrière',t:'L’arrière du minibus',d:'Voilà l’arrière du minibus, avec sa grande vitre.'},
 {ph:7,t:'Lawol Diamm',cap:'Lawol Diamm',d:'Bon voyage !',k:1}
];
function target(st){if(st.u==null)return[400,260];const m=mp(PH[st.ph],st.u,st.v),a=mp(PH[st.ph],0,0),hw=400/st.k,hh=260/st.k;
 return [a[4]>2*hw?Math.max(a[2]+hw,Math.min(a[2]+a[4]-hw,m[0])):400,a[5]>2*hh?Math.max(a[3]+hh,Math.min(a[3]+a[5]-hh,m[1])):260]}
function buildScene(){const st=STEPS[tour],ph=PH[st.ph];
 let s=`<rect width='800' height='520' style='fill:var(--night)'/>`;
 if(st.turn){const n=TURN.length,f=(((ang/360*n)%n)+n)%n,i0=Math.floor(f),t=f-i0,o=Math.max(0,Math.min(1,(t-.38)/.24));
  return s+`<defs><clipPath id='rc'><rect width='800' height='520' rx='28'/></clipPath></defs><g transform='translate(110 80) scale(.72)'><g clip-path='url(#rc)'><use href='#ph${TURN[i0]}'/><use href='#ph${TURN[(i0+1)%n]}' opacity='${o.toFixed(2)}'/></g></g><text x='52' y='290' font-size='72' font-weight='800' fill='#F6B72B' text-anchor='middle' font-family='Figtree,sans-serif'>‹</text><text x='748' y='290' font-size='72' font-weight='800' fill='#F6B72B' text-anchor='middle' font-family='Figtree,sans-serif'>›</text>`}
 s+=`<use href='#ph${st.ph}'/>`;
 STEPS.forEach((o,n)=>{if(o.ph!==st.ph||o.u==null||o.turn)return;const m=mp(ph,o.u,o.v),x=m[0],y=m[1];s+=`<g class='pin' data-i='${n}'><circle cx='${x}' cy='${y}' r='22' fill='transparent'/><circle class='ring' cx='${x}' cy='${y}' r='9'/><circle class='c' cx='${x}' cy='${y}' r='9' stroke='#fff' stroke-width='3'/></g>`});
 if(st.u!=null&&!moving){const m=mp(ph,st.u,st.v),x=m[0],y=m[1],c=1/st.k,w=(st.l.length*20+50)*c,h=56*c,dx=x>400?-1:1,lx=dx>0?x+50*c:x-50*c-w,ly=y-100*c,sx=lx+w/2,sy=ly+h,tx=x,ty=y-18*c,an=Math.atan2(ty-sy,tx-sx),bx=tx-18*c*Math.cos(an),by=ty-18*c*Math.sin(an),px=-10*c*Math.sin(an),py=10*c*Math.cos(an);
  s+=`<g class='cl on'><line x1='${sx}' y1='${sy}' x2='${bx}' y2='${by}' stroke='#F6B72B' stroke-width='${5*c}' stroke-dasharray='${12*c} ${7*c}'/><polygon points='${tx},${ty} ${bx+px},${by+py} ${bx-px},${by-py}' fill='#F6B72B'/><rect x='${lx}' y='${ly}' width='${w}' height='${h}' rx='${h/2}' fill='#F6B72B' stroke='#0B3D2E' stroke-width='${3*c}'/><text x='${lx+w/2}' y='${ly+h*0.7}' text-anchor='middle' font-size='${38*c}' font-weight='800' fill='#0B3D2E' font-family='Figtree,sans-serif'>${st.l}</text></g>`}
 return s}
function draw(){const cam=$('#cam');cam.innerHTML=buildScene();cam.style.transform=`translate(${400-cc[0]*kk}px,${260-cc[1]*kk}px) scale(${kk})`}
function spinLoop(){if(!STEPS[tour].turn||spinOff||!$('#tour').classList.contains('on')){auto2=0;return}ang+=.35;draw();auto2=requestAnimationFrame(spinLoop)}
function startSpin(){if(!auto2&&STEPS[tour].turn&&!spinOff)auto2=requestAnimationFrame(spinLoop)}
function card(){const st=STEPS[tour];$('#tt').textContent=st.t;$('#tp').textContent=st.d;$('#cap').textContent=st.cap;
 $('#tdots').innerHTML=STEPS.map((_,m)=>`<i class='${m<=tour?'on':''}'></i>`).join('');
 $('#tprev').style.visibility=tour?'visible':'hidden';
 $('#tnext').textContent=tour===STEPS.length-1?'Choisir mon départ':'Suivant'}
function flip(){const t=$('#tilt');t.classList.remove('flip');void t.offsetWidth;t.classList.add('flip')}
function goTo(n){const prev=STEPS[tour].ph;tour=Math.max(0,Math.min(STEPS.length-1,n));const st=STEPS[tour],tc=target(st),tk=st.u==null?1:st.k,my=++gid;card();
 let d=0;if(st.ph!==prev||st.turn){cc=[400,260];kk=1;moving=1;draw();flip();d=450}
 const f={k:kk,x:cc[0],y:cc[1]},t0=performance.now()+d;moving=1;
 (function step(t){if(my!==gid)return;const q=Math.max(0,Math.min(1,(t-t0)/900)),e=q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2;kk=f.k+(tk-f.k)*e;cc=[f.x+(tc[0]-f.x)*e,f.y+(tc[1]-f.y)*e];if(q>=1){moving=0;startSpin()}draw();if(q<1)requestAnimationFrame(step)})(t0)}
function openTour(){clearInterval(timer);gid++;tour=0;ang=0;spinOff=0;cc=[400,260];kk=1;moving=0;card();draw();show('tour');flip();startSpin()}
document.addEventListener('click',e=>{if(e.target.closest('#sp'))return;if(e.target.closest('.real,.vis'))openTour();const g=e.target.closest('.pin');if(g&&!moved)goTo(+g.dataset.i)});
$('#tnext').onclick=()=>{if(tour===STEPS.length-1){renderHome();show('home')}else goTo(tour+1)};
$('#tprev').onclick=()=>goTo(tour-1);
$('#tclose').onclick=()=>{gid++;show(scr);if(scr==='ob')auto()};
const stg=$('#stage');
stg.onpointerdown=e=>{drag={x:e.clientX,y0:yaw,a0:ang};moved=0};
stg.onpointermove=e=>{const t=$('#tilt');
 if(drag&&e.buttons){const dx=e.clientX-drag.x;if(Math.abs(dx)>5)moved=1;
  if(moved&&STEPS[tour].turn){spinOff=1;ang=drag.a0-dx*.5;draw()}
  else if(moved){yaw=Math.max(-.6,Math.min(.6,drag.y0+dx*.005));t.classList.remove('flip');t.style.transition='none';t.style.transform=`perspective(800px) rotateY(${yaw*50}deg) rotateX(${-yaw*4}deg)`}}
 else if(e.pointerType==='mouse'&&!drag){const r=stg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;t.style.transition='';t.style.transform=`rotateY(${x*10}deg) rotateX(${-y*8}deg)`}};
stg.onpointerup=stg.onpointerleave=()=>{drag=null;yaw=0;const t=$('#tilt');t.style.transition='transform .6s cubic-bezier(.2,.8,.2,1)';t.style.transform=''};
const DN={Dimanche:0,Lundi:1,Mardi:2,Mercredi:3,Jeudi:4,Vendredi:5,Samedi:6},MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const JOURS=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
function fmtDate(iso){const d=new Date(iso+'T00:00:00');return JOURS[d.getDay()]+' '+d.getDate()+' '+MOIS[d.getMonth()]+' '+d.getFullYear()}
function dayLabel(iso){const d=new Date(iso+'T00:00:00');return JOURS[d.getDay()]+' '+String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),4500)}
function gerantOk(){return true}
function showLogin(){}
function nd(day){const d=new Date(),n=(DN[day]-d.getDay()+7)%7;d.setDate(d.getDate()+(n||7));return day+' '+d.getDate()+' '+MOIS[d.getMonth()]+' '+d.getFullYear()}
function pseudoQR(c){let q='';for(let k=0;k<81;k++){const r=(c.charCodeAt(k%7)*(k+7)+k*k)%5;q+=`<i class="${r<2?'o':''}"></i>`}return `<div class="qr">${q}</div>`}
function showTicket(bk){const d=bk.dep,date=d.date?fmtDate(d.date):nd(d.day),seats=bk.seats.join(' · ');
 const rows=[['Date',date],['Heure de départ',d.time.replace('h',' h 00')],['Ligne',route(d)],['Place'+(bk.seats.length>1?'s':''),bk.seats.join(', ')],['Passager',bk.who||'Moi'],['Montant',F(bk.total)],['Paiement',bk.pay],['Départ','Gare routière de Gounass'],['Minibus','DK 0000 AA (exemple)'],['Rappel',bk.tel?'WhatsApp au '+bk.tel+', la veille et 2 h avant':'Non activé'],['Réservé le',bk.at]];
 $('#ticket').innerHTML=`<div class='plc'><span>${bk.seats.length>1?'Tes places':'Ta place'}</span><b>${seats}</b></div><div class='tgrid'><div class='qrbox' id='qrbox'></div><div><div class='sub'>${route(d)}</div><div class='big'>${d.day} ${d.time}</div><div class='sub'>${date}</div><div class='st ${bk.used||bk.cancelled?'u':'v'}'>${bk.cancelled?'Départ annulé':bk.used?'Embarqué':'Valide'}</div></div></div><div class='perf'></div>`+rows.map(r=>`<div class='kv'><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')+`<div class='perf'></div><div class='sub' style='text-align:center'>Billet n°</div><div class='big' style='text-align:center'>${bk.code}</div><div class='big' style='text-align:center;color:var(--free);font-size:24px;margin-top:8px'>Lawol Diamm</div><div class='sub' style='text-align:center'>Bon voyage. Présente-toi 30 minutes avant le départ.</div><div class='sub' style='text-align:center;margin-top:6px'>Ne montre ton code qu’au gérant.</div>`;
 const payload=['GX',bk.code,d.line,date,d.time,bk.seats.join(',')].join('|');
 try{new QRCode($('#qrbox'),{text:payload,width:128,height:128,colorDark:'#0B3D2E',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M})}catch(err){$('#qrbox').innerHTML=pseudoQR(bk.code)}
 $('#wa').href='https://wa.me/?text='+encodeURIComponent('Billet Gounass Voyage n° '+bk.code+' : '+d.day+' '+d.time+', '+route(d)+', place(s) '+bk.seats.join(', ')+'.');
 $('#vf').onclick=()=>gate(()=>{$('#vcode').value=bk.code;doVerify();show('ver')});$('#trkbtn').onclick=()=>openTrack(d.id);curTicket=bk;
 show('tk')}
function doVerify(){const c=$('#vcode').value.trim().toUpperCase(),b=bookings.find(x=>x.code===c);
 $('#vres').innerHTML=b?`<div class='dep'><div class='row'><span class='when'>${b.dep.day} ${b.dep.time}</span><span class='badge ${b.cancelled?'r':b.used?'o':'g'}'>${b.cancelled?'Départ annulé':b.used?'Déjà embarqué':'Billet valide'}</span></div><div class='sub'>${route(b.dep)}, place${b.seats.length>1?'s':''} ${b.seats.join(', ')}, ${b.who||'Moi'}</div>${b.used||b.cancelled?'':`<button class='go' id='emb'>Marquer comme embarqué</button>`}</div>`:`<div class='dep'><span class='badge r'>Billet introuvable</span><div class='sub'>Vérifie le code. Chaque billet est unique.</div></div>`;
 const e=$('#emb');if(e)e.onclick=()=>toggleBoard(b.code);renderMgr()}
function toggleBoard(code){const k=bookings.find(x=>x.code===code);k.used=!k.used;renderMgr();if($('#vcode').value.trim().toUpperCase()===k.code)doVerify()}
function cancelDepart(id){const d=deps.find(x=>x.id===id);d.cancelled=true;bookings.filter(k=>k.dep===d).forEach(k=>k.cancelled=true);renderMgr();renderHome()}
function setPosition(id,idx){const d=deps.find(y=>y.id===id);d.pos=idx;d.posAt=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}).replace(':',' h ');renderHome()}
function renderMgr(){const m=$('#mgr');
 m.innerHTML=deps.map(d=>{const bs=bookings.filter(b=>b.dep===d),on=bs.reduce((n,b)=>n+(b.used?b.seats.length:0),0),wl=encodeURIComponent('Départ '+d.day+' '+d.time+', '+route(d)+'\n'+bs.map(b=>'Place '+b.seats.join(', ')+' : '+(b.who||'Client')+' ('+b.code+')').join('\n'));
  return `<div class='dep'><div class='row'><span class='when'>${d.day} ${d.time}</span><span class='line'>${route(d)}</span></div>${d.special?`<span class='badge o'>Départ spécial ${d.special}</span>`:''}${d.cancelled?`<span class='badge r'>Départ annulé</span>`:`<div class='sub'>${d.taken.length} places sur 12 vendues, ${on} embarquée${on>1?'s':''}</div>`}`+(d.cancelled?'':posSel(d))+(bs.length?bs.map(b=>`<div class='kv'><span>${b.code}, place${b.seats.length>1?'s':''} ${b.seats.join(', ')}<br>${b.who||'Moi'}</span>${d.cancelled?'':`<button class='pill ${b.used?'on':''}' data-c='${b.code}'>${b.used?'Embarqué':'Marquer embarqué'}</button>`}</div>`).join(''):`<div class='sub'>Aucune réservation faite dans cette session.</div>`)+(bs.length&&!d.cancelled?`<a class='all' style='display:block;text-align:center;text-decoration:none' target='_blank' rel='noopener' href='https://wa.me/?text=${wl}'>Envoyer la liste au chauffeur (WhatsApp)</a>`:'')+(d.cancelled?'':`<button class='all' data-x='${d.id}' style='border-color:#D93A3A;color:#D93A3A'>Annuler ce départ</button>`)+`</div>`}).join('');
 m.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>toggleBoard(b.dataset.c));
 m.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>cancelDepart(+b.dataset.x));
 m.querySelectorAll('[data-pos]').forEach(x=>x.onchange=()=>setPosition(+x.dataset.pos,+x.value));
 $('#adep').innerHTML=deps.filter(d=>!d.cancelled&&d.taken.length<12).map(d=>`<option value='${d.id}'>${d.day} ${d.time}, ${route(d)}</option>`).join('')}
$('#ncreate').onclick=()=>createDepart();
function createDepart(){const t=$('#ntime').value||'08:00',h=t.slice(0,2)+'h'+(t.slice(3)==='00'?'':t.slice(3)),dt=$('#ndate').value;if(!dt){$('#nmsg').textContent='Choisis la date du départ.';return}
 const line=$('#nline').value,dir=$('#nsens').value==='in'?line+' → Gounass':'Gounass → '+line;
 deps.push({id:Math.max(...deps.map(d=>d.id))+1,line,dir,date:dt,day:dayLabel(dt),time:h,price:+$('#nprice').value||5000,taken:[],special:$('#nspec').checked?'Daaka':undefined});$('#nmsg').textContent='Départ créé : '+dayLabel(dt)+' '+h+'.';renderMgr();renderHome()}
$('#abook').onclick=()=>agentBook();
function agentBook(){const d=deps.find(x=>x.id===+$('#adep').value);if(!d)return;const n=Math.max(1,Math.min(12,+$('#aseats').value||1)),fr=[];for(let k=1;k<=12;k++)if(!d.taken.includes(k))fr.push(k);if(fr.length<n){$('#amsg').textContent='Pas assez de places libres (il en reste '+fr.length+').';return}
 const seats=fr.slice(0,n);d.taken.push(...seats);const bk={code:'GX-'+Math.random().toString(36).slice(2,6).toUpperCase(),dep:d,seats,total:n*d.price,pay:'Au guichet',who:$('#aname').value.trim()||'Client',tel:'',at:new Date().toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}),used:false};bookings.push(bk);$('#amsg').textContent='';showTicket(bk)}
let scanStream=null,scanOn=0;
async function startScan(){const v=$('#cam2');try{if(!('BarcodeDetector' in window))throw 0;const det=new BarcodeDetector({formats:['qr_code']});scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});v.srcObject=scanStream;await v.play();$('#scanbox').style.display='block';scanOn=1;
 (async function loop(){if(!scanOn)return;try{const r=await det.detect(v);if(r.length){const t=r[0].rawValue.split('|');if(t[0]==='GX'){$('#vcode').value=t[1];stopScan();doVerify();return}}}catch(e){}requestAnimationFrame(loop)})()}
 catch(e){stopScan();$('#vres').innerHTML="<div class='dep'><span class='badge o'>Scan caméra indisponible</span><div class='sub'>Sur ce téléphone, tape le code du billet à la place.</div></div>"}}
function stopScan(){scanOn=0;if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null}$('#scanbox').style.display='none'}
$('#scanbtn').onclick=startScan;$('#scanstop').onclick=stopScan;
const root=document.documentElement;
function setTheme(t){root.setAttribute('data-theme',t);try{localStorage.setItem('gx-theme',t)}catch(e){}document.querySelectorAll('.thm').forEach(b=>{b.textContent=t==='dark'?'☀️':'🌙';b.title=t==='dark'?'Mode jour':'Mode sombre'})}
document.querySelectorAll('.top').forEach(h=>{const b=document.createElement('button');b.className='thm';b.setAttribute('aria-label','Changer de thème');b.onclick=()=>setTheme(root.getAttribute('data-theme')==='dark'?'light':'dark');h.appendChild(b)});
let th='light';try{th=localStorage.getItem('gx-theme')||'light'}catch(e){}setTheme(th);
let trk=null,trkFrom='home',curTicket=null;
function posSel(d){const st=stops(d),n=st.length,p=d.pos==null?-1:d.pos;return `<div class='lab'>Position du minibus</div><select class='inp' data-pos='${d.id}'><option value='-1' ${p<0?'selected':''}>Pas encore parti</option>${st.map((x,i)=>`<option value='${i}' ${i===p?'selected':''}>${i===0?'Parti de ':i===n-1?'Arrivé à ':'Passé à '}${x}</option>`).join('')}</select>`}
function openTrack(id){trkFrom=scr;trk=deps.find(d=>d.id===id);drawTrack();show('trk')}
function drawTrack(){const d=trk,st=stops(d),n=st.length,p=d.pos==null?-1:d.pos;
 $('#trkT').textContent=route(d);$('#trkS').textContent=d.day+' '+d.time;$('#trkst').textContent=statusText(d);
 $('#stops').style.setProperty('--p',(p<=0?0:Math.min(100,p/(n-1)*100))+'%');
 $('#stops').innerHTML=st.map((x,i)=>`<div class='stop ${i<p?'done':''} ${i===p?'cur':''}'><span class='dot'>${i===p?'🚌':i<p?'✓':''}</span><span>${x}</span></div>`).join('');
 $('#trkAt').textContent=d.posAt?'Mis à jour à '+d.posAt+'.':'Le gérant met à jour la position pendant le trajet.'}
$('#trkback').onclick=()=>show(trkFrom||'home');
function gate(fn){if(gerantOk())fn();else showLogin(fn)}
function say(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.rate=.9;speechSynthesis.speak(u)}catch(e){}}
const SAY={home:()=>'Choisis ton départ. Touche la ligne, Dakar ou Fouta, pour réserver une place.',
 seats:()=>'Tu choisis ta place. Les places vertes sont libres, les grises sont prises. Touche un numéro, puis touche Réserver.',
 tk:()=>curTicket?'Ta place est le numéro '+curTicket.seats.join(', ')+'. Départ '+curTicket.dep.day+' à '+curTicket.dep.time.replace('h',' heures ')+', direction '+curTicket.dep.line+'. Montre ce billet au gérant, trente minutes avant le départ. Lawol Diamm, bon voyage.':'',
 bil:()=>'Voici tes billets. Touche Voir le billet pour montrer ton numéro de place.',
 trk:()=>trk?route(trk)+'. '+statusText(trk).replace(/[^\p{L}\p{N}\s]/gu,''):'',
 ver:()=>'Espace du gérant.',aid:()=>'Voici comment ça marche. Choisis ton départ, touche ta place, paie, puis montre ton billet au gérant.'};
$('#sayBtn').onclick=()=>say((SAY[scr]||(()=>''))());
$('#simpleBtn').onclick=()=>{root.classList.toggle('simple');try{localStorage.setItem('gx-simple',root.classList.contains('simple')?'1':'')}catch(e){}};
try{if(localStorage.getItem('gx-simple'))root.classList.add('simple')}catch(e){}
$('#vgo').onclick=()=>doVerify();
function burst(){const t=$("#tk");for(let k=0;k<30;k++){const e=document.createElement("i");e.className="cf";e.style.cssText=`left:${46+Math.random()*8}%;--x:${Math.random()*360-180}px;--y:${-(110+Math.random()*190)}px;background:${["#F6B72B","#1FA463","#fff","#E9885A"][k%4]};animation-delay:${.5+Math.random()*.3}s`;t.appendChild(e);setTimeout(()=>e.remove(),3200)}}
function renderBil(){const l=$("#blist");
 l.innerHTML=bookings.length?bookings.map((b,k)=>`<div class="dep"><div class="row"><span class="when">${b.dep.day} ${b.dep.time}</span><span class="line">${b.cancelled?"Départ annulé":b.dep.line}</span></div><div class="sub">Place${b.seats.length>1?"s":""} ${b.seats.join(", ")}, code ${b.code}</div><div class="sub">Annulation et remboursement : voir l’onglet Aide.</div><button class="go" data-o="${k}">🎟️ Voir le billet</button><button class="all" data-t="${b.dep.id}">📍 Où est le minibus ?</button><button class="all" data-k="${k}">❌ Annuler cette réservation</button></div>`).join(""):`<div class="dep"><b>Aucun billet</b><div class="sub">Choisis un départ, tes réservations apparaîtront ici.</div></div>`;
 if(notice){l.insertAdjacentHTML("afterbegin",`<div class="dep"><b>${notice}</b></div>`);notice=""}if(waitlist.length){l.insertAdjacentHTML("beforeend",`<h3 style="margin-top:6px">Liste d’attente</h3>`+waitlist.map((w,k)=>{const fr=12-w.dep.taken.length>0&&!w.dep.cancelled;return `<div class="dep"><div class="row"><span class="when">${w.dep.day} ${w.dep.time}</span><span class="badge ${fr?"g":"o"}">${fr?"Une place est libre":"En attente"}</span></div><div class="sub">${route(w.dep)}</div>${fr?`<button class="go" data-wb="${k}">Réserver maintenant</button>`:""}<button class="all" data-wq="${k}">Quitter la liste</button></div>`}).join(""));
 l.querySelectorAll("[data-wb]").forEach(b=>b.onclick=()=>{const w=waitlist.splice(+b.dataset.wb,1)[0];openSeats(w.dep.id)});
 l.querySelectorAll("[data-wq]").forEach(b=>b.onclick=()=>leaveWait(+b.dataset.wq))}
 l.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>showTicket(bookings[+b.dataset.o]));l.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>openTrack(+b.dataset.t));l.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>cancelBooking(+b.dataset.k))}
function leaveWait(k){waitlist.splice(k,1);renderBil()}
function cancelBooking(k){const x=bookings.splice(k,1)[0];x.dep.taken=x.dep.taken.filter(n=>!x.seats.includes(n));notice="Réservation annulée. "+(x.pay==="Au chauffeur"?"Tu n’avais rien payé à l’avance, donc rien à rembourser.":"Ton remboursement revient sur ton "+x.pay+", selon la règle de l’onglet Aide.")+(waitlist.some(w=>w.dep===x.dep)?" Une place est libérée : la personne en liste d’attente est prévenue.":"");renderBil();renderHome()}
document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>{const t=b.dataset.t;stopScan();if(t==="home")renderHome();if(t==="bil")renderBil();if(t==="ver"){if(!gerantOk()){showLogin();return}$("#vres").innerHTML="";renderMgr()}show(t)});
