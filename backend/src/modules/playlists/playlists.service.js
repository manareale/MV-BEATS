import pool from '../../config/database.js';

export async function listPlaylists(profileId, lastSync) {
  let sql = `
    SELECT id, profile_id AS profileId, name, cover_uri AS coverUri,
           is_deleted AS isDeleted, client_operation_id AS clientOperationId,
           created_at AS createdAt, updated_at AS updatedAt
    FROM playlists
    WHERE profile_id = ?
  `;
  const params = [profileId];

  if (lastSync) {
    sql += ' AND updated_at > ?';
    params.push(lastSync);
  } else {
    sql += ' AND is_deleted = 0';
  }

  sql += ' ORDER BY updated_at DESC, id DESC';
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function getPlaylistById(profileId, playlistId) {
  const [rows] = await pool.query(
    `
    SELECT id, profile_id AS profileId, name, cover_uri AS coverUri,
           is_deleted AS isDeleted, client_operation_id AS clientOperationId,
           created_at AS createdAt, updated_at AS updatedAt
    FROM playlists
    WHERE id = ? AND profile_id = ? AND is_deleted = 0
    `,
    [playlistId, profileId]
  );
  if (rows.length === 0) return null;

  const [songs] = await pool.query(
    `
    SELECT ps.id, ps.song_id AS songId, ps.position, ps.is_deleted AS isDeleted,
           ps.added_at AS addedAt, ps.updated_at AS updatedAt,
           s.title, s.cover_uri AS coverUri, s.audio_url AS audioUrl,
           s.duration, a.name AS artist
    FROM playlist_songs ps
    JOIN songs s ON s.id = ps.song_id
    JOIN artists a ON a.id = s.artist_id
    WHERE ps.playlist_id = ? AND ps.is_deleted = 0
    ORDER BY ps.position ASC, ps.added_at DESC
    `,
    [playlistId]
  );

  return { ...rows[0], songs };
}

export async function createPlaylist(profileId, { name, coverUri = null, clientOperationId = null }) {
  if (clientOperationId) {
    const [existing] = await pool.query(
      `
      SELECT id, profile_id AS profileId, name, cover_uri AS coverUri,
             is_deleted AS isDeleted, client_operation_id AS clientOperationId,
             created_at AS createdAt, updated_at AS updatedAt
      FROM playlists
      WHERE client_operation_id = ? AND profile_id = ?
      `,
      [clientOperationId, profileId]
    );
    if (existing.length > 0) return existing[0];
  }

  const [result] = await pool.query(
    `
    INSERT INTO playlists (profile_id, name, cover_uri, client_operation_id)
    VALUES (?, ?, ?, ?)
    `,
    [profileId, name, coverUri ?? null, clientOperationId ?? null]
  );

  const [rows] = await pool.query(
    `
    SELECT id, profile_id AS profileId, name, cover_uri AS coverUri,
           is_deleted AS isDeleted, client_operation_id AS clientOperationId,
           created_at AS createdAt, updated_at AS updatedAt
    FROM playlists
    WHERE id = ?
    `,
    [result.insertId]
  );

  return rows[0];
}

export async function updatePlaylist(profileId, playlistId, { name, coverUri }) {
  const fields = [];
  const params = [];

  if (typeof name === 'string' && name.trim()) {
    fields.push('name = ?');
    params.push(name.trim());
  }
  if (coverUri !== undefined) {
    fields.push('cover_uri = ?');
    params.push(coverUri);
  }

  if (fields.length === 0) return getPlaylistById(profileId, playlistId);

  params.push(playlistId, profileId);
  const [result] = await pool.query(
    `
    UPDATE playlists
    SET ${fields.join(', ')}
    WHERE id = ? AND profile_id = ? AND is_deleted = 0
    `,
    params
  );

  if (result.affectedRows === 0) return null;
  return getPlaylistById(profileId, playlistId);
}

export async function deletePlaylist(profileId, playlistId) {
  const [result] = await pool.query(
    `
    UPDATE playlists
    SET is_deleted = 1
    WHERE id = ? AND profile_id = ? AND is_deleted = 0
    `,
    [playlistId, profileId]
  );
  return result.affectedRows > 0;
}

export async function addSongToPlaylist(profileId, playlistId, songId, position = null) {
  const [playlist] = await pool.query(
    'SELECT id FROM playlists WHERE id = ? AND profile_id = ? AND is_deleted = 0',
    [playlistId, profileId]
  );
  if (playlist.length === 0) return { error: 'PLAYLIST_NOT_FOUND' };

  const [song] = await pool.query(
    'SELECT id FROM songs WHERE id = ? AND is_active = 1',
    [songId]
  );
  if (song.length === 0) return { error: 'SONG_NOT_FOUND' };

  let targetPos = position;
  if (targetPos === null || targetPos === undefined) {
    const [posRows] = await pool.query(
      'SELECT COALESCE(MAX(position), -1) + 1 AS nextPos FROM playlist_songs WHERE playlist_id = ? AND is_deleted = 0',
      [playlistId]
    );
    targetPos = posRows[0].nextPos;
  }

  await pool.query(
    `
    INSERT INTO playlist_songs (playlist_id, song_id, position, is_deleted)
    VALUES (?, ?, ?, 0)
    ON DUPLICATE KEY UPDATE position = VALUES(position), is_deleted = 0
    `,
    [playlistId, songId, targetPos]
  );

  const [rows] = await pool.query(
    `
    SELECT id, playlist_id AS playlistId, song_id AS songId, position,
           is_deleted AS isDeleted, added_at AS addedAt, updated_at AS updatedAt
    FROM playlist_songs
    WHERE playlist_id = ? AND song_id = ?
    `,
    [playlistId, songId]
  );

  return { data: rows[0] };
}

export async function removeSongFromPlaylist(profileId, playlistId, songId) {
  const [playlist] = await pool.query(
    'SELECT id FROM playlists WHERE id = ? AND profile_id = ? AND is_deleted = 0',
    [playlistId, profileId]
  );
  if (playlist.length === 0) return false;

  const [result] = await pool.query(
    `
    UPDATE playlist_songs
    SET is_deleted = 1
    WHERE playlist_id = ? AND song_id = ? AND is_deleted = 0
    `,
    [playlistId, songId]
  );

  return result.affectedRows > 0;
}