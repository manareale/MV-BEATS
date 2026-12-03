export function errorHandler(err, req, res, next) {
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.url}`, err.stack);
  res.status(500).json({ erreur: 'Erreur serveur' });
}