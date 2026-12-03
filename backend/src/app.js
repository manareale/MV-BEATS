import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import { errorHandler } from './middleware/error.js';
import playlistsRoutes from './routes/playlists.routes.js';
import syncRoutes from './routes/sync.routes.js';
import songsRoutes from './routes/songs.routes.js';


const app = express();
app.use(cors());
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/users', usersRoutes);
import profilesRoutes from './routes/profiles.routes.js';
import favoritesRoutes from './routes/favorites.routes.js';

app.use('/profiles', profilesRoutes);
app.use('/favorites', favoritesRoutes);
app.use('/playlists', playlistsRoutes);
app.use('/sync', syncRoutes);
app.use('/songs', songsRoutes);
// Favoris, playlists, profils : à ajouter ici

app.use(errorHandler);
export default app;