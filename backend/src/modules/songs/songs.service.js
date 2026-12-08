import crypto from 'crypto';
import pool from '../../config/database.js';

const BASE_SELECT = `
    SELECT
        s.id,
        s.external_id AS externalId,
        s.source,
        s.artist_id AS artistId,
        a.name AS artist,
        s.title,
        s.duration,
        s.cover_uri AS coverUri,
        s.audio_url AS audioUrl,
        s.release_date AS releaseDate,
        s.is_active AS isActive,
        s.created_at AS createdAt
    FROM songs s
    JOIN artists a ON a.id = s.artist_id
`;

// État de lecture par profil/utilisateur (et enregistrement dans listening_history si profileId est fourni)
const playbackStateByKey = new Map();

async function resolveProfileId(userId, profileId = null) {
    if (profileId) return Number(profileId);
    if (!userId) return null;

    const [rows] = await pool.query(
        'SELECT id FROM profiles WHERE user_id = ? ORDER BY id ASC LIMIT 1',
        [userId]
    );
    return rows[0]?.id ?? null;
}

export async function listSongs({ search = '', artistId = null } = {}) {
    let sql = `${BASE_SELECT} WHERE s.is_active = TRUE`;
    const params = [];

    if (artistId) {
        sql += ' AND s.artist_id = ?';
        params.push(artistId);
    }

    if (search && search.trim()) {
        sql += ' AND (s.title LIKE ? OR a.name LIKE ?)';
        const pattern = `%${search.trim()}%`;
        params.push(pattern, pattern);
    }

    sql += ' ORDER BY s.id DESC';

    const [rows] = await pool.query(sql, params);
    return rows;
}

export async function filterSongs({
    title,
    artistId = null,
    source,
    releaseDate,
    durationMax = null,
} = {}) {
    let sql = `${BASE_SELECT} WHERE s.is_active = TRUE`;
    const params = [];

    if (title && title.trim()) {
        sql += ' AND s.title LIKE ?';
        params.push(`%${title.trim()}%`);
    }

    if (artistId) {
        sql += ' AND s.artist_id = ?';
        params.push(artistId);
    }

    if (source && source.trim()) {
        sql += ' AND s.source = ?';
        params.push(source.trim().toUpperCase());
    }

    if (releaseDate) {
        sql += ' AND s.release_date = ?';
        params.push(releaseDate);
    }

    if (durationMax) {
        sql += ' AND s.duration <= ?';
        params.push(durationMax);
    }

    sql += ' ORDER BY s.id DESC';

    const [rows] = await pool.query(sql, params);
    return rows;
}

export async function getSongById(songId) {
    const [rows] = await pool.query(
        `${BASE_SELECT} WHERE s.id = ? AND s.is_active = TRUE`,
        [songId]
    );

    return rows[0] ?? null;
}

export async function createSong({
    externalId,
    source = 'JAMENDO',
    artistId,
    title,
    duration = null,
    coverUri = null,
    audioUrl = null,
    releaseDate = null,
}) {
    const [artists] = await pool.query('SELECT id FROM artists WHERE id = ?', [artistId]);
    if (artists.length === 0) {
        const err = new Error('Artiste introuvable.');
        err.statusCode = 404;
        throw err;
    }

    const normalizedSource = typeof source === 'string' && source.trim()
        ? source.trim().toUpperCase()
        : 'JAMENDO';

    const resolvedExternalId =
        typeof externalId === 'string' && externalId.trim()
            ? externalId.trim()
            : `local_${crypto.randomUUID()}`;

    const [result] = await pool.query(
        `
        INSERT INTO songs (
            external_id,
            source,
            artist_id,
            title,
            duration,
            cover_uri,
            audio_url,
            release_date,
            is_active
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)
        `,
        [
            resolvedExternalId,
            normalizedSource,
            artistId,
            title,
            duration,
            coverUri,
            audioUrl,
            releaseDate,
        ]
    );

    return getSongById(result.insertId);
}

export async function playSong({ userId, profileId = null, songId = null, durationPlayed = 0 } = {}) {
    const resolvedProfileId = await resolveProfileId(userId, profileId);
    const stateKey = resolvedProfileId ?? userId ?? 'default';
    const current = playbackStateByKey.get(stateKey);
    const targetId = songId ?? current?.song?.id ?? null;

    if (!targetId) {
        return { isPlaying: false, song: null };
    }

    const song = await getSongById(targetId);
    if (!song) {
        return null;
    }

    if (resolvedProfileId) {
        await pool.query(
            `
            INSERT INTO listening_history (profile_id, song_id, duration_played)
            VALUES (?, ?, ?)
            `,
            [resolvedProfileId, song.id, Math.max(0, Number(durationPlayed) || 0)]
        );
    }

    const state = {
        isPlaying: true,
        profileId: resolvedProfileId,
        song,
    };
    playbackStateByKey.set(stateKey, state);
    return state;
}

export async function pauseSong({ userId, profileId = null } = {}) {
    const resolvedProfileId = await resolveProfileId(userId, profileId);
    const stateKey = resolvedProfileId ?? userId ?? 'default';
    const current = playbackStateByKey.get(stateKey) ?? {
        isPlaying: false,
        profileId: resolvedProfileId,
        song: null,
    };

    const state = { ...current, isPlaying: false };
    playbackStateByKey.set(stateKey, state);
    return state;
}

export async function deleteAllSongs() {
    const [result] = await pool.query('UPDATE songs SET is_active = FALSE WHERE is_active = TRUE');
    playbackStateByKey.clear();
    return { deletedCount: result.affectedRows };
}

export async function deleteSongById(songId) {
    const existing = await getSongById(songId);
    if (!existing) {
        return null;
    }

    await pool.query('UPDATE songs SET is_active = FALSE WHERE id = ?', [songId]);
    return { deleted: true, id: songId };
}