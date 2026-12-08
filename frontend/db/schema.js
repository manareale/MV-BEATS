/*
 * MV Beats - Structure de la base SQLite locale
 *
 * Architecture Offline First.
 * Version du schema : 2
 *
 * Les fichiers audio ne sont pas stockes dans SQLite.
 * Seules les metadonnees et les URL sont conservees.
 */

// ==========================================
// 1. VERSION DU SCHEMA
// ==========================================

export const DATABASE_VERSION = 2;

// ==========================================
// 2. STRUCTURE COMPLETE DE LA BASE
// ==========================================

export const SCHEMA_SQL = `

  -- ========================================
  -- ARTISTES
  -- ========================================

  CREATE TABLE IF NOT EXISTS local_artists (
    id TEXT PRIMARY KEY,
    external_id TEXT,
    source TEXT,
    name TEXT NOT NULL,
    image_uri TEXT,
    website TEXT,
    join_date TEXT,
    short_url TEXT,
    share_url TEXT,
    song_count INTEGER,
    created_at TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  -- ========================================
  -- CATALOGUE MUSICAL
  -- ========================================

  CREATE TABLE IF NOT EXISTS local_songs (
    id TEXT PRIMARY KEY,
    external_id TEXT,
    source TEXT NOT NULL DEFAULT 'JAMENDO',
    title TEXT NOT NULL,
    artist_id TEXT,
    artist_name TEXT NOT NULL,
    album_name TEXT,
    category TEXT,
    cover_uri TEXT,
    audio_url TEXT,
    duration INTEGER,
    release_date TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  -- ========================================
  -- PLAYLISTS
  -- ========================================

  CREATE TABLE IF NOT EXISTS local_playlists (
    local_id TEXT PRIMARY KEY,
    server_id INTEGER,
    profile_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    cover_uri TEXT,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    sync_status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  -- ========================================
  -- CHANSONS DES PLAYLISTS
  -- ========================================

  CREATE TABLE IF NOT EXISTS local_playlist_songs (
    playlist_local_id TEXT NOT NULL,
    song_id TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    sync_status TEXT NOT NULL DEFAULT 'PENDING',
    added_at TEXT,
    updated_at TEXT,

    PRIMARY KEY (playlist_local_id, song_id),

    FOREIGN KEY (playlist_local_id)
      REFERENCES local_playlists(local_id),

    FOREIGN KEY (song_id)
      REFERENCES local_songs(id)
  );

  -- ========================================
  -- FAVORIS
  -- ========================================

  CREATE TABLE IF NOT EXISTS local_favorites (
    profile_id TEXT NOT NULL,
    song_id TEXT NOT NULL,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    sync_status TEXT NOT NULL DEFAULT 'PENDING',
    added_at TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (profile_id, song_id),

    FOREIGN KEY (song_id)
      REFERENCES local_songs(id)
  );

  -- ========================================
  -- HISTORIQUE D'ECOUTE
  -- ========================================

  CREATE TABLE IF NOT EXISTS local_listening_history (
    local_id TEXT PRIMARY KEY,
    server_id INTEGER,
    profile_id TEXT NOT NULL,
    song_id TEXT NOT NULL,
    listened_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    duration_played INTEGER NOT NULL DEFAULT 0,
    sync_status TEXT NOT NULL DEFAULT 'PENDING',

    FOREIGN KEY (song_id)
      REFERENCES local_songs(id)
  );

  -- ========================================
  -- OPERATIONS DE SYNCHRONISATION
  -- ========================================

  CREATE TABLE IF NOT EXISTS sync_operations (
    operation_id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_local_id TEXT NOT NULL,
    operation TEXT NOT NULL,
    payload TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_attempt_at TEXT,
    last_error TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  -- ========================================
  -- METADONNEES DE SYNCHRONISATION
  -- ========================================

  CREATE TABLE IF NOT EXISTS sync_metadata (
    profile_id TEXT PRIMARY KEY,
    last_sync_at TEXT,
    last_pull_at TEXT,
    last_push_at TEXT,
    last_error TEXT
  );
`;

// ==========================================
// 3. MIGRATION DE LA VERSION 1 VERS 2
// ==========================================
//
// Ces instructions doivent etre executees
// uniquement sur une base existante en version 1.
//
// Elles ne suppriment aucune donnee.
//

export const MIGRATION_V1_TO_V2_SQL = `

  -- Catalogue musical

  ALTER TABLE local_songs
    ADD COLUMN artist_id TEXT;

  ALTER TABLE local_songs
    ADD COLUMN album_name TEXT;

  ALTER TABLE local_songs
    ADD COLUMN category TEXT;

  ALTER TABLE local_songs
    ADD COLUMN release_date TEXT;

  ALTER TABLE local_songs
    ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;

  ALTER TABLE local_songs
    ADD COLUMN created_at TEXT;

  -- Playlists

  ALTER TABLE local_playlists
    ADD COLUMN cover_uri TEXT;

  ALTER TABLE local_playlists
    ADD COLUMN created_at TEXT;

  -- Chansons des playlists

  ALTER TABLE local_playlist_songs
    ADD COLUMN added_at TEXT;

  ALTER TABLE local_playlist_songs
    ADD COLUMN updated_at TEXT;

  -- Favoris

  ALTER TABLE local_favorites
    ADD COLUMN added_at TEXT;

  -- Operations de synchronisation

  ALTER TABLE sync_operations
    ADD COLUMN last_attempt_at TEXT;

  ALTER TABLE sync_operations
    ADD COLUMN last_error TEXT;
`;

// ==========================================
// 4. INDEX D'OPTIMISATION
// ==========================================
//
// Les index sont crees apres la migration
// afin que toutes les colonnes existent.
//

export const INDEXES_SQL = `

  -- Catalogue musical

  CREATE INDEX IF NOT EXISTS idx_songs_title
    ON local_songs(title);

  CREATE INDEX IF NOT EXISTS idx_songs_artist
    ON local_songs(artist_id);

  CREATE INDEX IF NOT EXISTS idx_songs_artist_name
    ON local_songs(artist_name);

  CREATE INDEX IF NOT EXISTS idx_songs_category
    ON local_songs(category);

  CREATE INDEX IF NOT EXISTS idx_songs_active
    ON local_songs(is_active);

  -- Artistes

  CREATE INDEX IF NOT EXISTS idx_artists_name
    ON local_artists(name);

  -- Playlists

  CREATE INDEX IF NOT EXISTS idx_playlists_profile
    ON local_playlists(profile_id);

  CREATE INDEX IF NOT EXISTS idx_playlists_profile_updated
    ON local_playlists(
      profile_id,
      is_deleted,
      updated_at
    );

  CREATE INDEX IF NOT EXISTS idx_playlists_server
    ON local_playlists(profile_id, server_id);

  -- Chansons des playlists

  CREATE INDEX IF NOT EXISTS idx_playlist_songs_position
    ON local_playlist_songs(
      playlist_local_id,
      is_deleted,
      position
    );

  CREATE INDEX IF NOT EXISTS idx_playlist_songs_song
    ON local_playlist_songs(song_id);

  CREATE INDEX IF NOT EXISTS idx_playlist_songs_added
    ON local_playlist_songs(added_at);

  -- Favoris

  CREATE INDEX IF NOT EXISTS idx_favorites_profile
    ON local_favorites(profile_id);

  CREATE INDEX IF NOT EXISTS idx_favorites_profile_added
    ON local_favorites(
      profile_id,
      is_deleted,
      added_at
    );

  CREATE INDEX IF NOT EXISTS idx_favorites_song
    ON local_favorites(song_id);

  -- Historique

  CREATE INDEX IF NOT EXISTS idx_history_profile_date
    ON local_listening_history(
      profile_id,
      listened_at
    );

  CREATE INDEX IF NOT EXISTS idx_history_song
    ON local_listening_history(song_id);

  CREATE INDEX IF NOT EXISTS idx_history_sync
    ON local_listening_history(
      profile_id,
      sync_status
    );

  -- Synchronisation

  CREATE INDEX IF NOT EXISTS idx_sync_operations_date
    ON sync_operations(created_at);

  CREATE INDEX IF NOT EXISTS idx_sync_operations_profile
    ON sync_operations(
      profile_id,
      created_at
    );
`;

// ==========================================
// 5. STATUTS DE SYNCHRONISATION
// ==========================================

export const SYNC_STATUS = Object.freeze({
  PENDING: 'PENDING',
  SYNCING: 'SYNCING',
  SYNCED: 'SYNCED',
  ERROR: 'ERROR',
});

// ==========================================
// 6. TYPES D'ENTITES LOCALES
// ==========================================

export const ENTITY_TYPES = Object.freeze({
  PLAYLIST: 'playlist',
  PLAYLIST_SONG: 'playlist_song',
  FAVORITE: 'favorite',
  HISTORY: 'history',
});

// ==========================================
// 7. TYPES D'OPERATIONS LOCALES
// ==========================================

export const OPERATION_TYPES = Object.freeze({
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
});

// ==========================================
// 8. TABLES ATTENDUES
// ==========================================

export const EXPECTED_TABLES = Object.freeze([
  'local_artists',
  'local_songs',
  'local_playlists',
  'local_playlist_songs',
  'local_favorites',
  'local_listening_history',
  'sync_operations',
  'sync_metadata',
]);