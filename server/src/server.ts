import express from 'express';
import http from 'http';
import path from 'path';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { config } from './config';
import { connectDB } from './config/db';
import { createApp } from './app';
import { setupChatSocket } from './sockets/chatSocket';

export async function startServer() {
  console.log('Google OAuth:', !!process.env.GOOGLE_CLIENT_ID);
  console.log('Gemini API:', !!process.env.GEMINI_API_KEY);
  console.log('Cloudinary:', !!process.env.CLOUDINARY_CLOUD_NAME);
  console.log('Razorpay:', !!process.env.RAZORPAY_KEY_ID);
  console.log('MongoDB:', !!process.env.MONGODB_URI);

  try {
    await connectDB();
  } catch (err: any) {
    console.error('Server startup aborted: unable to establish MongoDB connection.', err?.message || err);
    process.exit(1);
  }

  const app = createApp();
  const PORT = config.port;

  // HTTP & Socket.IO server initialization
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  // Attach real-time sockets
  setupChatSocket(io);

  // Vite development middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`SkillSphere Server running on http://0.0.0.0:${PORT}`);
  });

  return server;
}

if (process.argv[1] && (process.argv[1].replace(/\\/g, '/').endsWith('server/src/server.ts') || process.argv[1].replace(/\\/g, '/').endsWith('server.ts'))) {
  startServer();
}
