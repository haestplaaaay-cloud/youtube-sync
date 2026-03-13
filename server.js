const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Раздаем статические файлы из папки public (на уровень выше)
app.use(express.static(path.join(__dirname, '..', 'public')));

// Главная страница
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Комнаты
const rooms = {};

io.on('connection', (socket) => {
    console.log('Кто-то подключился');
    
    socket.on('join', (roomId) => {
        socket.join(roomId);
        console.log(`Пользователь ${socket.id} в комнате ${roomId}`);
        
        // Если в комнате уже есть видео, отправляем новому
        if (rooms[roomId] && rooms[roomId].videoId) {
            socket.emit('init', rooms[roomId]);
        }
        
        // Уведомляем других о новом пользователе
        socket.to(roomId).emit('user-joined', { userName: 'Новый пользователь' });
    });
    
    socket.on('play', (data) => {
        const { roomId, videoId, time, state } = data;
        rooms[roomId] = { videoId, time, state };
        socket.to(roomId).emit('sync', { videoId, time, state });
    });
    
    socket.on('time', (data) => {
        const { roomId, time } = data;
        socket.to(roomId).emit('time', { time });
    });
    
    // Обработка сообщений чата
    socket.on('chat-message', (data) => {
        const { roomId, userName, text } = data;
        socket.to(roomId).emit('chat-message', { userName, text });
    });
    
    socket.on('user-joined', (data) => {
        const { roomId, userName } = data;
        socket.to(roomId).emit('user-joined', { userName });
    });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Сервер запущен:`);
    console.log(`- На этом компьютере: http://localhost:${PORT}`);
    
    // Получаем IP адрес
    const { networkInterfaces } = require('os');
    const nets = networkInterfaces();
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                console.log(`- Для iPhone: http://${net.address}:${PORT}`);
            }
        }
    }
});