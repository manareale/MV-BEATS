
/*
 * MV Beats - Structure de la base SQLite locale
 *
 * Inspire du chapitre 10 (API & BD)
 * et du chapitre 14 (Offline First).
 *
 * Les fichiers audio ne sont pas stockes dans SQLite.
 * On conserve seulement les metadonnees et les URL.
 */

export const SCHEMA_SQL = `
  -- Catalogue des chansons disponibles localement
  CREATE TABLE IF NOT EXISTS local_songs (
    id TEXT PRIMARY KEY,
    external_id TEXT,
    source TEXT NOT NULL DEFAULT 'JAMENDO',
    title TEXT NOT NULL,
    artist_name TEXT NOT NULL,
    cover_uri TEXT,
    audio_url TEXT,
    duration INTEGER,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  -- Playlists creees ou recuperees du serveur
  CREATE TABLE IF NOT EXISTS local_playlists (
    local_id TEXT PRIMARY KEY,
    server_id INTEGER,
    profile_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    sync_status TEXT NOT NULL DEFAULT 'PENDING',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  -- Chansons associees aux playlists
  CREATE TABLE IF NOT EXISTS local_playlist_songs (
    playlist_local_id TEXT NOT NULL,
    song_id TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    sync_status TEXT NOT NULL DEFAULT 'PENDING',

    PRIMARY KEY (playlist_local_id, song_id),

    FOREIGN KEY (playlist_local_id)
      REFERENCES local_playlists(local_id),

    FOREIGN KEY (song_id)
      REFERENCES local_songs(id)
  );

  -- Favoris de chaque profil
  CREATE TABLE IF NOT EXISTS local_favorites (
    profile_id TEXT NOT NULL,
    song_id TEXT NOT NULL,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    sync_status TEXT NOT NULL DEFAULT 'PENDING',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (profile_id, song_id),

    FOREIGN KEY (song_id)
      REFERENCES local_songs(id)
  );

  -- Operations a synchroniser avec le backend
  CREATE TABLE IF NOT EXISTS sync_operations (
    operation_id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_local_id TEXT NOT NULL,
    operation TEXT NOT NULL,
    payload TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  -- Index pour accelerer certaines recherches
  CREATE INDEX IF NOT EXISTS idx_playlists_profile
    ON local_playlists(profile_id);

  CREATE INDEX IF NOT EXISTS idx_favorites_profile
    ON local_favorites(profile_id);

  CREATE INDEX IF NOT EXISTS idx_sync_operations_date
    ON sync_operations(created_at);
`;
