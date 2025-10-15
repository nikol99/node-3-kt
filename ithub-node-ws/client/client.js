class WebSocketClient {
    constructor() {
        this.ws = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectInterval = 3000;
        
        this.initializeElements();
        this.bindEvents();
        this.connect();
    }
    
    initializeElements() {
        this.messagesDiv = document.getElementById('messages');
        this.messageInput = document.getElementById('messageInput');
        this.sendButton = document.getElementById('sendButton');
        this.statusSpan = document.getElementById('status');
        this.userCountSpan = document.getElementById('userCount');
    }
    
    bindEvents() {
        this.sendButton.addEventListener('click', () => this.sendMessage());
        this.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });
    }
    
    connect() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}`;
        
        try {
            this.ws = new WebSocket(wsUrl);
            this.setupWebSocketHandlers();
        } catch (error) {
            console.error('Ошибка подключения:', error);
            this.handleDisconnect();
        }
    }
    
    setupWebSocketHandlers() {
        this.ws.onopen = () => {
            console.log(' Подключение установлено');
            this.updateStatus('connected', 'Подключено');
            this.reconnectAttempts = 0;
        };
        
        this.ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handleMessage(data);
            } catch (error) {
                console.error('Ошибка обработки сообщения:', error);
            }
        };
        
        this.ws.onclose = () => {
            console.log(' Соединение закрыто');
            this.handleDisconnect();
        };
        
        this.ws.onerror = (error) => {
            console.error(' WebSocket ошибка:', error);
            this.handleDisconnect();
        };
    }
    
    handleMessage(data) {
        const messageElement = document.createElement('div');
        messageElement.className = `message ${data.type === 'system' ? 'system' : 'user'}`;
        
        const timestamp = new Date(data.timestamp).toLocaleTimeString();
        
        if (data.type === 'system') {
            messageElement.innerHTML = `
                <div class="message-content">${data.data}</div>
            `;
        } else {
            messageElement.innerHTML = `
                <div class="message-info">
                    <strong>${data.sender}</strong> • ${timestamp}
                </div>
                <div class="message-content">${data.data}</div>
            `;
        }
        
        this.messagesDiv.appendChild(messageElement);
        this.messagesDiv.scrollTop = this.messagesDiv.scrollHeight;

        this.updateUserCount();
    }
    
    sendMessage() {
        const message = this.messageInput.value.trim();
        
        if (!message || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
            return;
        }
        
        this.ws.send(message);
        this.messageInput.value = '';
        this.messageInput.focus();
    }
    
    handleDisconnect() {
        this.updateStatus('disconnected', 'Отключено');
        
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const delay = this.reconnectInterval * this.reconnectAttempts;
            
            console.log(`Попытка переподключения ${this.reconnectAttempts}/${this.maxReconnectAttempts} через ${delay}ms`);
            
            setTimeout(() => {
                this.connect();
            }, delay);
        } else {
            this.updateStatus('disconnected', 'Не удалось подключиться');
        }
    }
    
    updateStatus(status, message) {
        this.statusSpan.textContent = message;
        this.statusSpan.className = status === 'connected' ? 'connected' : 'disconnected';
        this.sendButton.disabled = status !== 'connected';
    }
    
    updateUserCount() {
        const userMessages = this.messagesDiv.querySelectorAll('.message.user');
        const uniqueUsers = new Set();
        
        userMessages.forEach(msg => {
            const userElement = msg.querySelector('strong');
            if (userElement) {
                uniqueUsers.add(userElement.textContent);
            }
        });
        
        const count = uniqueUsers.size || 1;
        this.userCountSpan.textContent = `${count} пользователей`;
    }
}
document.addEventListener('DOMContentLoaded', () => {
    new WebSocketClient();
});