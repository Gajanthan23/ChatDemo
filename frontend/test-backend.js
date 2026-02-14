const WebSocket = require('ws');
Object.assign(global, { WebSocket });
const { Client } = require('@stomp/stompjs');

// Configuration
const url = 'ws://localhost:8080/ws/websocket';
const username = 'testuser';

// Create Client
const client = new Client({
    brokerURL: url,
    connectHeaders: {
        login: username,
        passcode: 'password',
    },
    debug: function (str) {
        console.log('DEBUG: ' + str);
    },
    reconnectDelay: 5000,
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,
});

client.onConnect = function (frame) {
    console.log('Connected: ' + frame);

    // Subscribe to Public Messages
    const subscription = client.subscribe('/topic/public', function (message) {
        console.log('Received Message: ' + message.body);

        const payload = JSON.parse(message.body);
        if (payload.type === 'CHAT' && payload.content === 'Hello World') {
            console.log('SUCCESS: Verified Chat Message Flow!');
            client.deactivate(); // Test successful, exit
            process.exit(0);
        }
    });

    // Send Join Message
    client.publish({
        destination: '/app/chat.addUser',
        body: JSON.stringify({ sender: username, type: 'JOIN' }),
    });

    // Send Chat Message after a short delay
    setTimeout(() => {
        console.log('Sending Test Message...');
        client.publish({
            destination: '/app/chat.sendMessage',
            body: JSON.stringify({ sender: username, content: 'Hello World', type: 'CHAT' }),
        });
    }, 1000);
};

client.onStompError = function (frame) {
    console.log('Broker reported error: ' + frame.headers['message']);
    console.log('Additional details: ' + frame.body);
    process.exit(1);
};

console.log('Connecting to ' + url + ' as ' + username + '...');
client.activate();
