const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const PORT = process.env.PORT || 10000;
const ROOT = path.join(__dirname, 'public');
const players = new Map();
const mime = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'};

const server = http.createServer((req,res)=>{
  let pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  if (pathname === '/') pathname = '/index.html';
  const file = path.normalize(path.join(ROOT, pathname));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404);return res.end('Not found');}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream','X-Content-Type-Options':'nosniff'});
    res.end(data);
  });
});
const wss = new WebSocket.Server({server});
function send(ws,obj){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj));}
function broadcast(obj,except=null){const data=JSON.stringify(obj);for(const client of wss.clients)if(client!==except&&client.readyState===WebSocket.OPEN)client.send(data);}
function snapshot(){return [...players.entries()].map(([id,p])=>({id,...p}));}
wss.on('connection',ws=>{
  const id=Math.random().toString(36).slice(2,11);
  ws.on('message',raw=>{
    if(raw.length>2048)return;
    let msg;try{msg=JSON.parse(raw.toString())}catch{return}
    if(!msg||typeof msg.type!=='string')return;
    if(msg.type==='join'){
      const name=String(msg.name||'Aventurero').replace(/[<>]/g,'').slice(0,16)||'Aventurero';
      players.set(id,{name,x:480,y:330,dir:1,level:1});
      ws.playerId=id;
      send(ws,{type:'welcome',id});
      broadcast({type:'notice',text:`${name} se ha unido al mundo.`},ws);
      broadcast({type:'state',players:snapshot()});
    } else if(msg.type==='move' && ws.playerId && players.has(ws.playerId)){
      const p=players.get(ws.playerId);
      p.x=Math.max(16,Math.min(944,Number(msg.x)||480));
      p.y=Math.max(32,Math.min(584,Number(msg.y)||330));
      p.dir=msg.dir===-1?-1:1;
      p.level=Math.max(1,Math.min(999,Number(msg.level)||1));
      if(Date.now()-(ws.lastState||0)>100){ws.lastState=Date.now();broadcast({type:'state',players:snapshot()});}
    } else if(msg.type==='chat' && ws.playerId && players.has(ws.playerId)){
      const text=String(msg.text||'').replace(/[<>]/g,'').trim().slice(0,120);
      if(text)broadcast({type:'chat',name:players.get(ws.playerId).name,text});
    }
  });
  ws.on('close',()=>{
    const p=players.get(ws.playerId);
    if(p){players.delete(ws.playerId);broadcast({type:'notice',text:`${p.name} ha salido del mundo.`});broadcast({type:'state',players:snapshot()});}
  });
});
server.listen(PORT,'0.0.0.0',()=>console.log(`Ethernia Online running on ${PORT}`));
