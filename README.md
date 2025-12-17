# Real-time Chat App

A scalable, real-time chat application featuring distributed messaging and one-to-one video calls.

## features
-   **Real-time Messaging**: Socket.IO + Redis Adapter for multi-node scalability.
-   **Voice & Video Calls**: WebRTC with STUN/TURN fallback.
-   **Presence**: Real-time online/offline status.
-   **Reliability**: Automatic reconnection and offline message queuing.
-   **Modern UI**: Tailwind CSS, Dark Mode, and Responsive Layout.

## 🚀 Production Setup

### Prerequisites
-   Node.js v18+
-   MongoDB
-   Redis (Required for multi-node scaling)

### Environment Variables (.env)
```env
PORT=4000
MONGO_URI=mongodb://localhost:27017/chat-app
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
REDIS_URL=redis://localhost:6379 (Optional, enables distributed mode)
```

### Running in Production
1.  **Install Dependencies**:
    ```bash
    cd server && npm install
    cd client && npm install
    ```
2.  **Build Client**:
    ```bash
    cd client && npm run build
    ```
3.  **Start Server**:
    ```bash
    cd server && npm start
    ```

### Scaling
-   **Sticky Sessions**: Ensure your Load Balancer (Nginx/AWS ALB) is configured for sticky sessions (session affinity) based on the `io` cookie.
-   **TURN Server**: The default config uses a free tier TURN server. For production, update `client/src/hooks/useWebRTC.js` with your own Coturn or Twilio TURN credentials.

## 🛠 Troubleshooting Connectivity
-   **Calls fail to connect**: Often due to symmetric NATs or firewalls blocking UDP.
    -   Check browser console for `[WebRTC] Using TURN Relay!`.
    -   If logs show `ICE Connection State: failed`, verify your TURN server credentials or network firewall rules.
-   **Messages delay**: Check Redis connection status logs on the server.

## License
MIT
