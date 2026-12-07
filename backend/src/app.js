import express from 'express';
import cors from 'cors';
import authRoutes from './auth/auth.routes.js';
import usersRoutes from './users/users.routes.js';
import { errorHandler } from './middleware/error.js';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/users', usersRoutes);
app.use('/songs', songsRoutes);
// Favoris, playlists, profils : à ajouter ici

app.use(errorHandler);
export default app;