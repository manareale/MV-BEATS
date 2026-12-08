
-- ============================================
-- MV BEATS - CATALOGUE MUSICAL
-- ============================================

-- Les vraies chansons sont importees
-- depuis l'API Jamendo avec la commande :
--
-- cd backend
-- npm run import:jamendo

USE mv_beats;

-- Verification du catalogue Jamendo
SELECT
    s.title AS chanson,
    a.name AS artiste,
    s.duration,
    s.audio_url
FROM songs s
JOIN artists a
    ON s.artist_id = a.id
WHERE s.source = 'JAMENDO';
