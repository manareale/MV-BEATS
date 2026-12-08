-- ============================================
-- MV BEATS - MIGRATION DU SCHEMA SQL
-- Compatibilite avec le backend
-- A executer une seule fois apres le script 002
-- ============================================

USE mv_beats;

-- 1. Mise a jour de la table artists

ALTER TABLE artists
    ADD COLUMN website TEXT NULL,
    ADD COLUMN joindate DATE NULL,
    ADD COLUMN image TEXT NULL,
    ADD COLUMN shorturl TEXT NULL,
    ADD COLUMN shareurl TEXT NULL,
    ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP;

-- 2. Mise a jour de la table playlists

ALTER TABLE playlists
    ADD COLUMN cover_uri TEXT NULL;

-- 3. Conservation des images existantes

UPDATE artists
SET image = image_uri
WHERE id > 0
    AND image IS NULL
    AND image_uri IS NOT NULL;

-- 4. Verification

SHOW COLUMNS FROM artists;
SHOW COLUMNS FROM playlists;