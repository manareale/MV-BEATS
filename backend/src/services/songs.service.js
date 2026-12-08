import pool from '../config/database.js';

export async function listSongs({ search = '', artistId = null, category = null } = {}) {
    let sql = `
        SELECT
            s.id,
            s.title,
            s.category,
            s.duration,
            s.cover_uri AS coverUri,
            s.audio_url AS audioUrl,
            s.release_date AS releaseDate,
            s.source,
            s.external_id AS externalId,
            s.artist_id AS artistId,
            a.name AS artist
        FROM songs s
        JOIN artists a ON a.id = s.artist_id
        WHERE s.is_active = 1
    `;

    const params = [];

    if (artistId) {
        sql += ' AND s.artist_id = ?';
        params.push(artistId);
    }

    if (category && String(category).trim()) {
        sql += ' AND LOWER(s.category) = LOWER(?)';
        params.push(String(category).trim());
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

export async function getSongById(songId) {
    const [rows] = await pool.query(
        `
        SELECT
            s.id,
            s.title,
            s.category,
            s.duration,
            s.cover_uri AS coverUri,
            s.audio_url AS audioUrl,
            s.release_date AS releaseDate,
            s.source,
            s.external_id AS externalId,
            s.artist_id AS artistId,
            a.name AS artist
        FROM songs s
        JOIN artists a ON a.id = s.artist_id
        WHERE s.id = ? AND s.is_active = 1
        `,
        [songId]
    );

    return rows[0] ?? null;
}