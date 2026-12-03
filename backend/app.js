import express from 'express';
import { usersRouter } from './src/modules/users/usersRouter';

const app = express();
const API_PREFIX = '/api'
app.use(express.json());
app.use(`${API_PREFIX}/users`, usersRouter);

app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} introuvable`});
});

app.use((err, req, res, next) => {
    const status = err.statusCode || 500;
    res.status(status).json({
        message: status === 500 ? 'Erreur Interne du Serveur' : err.message,
    });
});

app.listen(process.env.PORT, () => {
    console.log('Serveur Express en cours.');
});
