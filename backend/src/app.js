import express from 'express';
import cors from 'cors';
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import { errorHandler } from './middleware/error.js';
import playlistsRoutes from './modules/playlists/playlists.routes.js';
import syncRoutes from './modules/sync/sync.routes.js';
import songsRoutes from './modules/songs/songs.routes.js';
import profilesRoutes from './modules/profiles/profiles.routes.js';
import favoritesRoutes from './modules/favorites/favorites.routes.js';
import artistsRoutes from './modules/artists/artists.routes.js';

//const app = express();
//app.use(cors());
//app.use(express.json());

const app = express();

// Diagnostic temporaire des connexions
app.use((req, res, next) => {
  console.log(`[HTTP] ${req.method} ${req.path} - IP: ${req.ip}`);
  next();
});

app.use(cors());
app.use(express.json());

// Diagnostic temporaire du serveur
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'MV Beats API fonctionne',
    timestamp: new Date().toISOString(),
  });
});

app.use('/auth', authRoutes);
app.use('/users', usersRoutes);

app.use('/profiles', profilesRoutes);
app.use('/favorites', favoritesRoutes);
app.use('/playlists', playlistsRoutes);
app.use('/sync', syncRoutes);
app.use('/songs', songsRoutes);
app.use('/artists', artistsRoutes)

app.use(errorHandler);
export default app;