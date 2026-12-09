import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/error.js';

const app = express();

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Kantin Kejujuran API is running!',
  });
});

// Semua rute modul berada di bawah /api
app.use('/api', routes);

// Harus paling akhir: 404 lalu penanganan error terpusat
app.use(notFound);
app.use(errorHandler);

export default app;
