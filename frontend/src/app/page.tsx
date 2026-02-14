'use client';

import { useState, useRef, FormEvent, ChangeEvent, useEffect } from 'react';
import SockJS from 'sockjs-client';
import { Stomp, CompatClient } from '@stomp/stompjs';
import styles from './page.module.css';

interface ChatMessage {
    sender: string;
    recipient?: string;
    content?: string;
    type: 'CHAT' | 'JOIN' | 'LEAVE';
}

export default function Home() {
    const [username, setUsername] = useState<string>('');
    const [isJoined, setIsJoined] = useState<boolean>(false);
    const [message, setMessage] = useState<string>('');

    // selectedChat: 'public' or the username of the private chat
    const [selectedChat, setSelectedChat] = useState<string>('public');

    // Public messages
    const [publicMessages, setPublicMessages] = useState<ChatMessage[]>([]);
    // Private messages map: User -> Messages
    const [privateMessages, setPrivateMessages] = useState<Map<string, ChatMessage[]>>(new Map());

    // List of users we have active chats with/known users
    const [knownUsers, setKnownUsers] = useState<Set<string>>(new Set());

    const stompClientRef = useRef<CompatClient | null>(null);

    const connect = (event: FormEvent) => {
        event.preventDefault();
        if (username.trim()) {
            const socket = new SockJS('http://localhost:8080/ws');
            stompClientRef.current = Stomp.over(socket);

            // disable debug logging to console
            stompClientRef.current.debug = () => { };

            stompClientRef.current.connect({ 'user': username.trim().toLowerCase() }, onConnected, onError);
        }
    };

    const onConnected = () => {
        setIsJoined(true);
        if (stompClientRef.current) {
            // Subscribe to Public Topic
            stompClientRef.current.subscribe('/topic/public', onPublicMessageReceived);

            // Subscribe to Private User Queue
            stompClientRef.current.subscribe('/user/queue/messages', onPrivateMessageReceived);

            // Tell the server that a new user has joined
            stompClientRef.current.send("/app/chat.addUser",
                {},
                JSON.stringify({ sender: username, type: 'JOIN' })
            );
        }
    };

    const onError = (error: any) => {
        console.error('Connection error', error);
        alert('Could not connect to WebSocket server. Please check if backend is running.');
        setIsJoined(false);
    };

    const onPublicMessageReceived = (payload: any) => {
        const message: ChatMessage = JSON.parse(payload.body);
        setPublicMessages(prev => [...prev, message]);

        if (message.type === 'JOIN' && message.sender && message.sender.toLowerCase() !== username.toLowerCase()) {
            setKnownUsers(prev => new Set(prev).add(message.sender.toLowerCase()));
        }
    };

    const onPrivateMessageReceived = (payload: any) => {
        const message: ChatMessage = JSON.parse(payload.body);

        // Determine the peer (the other person in the chat)
        const peer = message.sender === username ? message.recipient : message.sender;

        if (peer) {
            const normalizedPeer = peer.toLowerCase();
            setPrivateMessages(prev => {
                const newMap = new Map(prev);
                const list = newMap.get(normalizedPeer) || [];
                newMap.set(normalizedPeer, [...list, message]);
                return newMap;
            });
            // Ensure peer is in known users (so it shows in sidebar)
            setKnownUsers(prev => new Set(prev).add(normalizedPeer));
        }
    };

    const sendMessage = () => {
        if (stompClientRef.current && message.trim()) {
            if (selectedChat === 'public') {
                const chatMessage: ChatMessage = {
                    sender: username,
                    content: message,
                    type: 'CHAT'
                };
                stompClientRef.current.send("/app/chat.sendMessage", {}, JSON.stringify(chatMessage));
            } else {
                // Private Message
                const chatMessage: ChatMessage = {
                    sender: username,
                    recipient: selectedChat,
                    content: message,
                    type: 'CHAT'
                };
                stompClientRef.current.send("/app/chat.sendPrivateMessage", {}, JSON.stringify(chatMessage));

                // Add to our own view of private messages
                setPrivateMessages(prev => {
                    const newMap = new Map(prev);
                    const list = newMap.get(selectedChat) || [];
                    newMap.set(selectedChat, [...list, chatMessage]);
                    return newMap;
                });
            }
            setMessage('');
        }
    };

    const startNewChat = () => {
        const peer = prompt("Enter username to chat with:");
        if (peer && peer.trim().toLowerCase() !== username.toLowerCase()) {
            const normalizedPeer = peer.trim().toLowerCase();
            setKnownUsers(prev => new Set(prev).add(normalizedPeer));
            setSelectedChat(normalizedPeer);
        }
    };

    return (
        <main className={styles.main}>
            {!isJoined ? (
                <div className={styles.container} style={{ height: 'auto', display: 'block' }}>
                    <h2 style={{ textAlign: 'center', marginBottom: '20px', color: '#333' }}>Join Chat</h2>
                    <form onSubmit={connect} className={styles.joinForm} style={{ margin: '0 auto' }}>
                        <input
                            type="text"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className={styles.input}
                        />
                        <button type="submit" className={styles.button}>
                            Join
                        </button>
                    </form>
                </div>
            ) : (
                <div className={styles.container}>
                    {/* Sidebar */}
                    <div className={styles.sidebar}>
                        <div className={styles.sidebarHeader}>
                            <span>Chats</span>
                            <button onClick={startNewChat} style={{ background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', fontSize: '1.5rem', lineHeight: '1' }}>+</button>
                        </div>
                        <ul className={styles.userList}>
                            <li
                                className={`${styles.userItem} ${selectedChat === 'public' ? styles.active : ''}`}
                                onClick={() => setSelectedChat('public')}
                            >
                                <div className={styles.userAvatar} style={{ backgroundColor: '#28a745', color: '#fff' }}>P</div>
                                Public Chat
                            </li>
                            {Array.from(knownUsers).map(user => (
                                <li
                                    key={user}
                                    className={`${styles.userItem} ${selectedChat === user ? styles.active : ''}`}
                                    onClick={() => setSelectedChat(user)}
                                >
                                    <div className={styles.userAvatar}>{user.charAt(0).toUpperCase()}</div>
                                    {user}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Chat Area */}
                    <div className={styles.chatArea}>
                        <div className={styles.chatHeader}>
                            {selectedChat === 'public' ? 'Public Chat' : `Chat with ${selectedChat}`}
                            {selectedChat !== 'public' && (
                                <span style={{ fontSize: '0.8rem', color: '#666', marginLeft: '10px' }}>Private</span>
                            )}
                        </div>
                        <div className={styles.chatBox}>
                            {selectedChat === 'public' ? (
                                publicMessages.map((msg, index) => (
                                    <div key={index} style={{
                                        padding: '8px 12px',
                                        margin: '5px 0',
                                        borderRadius: '8px',
                                        alignSelf: msg.sender === username ? 'flex-end' : 'flex-start',
                                        backgroundColor: msg.sender === username ? '#007bff' : '#e9ecef',
                                        color: msg.sender === username ? 'white' : 'black',
                                        maxWidth: '70%',
                                        width: 'fit-content',
                                        marginLeft: msg.sender === username ? 'auto' : '0',
                                        marginRight: msg.sender === username ? '0' : 'auto'
                                    }}>
                                        {msg.type === 'JOIN' || msg.type === 'LEAVE' ? (
                                            <div style={{ textAlign: 'center', color: '#555', fontStyle: 'italic', fontSize: '0.8rem', width: '100%' }}>
                                                {msg.sender} {msg.type === 'JOIN' ? 'joined' : 'left'}
                                            </div>
                                        ) : (
                                            <>
                                                <div style={{ fontSize: '0.75rem', fontWeight: 'bold', marginBottom: '2px', color: msg.sender === username ? '#e3f2fd' : '#555' }}>
                                                    {msg.sender}
                                                </div>
                                                <div>{msg.content}</div>
                                            </>
                                        )}
                                    </div>
                                ))
                            ) : (
                                (privateMessages.get(selectedChat) || []).map((msg, index) => (
                                    <div key={index} style={{
                                        padding: '8px 12px',
                                        margin: '5px 0',
                                        borderRadius: '8px',
                                        alignSelf: msg.sender === username ? 'flex-end' : 'flex-start',
                                        backgroundColor: msg.sender === username ? '#007bff' : '#e9ecef',
                                        color: msg.sender === username ? 'white' : 'black',
                                        maxWidth: '70%',
                                        width: 'fit-content',
                                        marginLeft: msg.sender === username ? 'auto' : '0',
                                        marginRight: msg.sender === username ? '0' : 'auto'
                                    }}>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 'bold', marginBottom: '2px', color: msg.sender === username ? '#e3f2fd' : '#555' }}>
                                            {msg.sender}
                                        </div>
                                        <div>{msg.content}</div>
                                    </div>
                                ))
                            )}
                        </div>
                        <div className={styles.inputArea}>
                            <input
                                type="text"
                                placeholder="Type a message..."
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                                className={styles.input}
                            />
                            <button onClick={sendMessage} className={styles.button}>
                                Send
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
