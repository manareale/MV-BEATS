
import 'dotenv/config';
import pool from '../src/config/database.js';

// Nombre de chansons a importer.
// Maximum 200 par requete Jamendo.
const LIMITE = 30;

async function importerChansons() {
  const clientId = process.env.JAMENDO_CLIENT_ID;

  if (!clientId) {
    throw new Error('JAMENDO_CLIENT_ID manquant dans .env');
  }

  const url = new URL('https://api.jamendo.com/v3.0/tracks/');

  url.searchParams.set('client_id', clientId);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', String(LIMITE));
  url.searchParams.set('order', 'popularity_total');
  url.searchParams.set('type', 'single albumtrack');
  url.searchParams.set('imagesize', '300');
  url.searchParams.set('audioformat', 'mp31');

  console.log('Recuperation des chansons Jamendo...');

  const reponse = await fetch(url);

  if (!reponse.ok) {
    throw new Error(`Erreur HTTP : ${reponse.status}`);
  }

  const donnees = await reponse.json();

  if (donnees.headers?.status !== 'success') {
    throw new Error(
      donnees.headers?.error_message || 'Erreur API Jamendo'
    );
  }

  const chansons = donnees.results ?? [];

  console.log(`${chansons.length} chansons recues.`);

  let importees = 0;
  let ignorees = 0;

  for (const chanson of chansons) {
    if (
      !chanson.id ||
      !chanson.artist_id ||
      !chanson.artist_name ||
      !chanson.name ||
      !chanson.audio
    ) {
      ignorees++;
      continue;
    }

    const connexion = await pool.getConnection();

    try {
      await connexion.beginTransaction();

      // Inserer ou actualiser l'artiste.
      await connexion.execute(
        `INSERT INTO artists
          (external_id, source, name, image_uri)
         VALUES (?, 'JAMENDO', ?, NULL)
         ON DUPLICATE KEY UPDATE
          name = VALUES(name)`,
        [
          String(chanson.artist_id),
          chanson.artist_name
        ]
      );

      const [artistes] = await connexion.execute(
        `SELECT id
         FROM artists
         WHERE source = 'JAMENDO'
           AND external_id = ?`,
        [String(chanson.artist_id)]
      );

      const artistId = artistes[0].id;

      // Inserer ou actualiser la chanson.
      await connexion.execute(
        `INSERT INTO songs
          (external_id, source, artist_id,
           title, duration, cover_uri,
           audio_url, release_date)
         VALUES
          (?, 'JAMENDO', ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          artist_id = VALUES(artist_id),
          title = VALUES(title),
          duration = VALUES(duration),
          cover_uri = VALUES(cover_uri),
          audio_url = VALUES(audio_url),
          release_date = VALUES(release_date)`,
        [
          String(chanson.id),
          artistId,
          chanson.name,
          chanson.duration ?? null,
          chanson.image || null,
          chanson.audio,
          chanson.releasedate || null
        ]
      );

      await connexion.commit();
      importees++;

      console.log(`Importee : ${chanson.name}`);
    } catch (erreur) {
      await connexion.rollback();
      console.error(
        `Erreur import chanson ${chanson.id}:`,
        erreur.message
      );
      ignorees++;
    } finally {
      connexion.release();
    }
  }

  console.log('Importation terminee !');
  console.log(`Chansons traitees : ${importees}`);
  console.log(`Chansons ignorees : ${ignorees}`);
}

try {
  await importerChansons();
} catch (erreur) {
  console.error('Importation echouee :', erreur.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
