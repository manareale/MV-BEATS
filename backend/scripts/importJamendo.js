import 'dotenv/config';
import pool from '../src/config/database.js';

// Maximum 30 chansons par categorie (ou moins si Jamendo en renvoie moins).
const LIMITE_PAR_CATEGORIE = 30;

const CATEGORIES = [
  'hiphop',
  'jazz',
  'rock',
  'pop',
  'electronic',
  'ambient',
  'classical',
  'reggae',
];

async function recupererChansonsParCategorie(clientId, categorie) {
  const url = new URL('https://api.jamendo.com/v3.0/tracks/');

  url.searchParams.set('client_id', clientId);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', String(LIMITE_PAR_CATEGORIE));
  url.searchParams.set('tags', categorie);
  url.searchParams.set('order', 'popularity_total');
  url.searchParams.set('type', 'single albumtrack');
  url.searchParams.set('imagesize', '300');
  url.searchParams.set('audioformat', 'mp31');

  const reponse = await fetch(url);

  if (!reponse.ok) {
    throw new Error(`Erreur HTTP (${categorie}) : ${reponse.status}`);
  }

  const donnees = await reponse.json();

  if (donnees.headers?.status !== 'success') {
    throw new Error(
      donnees.headers?.error_message || `Erreur API Jamendo (${categorie})`
    );
  }

  return donnees.results ?? [];
}

async function importerChansons() {
  const clientId = process.env.JAMENDO_CLIENT_ID;

  if (!clientId) {
    throw new Error('JAMENDO_CLIENT_ID manquant dans .env');
  }

  let totalTraitees = 0;
  let totalIgnorees = 0;

  for (const categorie of CATEGORIES) {
    console.log(`\n--- Categorie : ${categorie} ---`);

    const chansons = await recupererChansonsParCategorie(clientId, categorie);
    console.log(`${chansons.length} chansons recues pour "${categorie}".`);

    let importeesCat = 0;
    let ignoreesCat = 0;

    for (const chanson of chansons) {
      if (
        !chanson.id ||
        !chanson.artist_id ||
        !chanson.artist_name ||
        !chanson.name ||
        !chanson.audio
      ) {
        ignoreesCat++;
        continue;
      }

      const connexion = await pool.getConnection();

      try {
        await connexion.beginTransaction();

        await connexion.execute(
          `INSERT INTO artists
            (external_id, source, name, image_uri)
           VALUES (?, 'JAMENDO', ?, NULL)
           ON DUPLICATE KEY UPDATE
            name = VALUES(name)`,
          [String(chanson.artist_id), chanson.artist_name]
        );

        const [artistes] = await connexion.execute(
          `SELECT id
           FROM artists
           WHERE source = 'JAMENDO'
             AND external_id = ?`,
          [String(chanson.artist_id)]
        );

        const artistId = artistes[0].id;

        await connexion.execute(
          `INSERT INTO songs
            (external_id, source, artist_id, category,
             title, duration, cover_uri,
             audio_url, release_date)
           VALUES
            (?, 'JAMENDO', ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
            artist_id = VALUES(artist_id),
            category = COALESCE(VALUES(category), category),
            title = VALUES(title),
            duration = VALUES(duration),
            cover_uri = VALUES(cover_uri),
            audio_url = VALUES(audio_url),
            release_date = VALUES(release_date)`,
          [
            String(chanson.id),
            artistId,
            categorie,
            chanson.name,
            chanson.duration ?? null,
            chanson.image || null,
            chanson.audio,
            chanson.releasedate || null,
          ]
        );

        await connexion.commit();
        importeesCat++;
      } catch (erreur) {
        await connexion.rollback();
        console.error(
          `Erreur import chanson ${chanson.id} (${categorie}):`,
          erreur.message
        );
        ignoreesCat++;
      } finally {
        connexion.release();
      }
    }

    totalTraitees += importeesCat;
    totalIgnorees += ignoreesCat;
    console.log(
      `Categorie "${categorie}" : ${importeesCat} importees, ${ignoreesCat} ignorees.`
    );
  }

  console.log('\nImportation terminee !');
  console.log(`Total chansons traitees : ${totalTraitees}`);
  console.log(`Total chansons ignorees : ${totalIgnorees}`);
}

try {
  await importerChansons();
} catch (erreur) {
  console.error('Importation echouee :', erreur.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}