import pool from '../../config/database.js';

function formatArtist(row, songs = null) {
    const artist = {
        id: row.id,
        externalId: row.external_id,
        source: row.source,
        name: row.name,
        website: row.website,
        joindate: row.joindate,
        image: row.image,
        shorturl: row.shorturl,
        shareurl: row.shareurl,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };

    if (songs !== null) {
        artist.songs = songs;
    }

    return artist;
}

export async function listArtists({ search = '', hasImage, joinDateFrom, joinDateTo } = {}) {
    const conditions = [];
    const params = [];

    if (search && search.trim().length > 0) {
        conditions.push('a.name LIKE ?');
        params.push(`%${search.trim()}%`);
    }

    if (hasImage === true) {
        conditions.push("a.image IS NOT NULL AND TRIM(a.image) <> ''");
    }

    if (joinDateFrom) {
        conditions.push('a.joindate >= ?');
        params.push(joinDateFrom);
    }

    if (joinDateTo) {
        conditions.push('a.joindate <= ?');
        params.push(joinDateTo);
    }

    let sql = `
        SELECT
            a.*,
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
    const [rows] = await pool.query('SELECT * FROM artists WHERE id = ?', [artistId]);
    if (rows.length === 0) {
        return null;
    }

    if (!includeSongs) {
        return formatArtist(rows[0]);
    }

    const [songs] = await pool.query(
        'SELECT * FROM songs WHERE artist_id = ? ORDER BY id DESC',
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
        'SELECT * FROM songs WHERE artist_id = ? ORDER BY id DESC',
        [artistId]
    );

    return songs;
}

export async function createArtist({
    externalId = null,
    source = 'manual',
    name,
    website = null,
    joindate = null,
    image = null,
    shorturl = null,
    shareurl = null,
}) {
    const normalizedExternalId =
        typeof externalId === 'string' && externalId.trim() ? externalId.trim() : null;
    const normalizedSource =
        typeof source === 'string' && source.trim() ? source.trim().toLowerCase() : 'manual';

    const [result] = await pool.query(
        `INSERT INTO artists (external_id, source, name, website, joindate, image, shorturl, shareurl)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            normalizedExternalId,
            normalizedSource,
            name,
            website,
            joindate,
            image,
            shorturl,
            shareurl,
        ]
    );

    return getArtistById(result.insertId, { includeSongs: true });
}

export async function updateArtistById(artistId, updates) {
    const [existingRows] = await pool.query('SELECT * FROM artists WHERE id = ?', [artistId]);
    if (existingRows.length === 0) {
        return null;
    }

    const current = existingRows[0];
    const nextExternalId =
        updates.externalId !== undefined ? updates.externalId : current.external_id;
    const nextSource =
        updates.source !== undefined ? updates.source : current.source;
    const nextName =
        updates.name !== undefined ? updates.name : current.name;
    const nextWebsite =
        updates.website !== undefined ? updates.website : current.website;
    const nextJoindate =
        updates.joindate !== undefined ? updates.joindate : current.joindate;
    const nextImage =
        updates.image !== undefined ? updates.image : current.image;
    const nextShorturl =
        updates.shorturl !== undefined ? updates.shorturl : current.shorturl;
    const nextShareurl =
        updates.shareurl !== undefined ? updates.shareurl : current.shareurl;

    await pool.query(
        `UPDATE artists
         SET external_id = ?,
             source = ?,
             name = ?,
             website = ?,
             joindate = ?,
             image = ?,
             shorturl = ?,
             shareurl = ?
         WHERE id = ?`,
        [
            nextExternalId,
            nextSource,
            nextName,
            nextWebsite,
            nextJoindate,
            nextImage,
            nextShorturl,
            nextShareurl,
            artistId,
        ]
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