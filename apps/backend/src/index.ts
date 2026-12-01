import './config/env.js';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import apiRoutes from './routes/apiRoutes.js';
import { connectDb } from './db.js';
import { ENV } from './config/env.js';

const app = express();
const PORT = ENV.PORT;

// Middleware
app.use(cors({ origin: '*' }));
app.use(express.json());

const uploadDir = path.resolve(__dirname, '../uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

app.use('/uploads', express.static(uploadDir));

// Routes
app.use('/api', apiRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    message: '🚀 Standee Digital Signage API Server',
    health: '/health',
    endpoints: '/api',
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString(), service: 'Standee Digital Signage Backend' });
});

// Start Server
async function startServer() {
  await connectDb();
  const server = app.listen(PORT, () => {
    console.log(`🚀 Standee Digital Signage API running on http://localhost:${PORT}`);
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n⚠️ Port ${PORT} is already in use by a background process.`);
      console.log(`💡 Solution: Run the command below to free port ${PORT}:\n   npx kill-port 5000\n`);
      process.exit(1);
    } else {
      console.error('Server startup error:', err);
      process.exit(1);
    }
  });
}

startServer();
