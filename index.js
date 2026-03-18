const WebSocket = require('ws');
const http = require('http');
const PORT = process.env.PORT || 3000;
const server = http.createServer((req,res)=>{res.writeHead(200);res.end('Remars Games Online: '+clients.size+' players');});
const wss = new WebSocket.Server({server});
const clients = new Map();
const rooms = new Map();
function broadcast(room,data,excl){const m=JSON.stringify(data);(rooms.get(room)||new Set()).forEach(id=>{const p=clients.get(id);if(p&&p.id!==excl&&p.ws.readyState===1)p.ws.send(m);});}
wss.on('connection',(ws,req)=>{
const u=new URL(req.url,'http://x');
const id=u.searchParams.get('id')||('g'+Date.now());
const room=u.searchParams.get('room')||'default';
const name=decodeURIComponent(u.searchParams.get('name')||'Oyuncu').slice(0,16);
const player={ws,id,name,room,x:0,z:0,yaw:0,hp:100,kills:0};
clients.set(id,player);
if(!rooms.has(room))rooms.set(room,new Set());
rooms.get(room).add(id);
const others=[...(rooms.get(room)||new Set())].filter(i=>i!==id).map(i=>clients.get(i)).filter(Boolean).map(p=>({id:p.id,name:p.name,x:p.x,z:p.z,yaw:p.yaw,hp:p.hp}));
ws.send(JSON.stringify({t:'room',room,myID:id}));
if(others.length)ws.send(JSON.stringify({t:'players',list:others}));
broadcast(room,{t:'join',id,name},id);
ws.on('message',raw=>{let m;try{m=JSON.parse(raw);}catch{return;}
if(m.t==='state'){Object.assign(player,{x:m.x,z:m.z,yaw:m.yaw,hp:m.hp,kills:m.kills});broadcast(room,{t:'state',id,name,x:m.x,z:m.z,yaw:m.yaw,hp:m.hp,kills:m.kills},id);}
else if(m.t==='shoot')broadcast(room,{t:'shoot',id,x:m.x,z:m.z},id);
else if(m.t==='hit'){const t=clients.get(m.target);if(t&&t.ws.readyState===1)t.ws.send(JSON.stringify({t:'hit',id,target:m.target,dmg:Math.min(m.dmg||20,200)}));}
else if(m.t==='chat')broadcast(room,{t:'chat',id,name,text:(m.text||'').slice(0,100)});});
ws.on('close',()=>{clients.delete(id);const r=rooms.get(room);if(r){r.delete(id);if(!r.size)rooms.delete(room);}broadcast(room,{t:'leave',id,name});});
});
server.listen(PORT,()=>console.log('Remars Games Server: PORT '+PORT));
