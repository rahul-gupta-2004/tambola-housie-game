import express from 'express';
import cors from 'cors';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { registerHandlers } from './socket/handlers.js';
import { rooms } from './store/rooms.js';

const app = express();
app.use(cors());
app.use(express.json());
app.get('/health', (_req, res) => res.json({ ok: true, rooms: rooms.size }));

// serve the built client when present (single deploy)
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
app.use(express.static(dist));
app.get('*', (_req, res, next) => {
  res.sendFile(path.join(dist, 'index.html'), (err) => err && next());
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
registerHandlers(io);

const port = process.env.PORT || 4000;
server.listen(port, () => console.log(`tambola server on http://localhost:${port}`));
