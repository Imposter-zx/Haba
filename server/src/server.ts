import http from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import dotenv from 'dotenv';
import { ClientMessage, ClientOpCode, ServerOpCode } from '@haba/shared';
import { RoomManager } from './rooms/RoomManager';

dotenv.config();

const PORT = parseInt(process.env.PORT || '3001', 10);
const app = express();

app.use(cors());
app.use(express.json());

const roomManager = new RoomManager();

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    game: 'HaBa',
    uptime: process.uptime(),
    timestamp: Date.now()
  });
});

// Discord Activity OAuth Token Exchange Endpoint (Optional production discord activity flow)
app.post('/api/token', async (req, res) => {
  const { code } = req.body;
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;

  if (!code || !clientId || !clientSecret) {
    return res.status(400).json({ error: 'Missing Discord credentials or auth code' });
  }

  try {
    const params = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'authorization_code',
      code
    });

    const response = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      body: params,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error('[Discord Auth Error]', err);
    res.status(500).json({ error: 'Failed to exchange Discord auth token' });
  }
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

interface ClientSession {
  ws: WebSocket;
  playerId: string;
  roomId: string | null;
  lastPing: number;
}

const sessions = new Map<WebSocket, ClientSession>();

wss.on('connection', (ws: WebSocket) => {
  const session: ClientSession = {
    ws,
    playerId: `p_${Math.random().toString(36).substring(2, 9)}`,
    roomId: null,
    lastPing: Date.now()
  };

  sessions.set(ws, session);
  console.log(`[WS] Client connected: ${session.playerId}`);

  ws.on('message', (raw: string) => {
    try {
      const msg: ClientMessage = JSON.parse(raw.toString());

      if (msg.op === ClientOpCode.CREATE_ROOM) {
        const { playerName, avatarUrl, mode, maxPlayers } = msg.data || {};
        const room = roomManager.createRoom({
          mode: mode || 'CLASSIC',
          maxPlayers: maxPlayers || 12
        });

        session.roomId = room.id;
        room.addClient(ws, session.playerId, playerName || 'Player', avatarUrl);
        return;
      }

      if (msg.op === ClientOpCode.JOIN_ROOM) {
        const { roomId, playerName, avatarUrl } = msg.data || {};
        const targetRoomId = (roomId || '').trim().toUpperCase();

        if (!targetRoomId) {
          ws.send(
            JSON.stringify({
              op: ServerOpCode.ERROR,
              data: { message: 'Invalid room code' }
            })
          );
          return;
        }

        const room = roomManager.getOrCreateRoom(targetRoomId);
        session.roomId = room.id;
        room.addClient(ws, session.playerId, playerName || 'Player', avatarUrl);
        return;
      }

      // Route all other messages to the room the player joined
      if (session.roomId) {
        const room = roomManager.getRoom(session.roomId);
        if (room) {
          room.handleMessage(session.playerId, msg);
        }
      }
    } catch (err) {
      console.error('[WS Message Error]', err);
    }
  });

  ws.on('close', () => {
    console.log(`[WS] Client disconnected: ${session.playerId}`);
    if (session.roomId) {
      const room = roomManager.getRoom(session.roomId);
      if (room) {
        room.removeClient(session.playerId);
      }
    }
    sessions.delete(ws);
  });

  ws.on('error', err => {
    console.error(`[WS Error] ${session.playerId}:`, err);
  });
});

// Periodic cleanup of empty rooms
setInterval(() => {
  roomManager.cleanupEmptyRooms();
}, 30000);

server.listen(PORT, () => {
  console.log(`========================================`);
  console.log(` 🇲🇦 HaBa Server running on port ${PORT}`);
  console.log(` WebSocket: ws://localhost:${PORT}/ws`);
  console.log(`========================================`);
});
