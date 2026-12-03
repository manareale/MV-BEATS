-- ============================================
-- MV BEATS - CREATION DES TABLES
-- Cours : 420-512 - Developpement mobile
-- ============================================

USE mv_beats;

-- 1. UTILISATEURS
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    role ENUM('CLIENT', 'ADMIN') NOT NULL DEFAULT 'CLIENT',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. PROFILS MUSICAUX
CREATE TABLE IF NOT EXISTS profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    avatar_uri TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_profiles_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- 3. ARTISTES
CREATE TABLE IF NOT EXISTS artists (
    id INT AUTO_INCREMENT PRIMARY KEY,
    external_id VARCHAR(100) NOT NULL,
    source VARCHAR(50) NOT NULL DEFAULT 'JAMENDO',
    name VARCHAR(255) NOT NULL,
    image_uri TEXT,

    UNIQUE KEY uq_artist_external (source, external_id)
);

-- 4. CHANSONS
CREATE TABLE IF NOT EXISTS songs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    external_id VARCHAR(100) NOT NULL,
    source VARCHAR(50) NOT NULL DEFAULT 'JAMENDO',
    artist_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    duration INT UNSIGNED,
    cover_uri TEXT,
    audio_url TEXT,
    release_date DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_song_external (source, external_id),

    CONSTRAINT fk_songs_artist
        FOREIGN KEY (artist_id)
        REFERENCES artists(id)
);

-- 5. PLAYLISTS
CREATE TABLE IF NOT EXISTS playlists (
    id INT AUTO_INCREMENT PRIMARY KEY,
    profile_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
<<<<<<< HEAD
    client_operation_id VARCHAR(64) NULL UNIQUE,
=======
>>>>>>> 506503bb99e7d775fa0568892b1344a0dca71e10
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_playlists_profile (profile_id),

    CONSTRAINT fk_playlists_profile
        FOREIGN KEY (profile_id)
        REFERENCES profiles(id)
        ON DELETE CASCADE
);

-- 6. CHANSONS DES PLAYLISTS
CREATE TABLE IF NOT EXISTS playlist_songs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    playlist_id INT NOT NULL,
    song_id INT NOT NULL,
    position INT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_playlist_song (playlist_id, song_id),

    CONSTRAINT fk_playlist_songs_playlist
        FOREIGN KEY (playlist_id)
        REFERENCES playlists(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_playlist_songs_song
        FOREIGN KEY (song_id)
        REFERENCES songs(id)
);

-- 7. FAVORIS
CREATE TABLE IF NOT EXISTS favorites (
    id INT AUTO_INCREMENT PRIMARY KEY,
    profile_id INT NOT NULL,
    song_id INT NOT NULL,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
<<<<<<< HEAD
    client_operation_id VARCHAR(64) NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
=======
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
>>>>>>> 506503bb99e7d775fa0568892b1344a0dca71e10

    UNIQUE KEY uq_favorite (profile_id, song_id),

    CONSTRAINT fk_favorites_profile
        FOREIGN KEY (profile_id)
        REFERENCES profiles(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_favorites_song
        FOREIGN KEY (song_id)
        REFERENCES songs(id)
);

-- 8. PREFERENCES UTILISATEUR
CREATE TABLE IF NOT EXISTS user_preferences (
    id INT AUTO_INCREMENT PRIMARY KEY,
    profile_id INT NOT NULL UNIQUE,
    theme ENUM('LIGHT', 'DARK', 'MIDNIGHT')
        NOT NULL DEFAULT 'LIGHT',

    CONSTRAINT fk_preferences_profile
        FOREIGN KEY (profile_id)
        REFERENCES profiles(id)
        ON DELETE CASCADE
);

-- 9. DEMANDES DE CHANSONS
CREATE TABLE IF NOT EXISTS song_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    profile_id INT NOT NULL,
    song_title VARCHAR(255) NOT NULL,
    artist_name VARCHAR(255) NOT NULL,
    message TEXT,
    status ENUM('PENDING', 'ACCEPTED', 'REJECTED')
        NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP NULL DEFAULT NULL,

    INDEX idx_song_requests_status (status),

    CONSTRAINT fk_requests_profile
        FOREIGN KEY (profile_id)
        REFERENCES profiles(id)
        ON DELETE CASCADE
);

-- 10. HISTORIQUE D'ECOUTE
CREATE TABLE IF NOT EXISTS listening_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    profile_id INT NOT NULL,
    song_id INT NOT NULL,
    listened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    duration_played INT UNSIGNED NOT NULL DEFAULT 0,

    INDEX idx_history_profile_date
        (profile_id, listened_at),

    CONSTRAINT fk_history_profile
        FOREIGN KEY (profile_id)
        REFERENCES profiles(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_history_song
        FOREIGN KEY (song_id)
        REFERENCES songs(id)
);

-- 11. SESSIONS
CREATE TABLE IF NOT EXISTS sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_sessions_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- VERIFICATION
<<<<<<< HEAD
SHOW TABLES;
=======
SHOW TABLES;
>>>>>>> 506503bb99e7d775fa0568892b1344a0dca71e10
