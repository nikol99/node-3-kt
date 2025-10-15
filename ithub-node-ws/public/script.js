const WebSocket = require('ws');
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'client')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'client', 'index.html'));
});

const server = app.listen(PORT, () => {
    console.log(` HTTP Server running on http://localhost:${3000}`);
});
const wss = new WebSocket.Server({ server });
const clients = new Set();
function broadcast(message, sender = null) {
    const messageData = {
        type: 'message',
        data: message,
        timestamp: new Date().toISOString(),
        sender: sender ? sender.id : 'system'
    };

    clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(messageData));
        }
    });
}

function sendSystemMessage(client, message) {
    const systemMessage = {
        type: 'system',
        data: message,
        timestamp: new Date().toISOString()
    };
    client.send(JSON.stringify(systemMessage));
}

wss.on('connection', (ws) => {
    const clientId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    ws.id = clientId;
    clients.add(ws);
    
    console.log(` Новое подключение: ${clientId}`);
    console.log(` Активных клиентов: ${clients.size}`);

    sendSystemMessage(ws, `Добро пожаловать! Ваш ID: ${clientId}`);
    broadcast(`Пользователь ${clientId} присоединился к чату`);

    ws.on('message', (data) => {
        try {
            const message = data.toString();
            console.log(` Сообщение от ${clientId}: ${message}`);м
            broadcast(message, ws);
            
        } catch (error) {
            console.error(' Ошибка обработки сообщения:', error);
            sendSystemMessage(ws, 'Ошибка обработки сообщения');
        }
    });

    ws.on('close', () => {
        clients.delete(ws);
        console.log(` Отключился: ${clientId}`);
        console.log(` Осталось клиентов: ${clients.size}`);

        broadcast(`Пользователь ${clientId} покинул чат`);
    });

    ws.on('error', (error) => {
        console.error(` Ошибка  клиента ${clientId}:`, error);
        clients.delete(ws);
    });
});

console.log(` WebSocket Server started on ws://localhost:${3000}`);