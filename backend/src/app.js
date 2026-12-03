import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import { errorHandler } from './middleware/error.js';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/users', usersRoutes);
// Ellyn ajoute : app.use('/songs', songsRoutes);
// Favoris, playlists, profils : à ajouter ici

app.use(errorHandler);
export default app;