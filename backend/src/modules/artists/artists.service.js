// backend/src/modules/artists/artists.service.js
import pool from '../../config/database.js';

function formatArtist(row, songs = null) {
    const artist = {
        id: row.id,
        externalId: row.external_id,
        source: row.source,
        name: row.name,
        imageUri: row.image_uri,
        image_uri: row.image_uri,
    };

    if (songs !== null) {
        artist.songs = songs;
    }

    return artist;
}

export async function listArtists({ search = '', hasImage } = {}) {
    const conditions = [];
    const params = [];

    if (search && search.trim().length > 0) {
        conditions.push('a.name LIKE ?');
        params.push(`%${search.trim()}%`);
    }

    if (hasImage === true) {
        conditions.push("a.image_uri IS NOT NULL AND TRIM(a.image_uri) <> ''");
    }

    let sql = `
        SELECT
            a.id,
            a.external_id,
            a.source,
            a.name,
            a.image_uri,
            COUNT(s.id) AS songs_count
        FROM artists a
        LEFT JOIN songs s ON s.artist_id = a.id
    `;

    if (conditions.length > 0) {
        sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    sql += ' GROUP BY a.id ORDER BY a.name ASC';

    const [rows] = await pool.query(sql, params);
    return rows.map((row) => ({
        ...formatArtist(row),
        songsCount: Number(row.songs_count ?? 0),
    }));
}

export async function getArtistById(artistId, { includeSongs = true } = {}) {
    const [rows] = await pool.query(
        'SELECT id, external_id, source, name, image_uri FROM artists WHERE id = ?',
        [artistId]
    );
    if (rows.length === 0) {
        return null;
    }

    if (!includeSongs) {
        return formatArtist(rows[0]);
    }

    const [songs] = await pool.query(
        'SELECT * FROM songs WHERE artist_id = ? AND is_active = TRUE ORDER BY id DESC',
        [artistId]
    );

    return formatArtist(rows[0], songs);
}

export async function getArtistSongs(artistId) {
    const [artists] = await pool.query('SELECT id FROM artists WHERE id = ?', [artistId]);
    if (artists.length === 0) {
        return null;
    }

    const [songs] = await pool.query(
        'SELECT * FROM songs WHERE artist_id = ? AND is_active = TRUE ORDER BY id DESC',
        [artistId]
    );

    return songs;
}

export async function createArtist({
    externalId,
    source = 'JAMENDO',
    name,
    imageUri = null,
    image_uri = null,
}) {
    const normalizedExternalId =
        typeof externalId === 'string' && externalId.trim()
            ? externalId.trim()
            : `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const normalizedSource =
        typeof source === 'string' && source.trim()
            ? source.trim().toUpperCase()
            : 'JAMENDO';
    const resolvedImageUri =
        typeof (imageUri ?? image_uri) === 'string' && (imageUri ?? image_uri).trim()
            ? (imageUri ?? image_uri).trim()
            : null;

    const [result] = await pool.query(
        `INSERT INTO artists (external_id, source, name, image_uri)
         VALUES (?, ?, ?, ?)`,
        [normalizedExternalId, normalizedSource, name, resolvedImageUri]
    );

    return getArtistById(result.insertId, { includeSongs: true });
}

export async function updateArtistById(artistId, updates) {
    const [existingRows] = await pool.query(
        'SELECT id, external_id, source, name, image_uri FROM artists WHERE id = ?',
        [artistId]
    );
    if (existingRows.length === 0) {
        return null;
    }

    const current = existingRows[0];
    const incomingImage = updates.imageUri !== undefined ? updates.imageUri : updates.image_uri;

    const nextExternalId =
        updates.externalId !== undefined ? updates.externalId : current.external_id;
    const nextSource =
        updates.source !== undefined ? updates.source : current.source;
    const nextName =
        updates.name !== undefined ? updates.name : current.name;
    const nextImageUri =
        incomingImage !== undefined ? incomingImage : current.image_uri;

    await pool.query(
        `UPDATE artists
         SET external_id = ?,
             source = ?,
             name = ?,
             image_uri = ?
         WHERE id = ?`,
        [nextExternalId, nextSource, nextName, nextImageUri, artistId]
    );

    return getArtistById(artistId, { includeSongs: true });
}

export async function deleteArtistById(artistId) {
    const artist = await getArtistById(artistId, { includeSongs: false });
    if (!artist) {
        return null;
    }

    await pool.query('DELETE FROM artists WHERE id = ?', [artistId]);
    return artist;
}