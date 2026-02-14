# Chat Application - Next.js + Spring Boot

This project is a real-time chat application using Spring Boot (Backend) and Next.js (Frontend) with WebSockets (STOMP + SockJS).

## Prerequisites
- Java 17+
- Node.js 18+

## Getting Started

### 1. Start the Backend
Navigate to the `backend` directory and run:
```bash
cd backend
./mvnw spring-boot:run
```
The backend will start on port `8080`.

### 2. Start the Frontend
Navigate to the `frontend` directory and run:
```bash
cd frontend
npm run dev
```
The frontend will start on `http://localhost:3000`.

## Features
- Real-time messaging using WebSockets.
- multiple users can join with a username.
- **Group Chat**: Chat with everyone.
- **Personal Chat**: Send private messages to specific users.
- "Join" and "Leave" notifications.
- Clean UI with detailed comments in code for learning.

## Project Structure
- `backend/`: Spring Boot application.
  - `config/WebSocketConfig.java`: WebSocket configuration.
  - `controller/ChatController.java`: Handles message sending and user joining.
  - `listener/WebSocketEventListener.java`: Handles user disconnection.
  - `model/ChatMessage.java`: Message data structure.
- `frontend/`: Next.js application.
  - `src/app/page.tsx`: Main chat component with WebSocket logic (TypeScript).
  - `src/app/page.module.css`: Styles for the chat.

## Learning Resources
- The code is heavily commented to explain WebSocket concepts.
- Check `WebSocketConfig.java` to understand how STOMP endpoints are registered.
- Check `page.tsx` to see how `sockjs-client` and `@stomp/stompjs` are used to connect and subscribe.
