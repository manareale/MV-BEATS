import { HttpError } from "../errors/HttpError";

export function validateSongUpdate(req, res, next) {
    const { title, artist } = req.body;
    const cleanUpdate = {};

    if (title !== undefined) {
        if (typeof title !== 'string' || title.trim().length < 1) {
            next(new HttpError(400, 'Le titre ne doit pas être vide.'));
            return;
        }
        cleanUpdate.title = title.trim();
    }

    if (artist !== undefined) {
        if (typeof artist !== 'string' || artist.trim().length < 1) {
            next(new HttpError(400, 'L\'artiste ne doit pas être vide.'));
            return;
        }
        cleanUpdate.artist = artist.trim();
    }

    if (Object.keys(cleanUpdate).length === 0) {
        next(new HttpError(400, 'Insérez au moins 1 champ pour l\'update'));
        return;
    }

    req.body = cleanUpdate; // only sage, allowed fileds pass through
    next();
}