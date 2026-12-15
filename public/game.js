(()=> {
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
const W=960,H=600,T=40,cols=24,rows=15;
const keys={};let tick=0,toastTimer=0,questKills=0;
const player={x:480,y:330,hp:100,maxHp:100,mp:40,maxMp:40,xp:0,level:1,potions:3,coins:25,dir:1,attack:0,skill:0};
const remotePlayers=new Map();
const myId=Math.random().toString(36).slice(2,10);
const myName=(localStorage.getItem('etherniaName')||('Aventurero'+Math.floor(Math.random()*900+100))).slice(0,16);
let socket=null,netReady=false,lastSent=0;
function connectMultiplayer(){
 const scheme=location.protocol==='https:'?'wss':'ws';
 const url=(location.protocol==='file:'?'ws://localhost:10000':`${scheme}://${location.host}`);
 try{
  socket=new WebSocket(url);
  socket.addEventListener('open',()=>{netReady=true;document.getElementById('online-status').textContent='● Conectado';document.getElementById('online-status').className='online';socket.send(JSON.stringify({type:'join',name:myName,x:player.x,y:player.y}));log('Conectado al mundo online. ¡Otros aventureros pueden unirse!')});
  socket.addEventListener('message',ev=>{let m;try{m=JSON.parse(ev.data)}catch{return}
   if(m.type==='state'){remotePlayers.clear();(m.players||[]).forEach(p=>{if(p.id!==myId)remotePlayers.set(p.id,p)});document.getElementById('online-count').textContent=String((m.players||[]).length)}
   if(m.type==='chat'){addChat(`${m.name}: ${m.text}`)}
   if(m.type==='notice')addChat(m.text);
  });
  socket.addEventListener('close',()=>{netReady=false;document.getElementById('online-status').textContent='○ Desconectado';document.getElementById('online-status').className='offline';document.getElementById('online-count').textContent='0'});
  socket.addEventListener('error',()=>{netReady=false});
 }catch(e){document.getElementById('online-status').textContent='○ Sin servidor'}
}
function sendPosition(){
 if(!netReady||!socket||socket.readyState!==WebSocket.OPEN)return;
 if(tick-lastSent<5)return;lastSent=tick;
 socket.send(JSON.stringify({type:'move',x:Math.round(player.x),y:Math.round(player.y),dir:player.dir,level:player.level}));
}
function addChat(message){
 const el=document.getElementById('chat-messages');const row=document.createElement('div');row.textContent=message;el.appendChild(row);while(el.children.length>8)el.removeChild(el.firstChild);el.scrollTop=el.scrollHeight;
}
function sendChat(){
 const input=document.getElementById('chat-input'),value=input.value.trim().slice(0,120);if(!value)return;
 if(!netReady){addChat('Conéctate al servidor para usar el chat.');input.value='';return}
 socket.send(JSON.stringify({type:'chat',text:value}));input.value='';
}

const obstacles=[];
for(let i=0;i<65;i++){let x=(i*137+71)%W,y=(i*83+29)%H;if(Math.abs(x-480)>90||Math.abs(y-330)>70)obstacles.push({x,y,type:i%3});}
const mobs=[];for(let i=0;i<9;i++)mobs.push({x:130+(i*97)%700,y:100+(i*61)%390,hp:35,max:35,alive:true,hit:0,respawn:0});
const npc={x:760,y:260};
function log(s){document.getElementById('log').textContent=s}
function toast(s){let el=document.getElementById('toast');el.textContent=s;el.style.opacity=1;toastTimer=100}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function text(s,x,y,c='#fff',size=12){ctx.fillStyle=c;ctx.font=`bold ${size}px monospace`;ctx.fillText(s,x,y)}
function drawTree(x,y){rect(x-5,y+5,10,15,'#49352b');rect(x-15,y-8,30,22,'#183c32');rect(x-11,y-16,22,15,'#245341');rect(x-5,y-22,10,9,'#32674b');rect(x-9,y-9,4,4,'#4d8060')}
function drawWorld(){
 rect(0,0,W,H,'#182c27');
 for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T){let n=((x*7+y*13)%5);rect(x,y,T,T,['#20382e','#223b30','#1f352c','#243c31','#1d342b'][n]);if((x+y)%3===0)rect(x+8,y+10,2,2,'#52634a');}
 // worn path
 ctx.fillStyle='#554b3b';ctx.beginPath();ctx.moveTo(390,600);ctx.lineTo(450,300);ctx.lineTo(600,180);ctx.lineTo(960,160);ctx.lineTo(960,215);ctx.lineTo(620,230);ctx.lineTo(490,340);ctx.lineTo(440,600);ctx.fill();
 obstacles.forEach(o=>drawTree(o.x,o.y));
 // ruins
 rect(70,80,115,12,'#55565a');rect(70,80,12,90,'#55565a');rect(170,80,12,90,'#55565a');rect(70,158,112,12,'#55565a');
 text('BOSQUE DE CENIZA',18,28,'#d1d8c5',15);
}
function drawChar(x,y,color,kind='player',dir=1){
 // shadow, pixel body and head
 rect(x-10,y+10,20,5,'#101713');rect(x-7,y-7,14,19,color);rect(x-6,y-17,12,11,'#d2a17b');rect(x-7,y-18,14,5,kind==='player'?'#b9c8d9':'#28352d');rect(x-4+(dir>0?3:0),y-13,2,2,'#151515');rect(x+2+(dir>0?3:0),y-13,2,2,'#151515');
 if(kind==='player'){rect(x-10,y-4,4,11,'#9aa9bb');rect(x+6,y-4,4,11,'#9aa9bb');rect(x+dir*10,y-8,3,19,'#c5cbd2');rect(x+dir*12,y-11,2,5,'#e5d9a6');}
}
function drawMob(m){if(!m.alive)return;rect(m.x-12,m.y+8,24,4,'#101713');rect(m.x-12,m.y-5,24,13,'#526d54');rect(m.x-8,m.y-12,16,10,'#6f966d');rect(m.x-6,m.y-9,3,3,'#e5d9a6');rect(m.x+3,m.y-9,3,3,'#e5d9a6');if(m.hp<m.max){rect(m.x-15,m.y-20,30,4,'#292929');rect(m.x-15,m.y-20,30*m.hp/m.max,4,'#bd4d56')}}
function draw(){
 ctx.clearRect(0,0,W,H);drawWorld();
 // npc
 rect(npc.x-10,npc.y+9,20,4,'#101713');rect(npc.x-8,npc.y-8,16,19,'#b48b54');rect(npc.x-7,npc.y-18,14,11,'#d5aa83');rect(npc.x-8,npc.y-19,16,5,'#d8c78b');text('GUARDIÁN',npc.x-35,npc.y-27,'#f1d99b',10);
 mobs.forEach(drawMob);
 remotePlayers.forEach(r=>{drawChar(r.x,r.y,'#9a6dbb','player',r.dir||1);text((r.name||'Aventurero')+' Nv.'+(r.level||1),r.x-38,r.y-27,'#d7b5ff',10)});
 drawChar(player.x,player.y,'#466f9c','player',player.dir);text(myName+' Nv.'+player.level,player.x-35,player.y-27,'#b8d9ff',10);
 if(player.attack>0){ctx.strokeStyle='#e9e1b3';ctx.lineWidth=4;ctx.beginPath();ctx.arc(player.x+player.dir*13,player.y-4,25,-1.1,1.1);ctx.stroke();player.attack--}
 if(player.skill>0){ctx.strokeStyle='#70baff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(player.x,player.y,38,0,Math.PI*2);ctx.stroke();player.skill--}
 // vignette
 let g=ctx.createRadialGradient(480,300,120,480,300,590);g.addColorStop(0,'#00000000');g.addColorStop(1,'#05090d88');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function updateUI(){
 const p=(id,v)=>document.getElementById(id).style.width=v+'%';
 p('hpbar',100*player.hp/player.maxHp);p('mpbar',100*player.mp/player.maxMp);p('xpbar',100*player.xp/(player.level*30));
 document.getElementById('hptext').textContent=`${player.hp}/${player.maxHp}`;document.getElementById('mptext').textContent=`${player.mp}/${player.maxMp}`;document.getElementById('xptext').textContent=`${player.xp}/${player.level*30}`;
 document.getElementById('class-label').textContent=`Guerrero · Nivel ${player.level}`;document.getElementById('quest-progress').textContent=`Limos derrotados: ${questKills}/3`;document.getElementById('inventory').innerHTML=`<span>🧪 Poción × ${player.potions}</span><span>🪙 ${player.coins} monedas</span>`;
}
function hit(power,magic=false){
 let target=mobs.filter(m=>m.alive&&Math.hypot(m.x-player.x,m.y-player.y)<62).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
 if(!target){log('No hay monstruos cerca. Acércate a un limo sombrío.');return}
 target.hp-=power;target.hit=8;player.attack=8;if(magic)player.skill=12;log(`${magic?'Golpe arcano':'Ataque'}: ${power} de daño.`);
 if(target.hp<=0){target.alive=false;target.respawn=500;player.xp+=12;player.coins+=3;questKills++;log('¡Limo derrotado! +12 EXP y +3 monedas.');if(player.xp>=player.level*30){player.xp-=player.level*30;player.level++;player.maxHp+=12;player.hp=player.maxHp;player.maxMp+=5;player.mp=player.maxMp;toast(`¡Nivel ${player.level}!`);log(`¡Subiste al nivel ${player.level}!`)}}
 updateUI();
}
function move(){
 let dx=0,dy=0;if(keys.ArrowLeft||keys.a)dx--;if(keys.ArrowRight||keys.d)dx++;if(keys.ArrowUp||keys.w)dy--;if(keys.ArrowDown||keys.s)dy++;
 if(dx||dy){let l=Math.hypot(dx,dy);dx/=l;dy/=l;player.x=clamp(player.x+dx*2.7,18,W-18);player.y=clamp(player.y+dy*2.7,35,H-18);if(dx)player.dir=Math.sign(dx)}
 mobs.forEach(m=>{if(!m.alive){if(--m.respawn<=0){m.alive=true;m.hp=m.max;m.x=80+Math.random()*800;m.y=80+Math.random()*430}return}let d=Math.hypot(player.x-m.x,player.y-m.y);if(d<180&&d>28){m.x+=(player.x-m.x)/d*.65;m.y+=(player.y-m.y)/d*.65}if(d<28&&tick%70===0){player.hp=Math.max(0,player.hp-5);log('Un limo sombrío te golpeó.');if(player.hp===0){player.hp=player.maxHp;player.x=480;player.y=330;toast('Has regresado al punto de inicio.')}updateUI()}});
}
function loop(){tick++;move();sendPosition();draw();if(toastTimer>0&&--toastTimer===0)document.getElementById('toast').style.opacity=0;requestAnimationFrame(loop)}
function talk(){if(Math.hypot(player.x-npc.x,player.y-npc.y)<65){if(questKills>=3){toast('¡Misión completada! +50 monedas');player.coins+=50;questKills=0;log('El Guardián te recompensa por proteger el bosque.');updateUI()}else{toast('Guardián: El bosque está infestado. Derrota 3 limos.');log('Guardián: Derrota 3 limos sombríos y vuelve conmigo.')}}else toast('Acércate al Guardián para hablar.')}
window.addEventListener('keydown',e=>{keys[e.key]=true;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();if(e.repeat)return;if(e.key===' ' )hit(14);if(e.key.toLowerCase()==='e')talk();if(e.key.toLowerCase()==='i')toast(`Mochila: ${player.potions} pociones · ${player.coins} monedas`)});
window.addEventListener('keyup',e=>keys[e.key]=false);
document.getElementById('attack').onclick=()=>hit(14);
document.getElementById('skill').onclick=()=>{if(player.mp<10){toast('No tienes suficiente maná.');return}player.mp-=10;hit(28,true);updateUI()};
document.getElementById('potion').onclick=()=>{if(!player.potions){toast('No tienes pociones.');return}player.potions--;player.hp=Math.min(player.maxHp,player.hp+40);toast('Has recuperado vida.');updateUI()};
document.querySelectorAll('#mobile-controls button').forEach(b=>{let k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false))});
canvas.addEventListener('pointerdown',e=>{let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;let dx=x-player.x,dy=y-player.y;if(Math.hypot(dx,dy)<90)hit(14);else{player.x=clamp(x,20,W-20);player.y=clamp(y,35,H-20);player.dir=dx>=0?1:-1}});
document.getElementById('chat-send').onclick=sendChat;
document.getElementById('chat-input').addEventListener('keydown',e=>{if(e.key==='Enter')sendChat()});
connectMultiplayer();
updateUI();loop();
})();