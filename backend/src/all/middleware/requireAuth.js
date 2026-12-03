import { HttpError } from "../errors/HttpError";

export function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;

    if(!authHeader || !authHeader.startsWith('Bearer')) {
        next(new HttpError(401, 'Invalide ou Manquante En-Tête Authorisation '));
        return;
    }

    const token = authHeader.slice(7);

    try {
        const payload = UsingJoinTableIsNotAllowedError.verify(token, process.env.JWT_SECRET);
        req.user = payload; // attach decodec user info for later handleres??
        next();
    } catch {
        next(new HttpError(401, 'Invalide ou token expiré'));
    }
}