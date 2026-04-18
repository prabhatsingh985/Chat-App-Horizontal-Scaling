# Horizontally Scalable Real-Time Chat (HLD Focus)

![Architecture Overview](https://img.shields.io/badge/Architecture-Distributed-blue) ![Sockets](https://img.shields.io/badge/RealTime-Socket.IO-yellow) ![Cache](https://img.shields.io/badge/LoadBalancer-NGINX-green)

A production-ready, distributed real-time chat application designed from the ground up prioritizing High-Level Design (HLD) concepts. Built to demonstrate high availability, stateless backend processing, and robust real-time synchronization.

## 🚀 True System Design Features

Unlike standard MERN chat applications, this project handles aggressive scaling scenarios using industry-standard engineering:

- **Stateless Node.js Instances:** The backend is completely stateless, relying on JWTs for authorization, allowing infinite horizontal scaling.
- **NGINX Load Balancing:** A reverse proxy distributes incoming traffic evenly across multiple backend node instances using Round-Robin (or IP Hashing).
- **Redis Pub/Sub Message Broker:** Solves the Multi-Server WebSocket problem. If User A (Server 1) sends a message to User B (Server 2), the Redis Adapter intercepts and routes the payload across network boundaries instantly.
- **In-Memory Caching (Presence Service):** Traditional DB writes for "Online/Offline" tracking choke under heavy loads. This architecture utilizes **Redis RAM Sets (`sadd`/`srem`)** to track presence, avoiding slow disk I/O.
- **MongoDB Compound Indexing:** Chat histories are indexed on `{room, createdAt}` forcing B-Tree lookups replacing massive O(N) collection scans.

## 🛠️ Technology Stack

* **Frontend:** React (Vite), Zustand/Context API, Tailwind CSS, Socket.IO-Client
* **Backend:** Node.js, Express, Socket.IO, JSONWebToken.
* **Database:** MongoDB (Mongoose).
* **Caching & Broker:** Redis (ioredis).
* **Load Balancer:** Nginx.
* **DevOps:** Docker, Docker Compose (Multi-stage builds).

## ⚡ How to Run Locally (Containerized)

You don't need Node.js or MongoDB installed directly on your machine. Everything is orchestrated via Docker.

1. Clone the repository: `git clone <repo-url>`
2. Start the distributed cluster:
   ```bash
   docker-compose up --build -d
   ```
3. Open the Client UI in your browser: `http://localhost:3000`

### Distributed Traffic Flow Explained:
Once you load `localhost:3000`, the React App talks to `http://localhost:8080` (The NGINX Load Balancer). NGINX splits the traffic and WebSocket negotiation between the `server1` and `server2` Docker containers. Inter-container messages are synced instantly through the `chatapp-redis` container!
