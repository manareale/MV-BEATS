import { HttpError } from "../errors/HttpError";

export function validateBody(req, res, next) {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string' || title.trim().length < 2) {
        next(new HttpError(400, 'Le titre devrait être un texte avec 2 caractères minimum.'));
        return;
    }

    req.body.title = title.trim();
    next();
}