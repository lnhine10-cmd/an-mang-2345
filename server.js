const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const app=express(); const server=http.createServer(app); const io=new Server(server);
app.use(express.static('public'));
const rooms={};
function code(){return Math.random().toString(36).slice(2,6).toUpperCase()}
io.on('connection',s=>{
 s.on('create',name=>{let c=code(); while(rooms[c]) c=code(); rooms[c]={players:[],started:false,votes:{}}; join(c,name); s.emit('created',c)});
 s.on('join',({room,name})=>join(String(room||'').toUpperCase(),name));
 function join(c,name){let r=rooms[c]; if(!r){s.emit('errorMsg','Không tìm thấy phòng.');return} if(r.players.length>=5){s.emit('errorMsg','Phòng đã đủ 5 người.');return} if(r.started){s.emit('errorMsg','Ván chơi đã bắt đầu.');return} if(r.players.some(p=>p.name===name)){s.emit('errorMsg','Tên này đã được dùng.');return} const p={id:s.id,name:String(name||'Người chơi').slice(0,20)};r.players.push(p);s.join(c);s.data.room=c; io.to(c).emit('lobby',{players:r.players.map(x=>x.name),room:c}); if(r.players.length===5&&!r.started){r.started=true;const culprit=r.players[Math.floor(Math.random()*5)];r.players.forEach(x=>io.to(x.id).emit('role',{name:x.name,culprit:x.id===culprit.id,story:'Một món đồ bí ẩn biến mất trong căn nhà. Cả nhóm cần tìm ra ai đang nói dối.'}));io.to(c).emit('started')}}
 s.on('vote',target=>{let c=s.data.room,r=rooms[c];if(!r||!r.started)return;r.votes[s.id]=target;if(Object.keys(r.votes).length===5){const counts={};Object.values(r.votes).forEach(v=>counts[v]=(counts[v]||0)+1);const winner=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0];const culprit=r.players.find(p=>p.id===winner);io.to(c).emit('result',{name:culprit?.name||'Không rõ',correct:culprit?.id===r.players.find(p=>p.id===winner)?.id});}});
 s.on('disconnect',()=>{const c=s.data.room,r=rooms[c];if(r){r.players=r.players.filter(p=>p.id!==s.id);io.to(c).emit('lobby',{players:r.players.map(x=>x.name),room:c})}})
});
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Game running'));
