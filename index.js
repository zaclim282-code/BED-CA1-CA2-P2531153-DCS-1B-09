// ✏️ EDIT THIS FILE — register your new routes here.
// Look for the comment "Add your routes here" below.

import express from 'express';
import userRoutes from './src/routes/userRoutes.js';
import farmRoutes from './src/routes/farmRoutes.js';
import inventoryRoutes from './src/routes/inventoryRoutes.js';
import marketRoutes from './src/routes/marketRoutes.js'
import leaderboardRoutes from './src/routes/leaderboardRoutes.js'
import { errorHandler } from './src/middlewares/errorHandler.js';


const app = express();

// Middleware
app.use(express.json());

// Routes
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/',userRoutes);
app.use('/users/:userId/farm', farmRoutes);
app.use('/users/:userId/inventory', inventoryRoutes);
app.use('/shop', marketRoutes)
app.use('/leaderboard',leaderboardRoutes)

// After app.use('/leaderboard', leaderboardRoutes)
app.use(errorHandler);

// Add your routes here, like this:
// app.use('/api/your-resource', yourRoutes);

// Only listen when run directly (not imported for testing)
const PORT = Number(process.env.PORT ?? 3000);
const server = app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the other process or set PORT to a free port.`);
    process.exit(1);
  }
  throw err;
});

export default app;
