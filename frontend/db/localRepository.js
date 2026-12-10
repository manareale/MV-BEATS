/*
 * MV Beats - Repository SQLite local
 *
 * Architecture Offline First
 * Compatible avec le schema SQLite V2.
 */

import { initialiserDatabase } from './database';

import {
  SYNC_STATUS,
  ENTITY_TYPES,
  OPERATION_TYPES,
} from './schema';

// ==========================================
// 1. FONCTIONS UTILITAIRES
// ==========================================

function genererId() {
  return `local-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

function maintenant() {
  return new Date().toISOString();
}

function texte(value, fallback = '') {
  return typeof value === 'string'
    ? value.trim()
    : fallback;
}

function texteNullable(value) {
  return texte(value) || null;
}

function validerId(value, label = 'Identifiant') {
  if (
    typeof value !== 'string' &&
    typeof value !== 'number'
  ) {
    throw new Error(`${label} invalide.`);
  }

  const id = String(value).trim();

  if (!id) {
    throw new Error(`${label} invalide.`);
  }

  return id;
}

function validerIdServeur(value) {
  const id = Number(value);

  if (
    !Number.isSafeInteger(id) ||
    id <= 0
  ) {
    throw new Error(
      'Identifiant serveur invalide.'
    );
  }

  return id;
}

function validerProfil(profileId) {
  return String(
    validerIdServeur(profileId)
  );
}

function validerNom(nom) {
  const value = texte(nom);

  if (!value) {
    throw new Error(
      'Le nom est obligatoire.'
    );
  }

  if (value.length > 150) {
    throw new Error(
      'Le nom ne doit pas dépasser 150 caractères.'
    );
  }

  return value;
}

function nombrePositif(value, fallback = 0) {
  if (value == null || value === '') {
    return fallback;
  }

  const number = Number(value);

  return Number.isFinite(number) &&
    number >= 0
    ? Math.floor(number)
    : fallback;
}

function estActif(value) {
  return ![
    false,
    0,
    '0',
    'false',
  ].includes(value);
}

// ==========================================
// 2. TRANSACTIONS LOCALES
// ==========================================

// Serialiser les ecritures effectuees
// par ce repository.

let fileEcritures = Promise.resolve();

function transactionLocale(callback) {
  const operation = fileEcritures.then(
    async () => {
      const db = await initialiserDatabase();

      let resultat;

      await db.withExclusiveTransactionAsync(
        async (tx) => {
          resultat = await callback(tx);
        }
      );

      return resultat;
    }
  );

  // Une erreur ne doit pas bloquer
  // les prochaines operations.

  fileEcritures = operation.catch(
    () => undefined
  );

  return operation;
}

// ==========================================
// 3. OPERATIONS DE SYNCHRONISATION
// ==========================================

async function ajouterOperation(
  db,
  profileId,
  type,
  entityId,
  operation,
  donnees
) {
  const operationId = genererId();

  await db.runAsync(
    `INSERT INTO sync_operations (
      operation_id,
      profile_id,
      entity_type,
      entity_local_id,
      operation,
      payload,
      attempts,
      created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      operationId,
      validerProfil(profileId),
      type,
      String(entityId),
      operation,
      JSON.stringify(donnees),
      maintenant(),
    ]
  );

  return operationId;
}

// ==========================================
// 4. NORMALISATION DES CHANSONS
// ==========================================

function normaliserChanson(chanson) {
  if (
    !chanson ||
    typeof chanson !== 'object'
  ) {
    throw new Error(
      'Chanson invalide.'
    );
  }

  const id = validerIdServeur(
    chanson.id
  );

  const title = texte(chanson.title);

  if (!title) {
    throw new Error(
      'Le titre de la chanson est obligatoire.'
    );
  }

  const externalId =
    chanson.externalId ??
    chanson.external_id ??
    null;

  const artistId =
    chanson.artistId ??
    chanson.artist_id ??
    null;

  return {
    id: String(id),

    external_id:
      externalId == null
        ? null
        : String(externalId),

    source:
      texte(chanson.source) ||
      'UNKNOWN',

    title,

    artist_id:
      artistId == null
        ? null
        : String(artistId),

    artist_name:
      texte(chanson.artist) ||
      texte(chanson.artistName) ||
      texte(chanson.artist_name) ||
      'Artiste inconnu',

    album_name:
      texteNullable(
        chanson.albumName ??
        chanson.album_name ??
        chanson.album
      ),

    category:
      texteNullable(
        chanson.category
      )?.toLowerCase() ?? null,

    cover_uri:
      texteNullable(chanson.coverUri) ||
      texteNullable(chanson.cover_uri) ||
      texteNullable(chanson.cover) ||
      texteNullable(chanson.image),

    audio_url:
      texteNullable(chanson.audioUrl) ||
      texteNullable(chanson.audio_url),

    duration:
      nombrePositif(
        chanson.duration
      ),

    release_date:
      texteNullable(
        chanson.releaseDate ??
        chanson.release_date
      ),

    is_active:
      estActif(
        chanson.isActive ??
        chanson.is_active ??
        true
      ) ? 1 : 0,

    created_at:
      texteNullable(
        chanson.createdAt ??
        chanson.created_at
      ),

    updated_at: maintenant(),
  };
}

// ==========================================
// 5. ENREGISTRER UNE CHANSON
// ==========================================

async function enregistrerChansonInterne(
  db,
  chanson
) {
  const s = normaliserChanson(chanson);

  await db.runAsync(
    `INSERT INTO local_songs (
      id,
      external_id,
      source,
      title,
      artist_id,
      artist_name,
      album_name,
      category,
      cover_uri,
      audio_url,
      duration,
      release_date,
      is_active,
      created_at,
      updated_at
    )
    VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      external_id = COALESCE(
        excluded.external_id,
        local_songs.external_id
      ),
      source = CASE
        WHEN excluded.source = 'UNKNOWN'
        THEN local_songs.source
        ELSE excluded.source
      END,
      title = excluded.title,
      artist_id = COALESCE(
        excluded.artist_id,
        local_songs.artist_id
      ),
      artist_name = CASE
        WHEN excluded.artist_name = 'Artiste inconnu'
        THEN local_songs.artist_name
        ELSE excluded.artist_name
      END,
      album_name = COALESCE(
        excluded.album_name,
        local_songs.album_name
      ),
      category = COALESCE(
        excluded.category,
        local_songs.category
      ),
      cover_uri = COALESCE(
        excluded.cover_uri,
        local_songs.cover_uri
      ),
      audio_url = COALESCE(
        excluded.audio_url,
        local_songs.audio_url
      ),
      duration = CASE
        WHEN excluded.duration = 0
        THEN local_songs.duration
        ELSE excluded.duration
      END,
      release_date = COALESCE(
        excluded.release_date,
        local_songs.release_date
      ),
      is_active = excluded.is_active,
      created_at = COALESCE(
        excluded.created_at,
        local_songs.created_at
      ),
      updated_at = excluded.updated_at`,
    [
      s.id,
      s.external_id,
      s.source,
      s.title,
      s.artist_id,
      s.artist_name,
      s.album_name,
      s.category,
      s.cover_uri,
      s.audio_url,
      s.duration,
      s.release_date,
      s.is_active,
      s.created_at,
      s.updated_at,
    ]
  );

  return s.id;
}

export async function enregistrerChanson(
  chanson
) {
  return transactionLocale(
    (tx) =>
      enregistrerChansonInterne(
        tx,
        chanson
      )
  );
}

// ==========================================
// 6. ENREGISTRER LE CATALOGUE COMPLET
// ==========================================

export async function enregistrerChansons(
  chansons,
  { catalogueComplet = false } = {}
) {
  if (!Array.isArray(chansons)) {
    throw new Error(
      'Catalogue musical invalide.'
    );
  }

  return transactionLocale(async (tx) => {
    // Uniquement pour une reponse complete
    // et valide de GET /songs.
    //
    // Les anciennes chansons sont desactivees
    // plutot que supprimees afin de conserver
    // les relations avec les playlists.

    if (catalogueComplet) {
      await tx.runAsync(
        `UPDATE local_songs
         SET is_active = 0`
      );
    }

    for (const chanson of chansons) {
      await enregistrerChansonInterne(
        tx,
        chanson
      );
    }

    return chansons.length;
  });
}

// ==========================================
// 7. CONSULTER LE CATALOGUE LOCAL
// ==========================================

export async function listerChansons({
  inclureInactives = false,
} = {}) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT *
     FROM local_songs
     ${
       inclureInactives
         ? ''
         : 'WHERE is_active = 1'
     }
     ORDER BY title COLLATE NOCASE`
  );
}

export async function chercherChanson(
  chansonId
) {
  const db = await initialiserDatabase();

  return db.getFirstAsync(
    `SELECT *
     FROM local_songs
     WHERE id = ?`,
    [
      validerId(chansonId),
    ]
  );
}

export async function rechercherChansons(
  recherche = ''
) {
  const db = await initialiserDatabase();

  const pattern = `%${texte(recherche)}%`;

  return db.getAllAsync(
    `SELECT *
     FROM local_songs
     WHERE is_active = 1
       AND (
         title LIKE ?
         OR artist_name LIKE ?
         OR album_name LIKE ?
       )
     ORDER BY title COLLATE NOCASE`,
    [
      pattern,
      pattern,
      pattern,
    ]
  );
}

export async function listerChansonsParArtiste(
  artistId
) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT *
     FROM local_songs
     WHERE artist_id = ?
       AND is_active = 1
     ORDER BY title COLLATE NOCASE`,
    [
      validerId(artistId),
    ]
  );
}

export async function listerChansonsParCategorie(
  category
) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT *
     FROM local_songs
     WHERE category = ?
       AND is_active = 1
     ORDER BY title COLLATE NOCASE`,
    [
      texte(category).toLowerCase(),
    ]
  );
}

// ==========================================
// 8. ARTISTES
// ==========================================

async function enregistrerArtisteInterne(
  db,
  artiste
) {
  const id = String(
    validerIdServeur(artiste.id)
  );

  const name = texte(artiste.name);

  if (!name) {
    throw new Error(
      'Nom de l’artiste obligatoire.'
    );
  }

  const externalId =
    artiste.externalId ??
    artiste.external_id ??
    null;

  await db.runAsync(
    `INSERT INTO local_artists (
      id,
      external_id,
      source,
      name,
      image_uri,
      website,
      join_date,
      short_url,
      share_url,
      song_count,
      created_at,
      updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      external_id = excluded.external_id,
      source = excluded.source,
      name = excluded.name,
      image_uri = excluded.image_uri,
      website = excluded.website,
      join_date = excluded.join_date,
      short_url = excluded.short_url,
      share_url = excluded.share_url,
      song_count = excluded.song_count,
      created_at = COALESCE(
        excluded.created_at,
        local_artists.created_at
      ),
      updated_at = excluded.updated_at`,
    [
      id,

      externalId == null
        ? null
        : String(externalId),

      texteNullable(artiste.source),

      name,

      texteNullable(
        artiste.image ??
        artiste.imageUri ??
        artiste.image_uri
      ),

      texteNullable(artiste.website),

      texteNullable(
        artiste.joinDate ??
        artiste.joindate ??
        artiste.join_date
      ),

      texteNullable(
        artiste.shortUrl ??
        artiste.shorturl ??
        artiste.short_url
      ),

      texteNullable(
        artiste.shareUrl ??
        artiste.shareurl ??
        artiste.share_url
      ),

      nombrePositif(
        artiste.songCount ??
        artiste.songsCount ??
        artiste.song_count,
        null
      ),

      texteNullable(
        artiste.createdAt ??
        artiste.created_at
      ),

      maintenant(),
    ]
  );

  return id;
}

export async function enregistrerArtiste(
  artiste
) {
  return transactionLocale(
    (tx) =>
      enregistrerArtisteInterne(
        tx,
        artiste
      )
  );
}

export async function enregistrerArtistes(
  artistes
) {
  if (!Array.isArray(artistes)) {
    throw new Error(
      'Liste des artistes invalide.'
    );
  }

  return transactionLocale(async (tx) => {
    for (const artiste of artistes) {
      await enregistrerArtisteInterne(
        tx,
        artiste
      );
    }

    return artistes.length;
  });
}

export async function listerArtistes() {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT *
     FROM local_artists
     ORDER BY name COLLATE NOCASE`
  );
}

export async function chercherArtiste(
  artistId
) {
  const db = await initialiserDatabase();

  return db.getFirstAsync(
    `SELECT *
     FROM local_artists
     WHERE id = ?`,
    [
      validerId(artistId),
    ]
  );
}

// ==========================================
// 9. VERIFIER UNE PLAYLIST
// ==========================================

async function obtenirPlaylistInterne(
  db,
  profileId,
  playlistId
) {
  const playlist = await db.getFirstAsync(
    `SELECT *
     FROM local_playlists
     WHERE local_id = ?
       AND profile_id = ?
       AND is_deleted = 0`,
    [
      validerId(playlistId),
      validerProfil(profileId),
    ]
  );

  if (!playlist) {
    throw new Error(
      'Playlist introuvable.'
    );
  }

  return playlist;
}

async function actualiserDatePlaylist(
  db,
  profileId,
  playlistId
) {
  await db.runAsync(
    `UPDATE local_playlists
     SET updated_at = ?
     WHERE local_id = ?
       AND profile_id = ?
       AND is_deleted = 0`,
    [
      maintenant(),
      String(playlistId),
      validerProfil(profileId),
    ]
  );
}

// ==========================================
// 10. CREER UNE PLAYLIST
// ==========================================

export async function creerPlaylist(
  profileId,
  nom,
  description = '',
  coverUri = null
) {
  const profil = validerProfil(profileId);
  const name = validerNom(nom);
  const localId = genererId();
  const date = maintenant();

  return transactionLocale(async (tx) => {
    await tx.runAsync(
      `INSERT INTO local_playlists (
        local_id,
        server_id,
        profile_id,
        name,
        description,
        cover_uri,
        is_deleted,
        sync_status,
        created_at,
        updated_at
      )
      VALUES (
        ?, NULL, ?, ?, ?, ?, 0, ?, ?, ?
      )`,
      [
        localId,
        profil,
        name,
        texte(description),
        texteNullable(coverUri),
        SYNC_STATUS.PENDING,
        date,
        date,
      ]
    );

    await ajouterOperation(
      tx,
      profil,
      ENTITY_TYPES.PLAYLIST,
      localId,
      OPERATION_TYPES.CREATE,
      {
        local_id: localId,
        name,
        description: texte(description),
        cover_uri: texteNullable(coverUri),
      }
    );

    return localId;
  });
}

// ==========================================
// 11. LISTER LES PLAYLISTS
// ==========================================

export async function listerPlaylists(
  profileId
) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT
       p.*,
       (
         SELECT COUNT(*)
         FROM local_playlist_songs ps
         WHERE ps.playlist_local_id = p.local_id
           AND ps.is_deleted = 0
       ) AS song_count
     FROM local_playlists p
     WHERE p.profile_id = ?
       AND p.is_deleted = 0
     ORDER BY p.updated_at DESC`,
    [
      validerProfil(profileId),
    ]
  );
}

export async function chercherPlaylist(
  profileId,
  playlistId
) {
  const db = await initialiserDatabase();

  return db.getFirstAsync(
    `SELECT *
     FROM local_playlists
     WHERE local_id = ?
       AND profile_id = ?
       AND is_deleted = 0`,
    [
      validerId(playlistId),
      validerProfil(profileId),
    ]
  );
}

// ==========================================
// 12. MODIFIER UNE PLAYLIST
// ==========================================

export async function modifierPlaylist(
  profileId,
  localId,
  nouveauNom,
  description = undefined,
  coverUri = undefined
) {
  const profil = validerProfil(profileId);
  const name = validerNom(nouveauNom);

  return transactionLocale(async (tx) => {
    const playlist =
      await obtenirPlaylistInterne(
        tx,
        profil,
        localId
      );

    const nextDescription =
      description === undefined
        ? playlist.description
        : texte(description);

    const nextCover =
      coverUri === undefined
        ? playlist.cover_uri
        : texteNullable(coverUri);

    if (
      playlist.name === name &&
      playlist.description === nextDescription &&
      playlist.cover_uri === nextCover
    ) {
      return true;
    }

    await tx.runAsync(
      `UPDATE local_playlists
       SET name = ?,
           description = ?,
           cover_uri = ?,
           sync_status = ?,
           updated_at = ?
       WHERE local_id = ?
         AND profile_id = ?
         AND is_deleted = 0`,
      [
        name,
        nextDescription,
        nextCover,
        SYNC_STATUS.PENDING,
        maintenant(),
        String(localId),
        profil,
      ]
    );

    await ajouterOperation(
      tx,
      profil,
      ENTITY_TYPES.PLAYLIST,
      localId,
      OPERATION_TYPES.UPDATE,
      {
        name,
        description: nextDescription,
        cover_uri: nextCover,
      }
    );

    return true;
  });
}

export async function renommerPlaylist(
  profileId,
  localId,
  nouveauNom
) {
  return modifierPlaylist(
    profileId,
    localId,
    nouveauNom
  );
}

// ==========================================
// 13. SUPPRIMER UNE PLAYLIST
// ==========================================

export async function supprimerPlaylist(
  profileId,
  localId
) {
  const profil = validerProfil(profileId);

  return transactionLocale(async (tx) => {
    await obtenirPlaylistInterne(
      tx,
      profil,
      localId
    );

    const date = maintenant();

    await tx.runAsync(
      `UPDATE local_playlists
       SET is_deleted = 1,
           sync_status = ?,
           updated_at = ?
       WHERE local_id = ?
         AND profile_id = ?`,
      [
        SYNC_STATUS.PENDING,
        date,
        String(localId),
        profil,
      ]
    );

    // Conserver les associations pour
    // permettre la synchronisation.

    await ajouterOperation(
      tx,
      profil,
      ENTITY_TYPES.PLAYLIST,
      localId,
      OPERATION_TYPES.DELETE,
      {
        local_id: String(localId),
      }
    );

    return true;
  });
}

// ==========================================
// 14. VERIFIER UNE CHANSON LOCALE
// ==========================================

async function obtenirChansonInterne(
  db,
  chansonId
) {
  const chanson = await db.getFirstAsync(
    `SELECT *
     FROM local_songs
     WHERE id = ?`,
    [
      String(chansonId),
    ]
  );

  if (!chanson) {
    throw new Error(
      'Chanson introuvable localement.'
    );
  }

  return chanson;
}

async function preparerChanson(
  db,
  chansonOuId
) {
  if (
    chansonOuId &&
    typeof chansonOuId === 'object'
  ) {
    const id = String(
      validerIdServeur(chansonOuId.id)
    );

    const existante = await db.getFirstAsync(
      `SELECT *
       FROM local_songs
       WHERE id = ?`,
      [id]
    );

    if (!existante) {
      await enregistrerChansonInterne(
        db,
        chansonOuId
      );
    }

    return id;
  }

  const id = String(
    validerIdServeur(chansonOuId)
  );

  await obtenirChansonInterne(db, id);

  return id;
}

// ==========================================
// 15. AJOUTER UN FAVORI
// ==========================================

export async function ajouterFavori(
  profileId,
  chansonOuId
) {
  const profil = validerProfil(profileId);

  return transactionLocale(async (tx) => {
    const chansonId =
      await preparerChanson(
        tx,
        chansonOuId
      );

    const chanson =
      await obtenirChansonInterne(
        tx,
        chansonId
      );

    if (!chanson.is_active) {
      throw new Error(
        'Cette chanson est indisponible.'
      );
    }

    const favori = await tx.getFirstAsync(
      `SELECT is_deleted
       FROM local_favorites
       WHERE profile_id = ?
         AND song_id = ?`,
      [
        profil,
        chansonId,
      ]
    );

    // Eviter les doublons et les operations
    // de synchronisation inutiles.

    if (favori?.is_deleted === 0) {
      return true;
    }

    const date = maintenant();

    await tx.runAsync(
      `INSERT INTO local_favorites (
        profile_id,
        song_id,
        is_deleted,
        sync_status,
        added_at,
        updated_at
      )
      VALUES (?, ?, 0, ?, ?, ?)
      ON CONFLICT(profile_id, song_id)
      DO UPDATE SET
        is_deleted = 0,
        sync_status = excluded.sync_status,
        added_at = excluded.added_at,
        updated_at = excluded.updated_at`,
      [
        profil,
        chansonId,
        SYNC_STATUS.PENDING,
        date,
        date,
      ]
    );

    await ajouterOperation(
      tx,
      profil,
      ENTITY_TYPES.FAVORITE,
      chansonId,
      OPERATION_TYPES.CREATE,
      {
        song_id: chansonId,
      }
    );

    return true;
  });
}

// ==========================================
// 16. RETIRER UN FAVORI
// ==========================================

export async function retirerFavori(
  profileId,
  chansonId
) {
  const profil = validerProfil(profileId);

  const id = String(
    validerIdServeur(chansonId)
  );

  return transactionLocale(async (tx) => {
    const resultat = await tx.runAsync(
      `UPDATE local_favorites
       SET is_deleted = 1,
           sync_status = ?,
           updated_at = ?
       WHERE profile_id = ?
         AND song_id = ?
         AND is_deleted = 0`,
      [
        SYNC_STATUS.PENDING,
        maintenant(),
        profil,
        id,
      ]
    );

    if (resultat.changes === 0) {
      return true;
    }

    await ajouterOperation(
      tx,
      profil,
      ENTITY_TYPES.FAVORITE,
      id,
      OPERATION_TYPES.DELETE,
      {
        song_id: id,
      }
    );

    return true;
  });
}

// ==========================================
// 17. CONSULTER LES FAVORIS
// ==========================================

export async function listerFavoris(
  profileId
) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT
       s.*,
       f.added_at AS favorite_added_at,
       f.updated_at AS favorite_updated_at,
       f.sync_status AS favorite_sync_status
     FROM local_songs s
     JOIN local_favorites f
       ON f.song_id = s.id
     WHERE f.profile_id = ?
       AND f.is_deleted = 0
     ORDER BY
       f.added_at DESC,
       s.title COLLATE NOCASE`,
    [
      validerProfil(profileId),
    ]
  );
}

export async function estFavori(
  profileId,
  chansonId
) {
  const db = await initialiserDatabase();

  const resultat = await db.getFirstAsync(
    `SELECT song_id
     FROM local_favorites
     WHERE profile_id = ?
       AND song_id = ?
       AND is_deleted = 0`,
    [
      validerProfil(profileId),
      validerId(chansonId),
    ]
  );

  return Boolean(resultat);
}

// ==========================================
// 18. AJOUTER UNE CHANSON A UNE PLAYLIST
// ==========================================

export async function ajouterChansonPlaylist(
  profileId,
  playlistId,
  chansonOuId
) {
  const profil = validerProfil(profileId);
  const localId = validerId(playlistId);

  return transactionLocale(async (tx) => {
    await obtenirPlaylistInterne(
      tx,
      profil,
      localId
    );

    const chansonId =
      await preparerChanson(
        tx,
        chansonOuId
      );

    const chanson =
      await obtenirChansonInterne(
        tx,
        chansonId
      );

    if (!chanson.is_active) {
      throw new Error(
        'Cette chanson est indisponible.'
      );
    }

    const association =
      await tx.getFirstAsync(
        `SELECT is_deleted
         FROM local_playlist_songs
         WHERE playlist_local_id = ?
           AND song_id = ?`,
        [
          localId,
          chansonId,
        ]
      );

    if (association?.is_deleted === 0) {
      return true;
    }

    // Ajouter la chanson a la fin
    // de la playlist.

    const resultat =
      await tx.getFirstAsync(
        `SELECT
           COALESCE(MAX(position), -1) + 1
             AS next_position
         FROM local_playlist_songs
         WHERE playlist_local_id = ?
           AND is_deleted = 0`,
        [
          localId,
        ]
      );

    const position =
      nombrePositif(
        resultat?.next_position
      );

    const date = maintenant();

    await tx.runAsync(
      `INSERT INTO local_playlist_songs (
        playlist_local_id,
        song_id,
        position,
        is_deleted,
        sync_status,
        added_at,
        updated_at
      )
      VALUES (?, ?, ?, 0, ?, ?, ?)
      ON CONFLICT(playlist_local_id, song_id)
      DO UPDATE SET
        position = excluded.position,
        is_deleted = 0,
        sync_status = excluded.sync_status,
        added_at = excluded.added_at,
        updated_at = excluded.updated_at`,
      [
        localId,
        chansonId,
        position,
        SYNC_STATUS.PENDING,
        date,
        date,
      ]
    );

    await actualiserDatePlaylist(
      tx,
      profil,
      localId
    );

    await ajouterOperation(
      tx,
      profil,
      ENTITY_TYPES.PLAYLIST_SONG,
      localId,
      OPERATION_TYPES.CREATE,
      {
        playlist_local_id: localId,
        song_id: chansonId,
        position,
      }
    );

    return true;
  });
}

// ==========================================
// 19. RETIRER UNE CHANSON D'UNE PLAYLIST
// ==========================================

export async function retirerChansonPlaylist(
  profileId,
  playlistId,
  chansonId
) {
  const profil = validerProfil(profileId);
  const localId = validerId(playlistId);
  const id = validerId(chansonId);

  return transactionLocale(async (tx) => {
    await obtenirPlaylistInterne(
      tx,
      profil,
      localId
    );

    const resultat = await tx.runAsync(
      `UPDATE local_playlist_songs
       SET is_deleted = 1,
           sync_status = ?,
           updated_at = ?
       WHERE playlist_local_id = ?
         AND song_id = ?
         AND is_deleted = 0`,
      [
        SYNC_STATUS.PENDING,
        maintenant(),
        localId,
        id,
      ]
    );

    if (resultat.changes === 0) {
      return true;
    }

    await actualiserDatePlaylist(
      tx,
      profil,
      localId
    );

    await ajouterOperation(
      tx,
      profil,
      ENTITY_TYPES.PLAYLIST_SONG,
      localId,
      OPERATION_TYPES.DELETE,
      {
        playlist_local_id: localId,
        song_id: id,
      }
    );

    return true;
  });
}

// ==========================================
// 20. LISTER LES CHANSONS D'UNE PLAYLIST
// ==========================================

export async function listerChansonsPlaylist(
  profileId,
  playlistId
) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT
       s.*,
       ps.position,
       ps.added_at AS playlist_added_at,
       ps.updated_at AS playlist_song_updated_at,
       ps.sync_status AS playlist_song_sync_status
     FROM local_songs s
     JOIN local_playlist_songs ps
       ON ps.song_id = s.id
     JOIN local_playlists p
       ON p.local_id = ps.playlist_local_id
     WHERE p.local_id = ?
       AND p.profile_id = ?
       AND p.is_deleted = 0
       AND ps.is_deleted = 0
     ORDER BY
       ps.position,
       s.title COLLATE NOCASE`,
    [
      validerId(playlistId),
      validerProfil(profileId),
    ]
  );
}

// ==========================================
// 21. PLAYLISTS AVEC LEURS CHANSONS
// ==========================================

export async function listerPlaylistsCompletes(
  profileId
) {
  const playlists =
    await listerPlaylists(profileId);

  return Promise.all(
    playlists.map(async (playlist) => {
      const songs =
        await listerChansonsPlaylist(
          profileId,
          playlist.local_id
        );

      return {
        ...playlist,
        songs,
        song_count: songs.length,
      };
    })
  );
}

// ==========================================
// 22. HISTORIQUE D'ECOUTE
// ==========================================

export async function enregistrerEcoute(
  profileId,
  chansonOuId,
  durationPlayed = 0
) {
  const profil = validerProfil(profileId);

  return transactionLocale(async (tx) => {
    const chansonId =
      await preparerChanson(
        tx,
        chansonOuId
      );

    const localId = genererId();

    await tx.runAsync(
      `INSERT INTO local_listening_history (
        local_id,
        profile_id,
        song_id,
        listened_at,
        duration_played,
        sync_status
      )
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        localId,
        profil,
        chansonId,
        maintenant(),
        nombrePositif(durationPlayed),
        SYNC_STATUS.PENDING,
      ]
    );

    // L'historique reste local pour le moment.
    // Ne pas ajouter une operation HISTORY
    // non supportee par le backend /sync.

    return localId;
  });
}

export async function modifierDureeEcoute(
  profileId,
  localId,
  durationPlayed
) {
  return transactionLocale(async (tx) => {
    const resultat = await tx.runAsync(
      `UPDATE local_listening_history
       SET duration_played = MAX(
         duration_played,
         ?
       )
       WHERE local_id = ?
         AND profile_id = ?`,
      [
        nombrePositif(durationPlayed),
        validerId(localId),
        validerProfil(profileId),
      ]
    );

    return resultat.changes > 0;
  });
}

export async function listerHistorique(
  profileId
) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT
       s.*,
       h.local_id AS history_id,
       h.listened_at,
       h.duration_played,
       h.sync_status AS history_sync_status
     FROM local_listening_history h
     JOIN local_songs s
       ON s.id = h.song_id
     WHERE h.profile_id = ?
     ORDER BY h.listened_at DESC`,
    [
      validerProfil(profileId),
    ]
  );
}

export async function supprimerEcoute(
  profileId,
  localId
) {
  return transactionLocale(async (tx) => {
    const resultat = await tx.runAsync(
      `DELETE FROM local_listening_history
       WHERE local_id = ?
         AND profile_id = ?`,
      [
        validerId(localId),
        validerProfil(profileId),
      ]
    );

    return resultat.changes > 0;
  });
}

export async function viderHistorique(
  profileId
) {
  return transactionLocale(async (tx) => {
    await tx.runAsync(
      `DELETE FROM local_listening_history
       WHERE profile_id = ?`,
      [
        validerProfil(profileId),
      ]
    );

    return true;
  });
}

// ==========================================
// 23. STATISTIQUES LOCALES
// ==========================================

export async function obtenirStatistiques(
  profileId
) {
  const db = await initialiserDatabase();
  const profil = validerProfil(profileId);

  const resultat = await db.getFirstAsync(
    `SELECT
       (
         SELECT COUNT(*)
         FROM local_playlists
         WHERE profile_id = ?
           AND is_deleted = 0
       ) AS total_playlists,

       (
         SELECT COUNT(*)
         FROM local_favorites
         WHERE profile_id = ?
           AND is_deleted = 0
       ) AS total_favorites,

       (
         SELECT COUNT(*)
         FROM local_playlist_songs ps
         JOIN local_playlists p
           ON p.local_id = ps.playlist_local_id
         WHERE p.profile_id = ?
           AND p.is_deleted = 0
           AND ps.is_deleted = 0
       ) AS total_playlist_songs,

       (
         SELECT COUNT(*)
         FROM local_listening_history
         WHERE profile_id = ?
       ) AS total_listens,

       (
         SELECT COUNT(DISTINCT song_id)
         FROM local_listening_history
         WHERE profile_id = ?
       ) AS unique_songs,

       (
         SELECT COALESCE(
           SUM(duration_played),
           0
         )
         FROM local_listening_history
         WHERE profile_id = ?
       ) AS total_listening_time`,
    [
      profil,
      profil,
      profil,
      profil,
      profil,
      profil,
    ]
  );

  return {
    totalPlaylists:
      Number(resultat?.total_playlists ?? 0),

    totalFavorites:
      Number(resultat?.total_favorites ?? 0),

    totalSongsInPlaylists:
      Number(resultat?.total_playlist_songs ?? 0),

    totalListens:
      Number(resultat?.total_listens ?? 0),

    uniqueSongs:
      Number(resultat?.unique_songs ?? 0),

    totalListeningTime:
      Number(resultat?.total_listening_time ?? 0),
  };
}

// ==========================================
// 24. AJOUTS RECENTS
// ==========================================

export async function listerAjoutsRecents(
  profileId,
  limit = 10
) {
  const db = await initialiserDatabase();
  const profil = validerProfil(profileId);

  const max = Math.min(
    100,
    Math.max(
      1,
      nombrePositif(limit, 10)
    )
  );

  return db.getAllAsync(
    `SELECT *
     FROM (
       SELECT
         s.*,
         'favorite' AS addition_type,
         f.added_at AS added_at,
         NULL AS playlist_id,
         NULL AS playlist_name
       FROM local_favorites f
       JOIN local_songs s
         ON s.id = f.song_id
       WHERE f.profile_id = ?
         AND f.is_deleted = 0
         AND f.added_at IS NOT NULL

       UNION ALL

       SELECT
         s.*,
         'playlist' AS addition_type,
         ps.added_at AS added_at,
         p.local_id AS playlist_id,
         p.name AS playlist_name
       FROM local_playlist_songs ps
       JOIN local_playlists p
         ON p.local_id = ps.playlist_local_id
       JOIN local_songs s
         ON s.id = ps.song_id
       WHERE p.profile_id = ?
         AND p.is_deleted = 0
         AND ps.is_deleted = 0
         AND ps.added_at IS NOT NULL
     )
     ORDER BY added_at DESC
     LIMIT ?`,
    [
      profil,
      profil,
      max,
    ]
  );
}

// ==========================================
// 25. OPERATIONS EN ATTENTE PAR PROFIL
// ==========================================

export async function listerOperationsEnAttente(
  profileId
) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT *
     FROM sync_operations
     WHERE profile_id = ?
     ORDER BY created_at, rowid`,
    [
      validerProfil(profileId),
    ]
  );
}

export async function compterOperationsEnAttente(
  profileId
) {
  const db = await initialiserDatabase();

  const resultat = await db.getFirstAsync(
    `SELECT COUNT(*) AS total
     FROM sync_operations
     WHERE profile_id = ?`,
    [
      validerProfil(profileId),
    ]
  );

  return Number(resultat?.total ?? 0);
}

// ==========================================
// 26. ERREURS DE SYNCHRONISATION
// ==========================================

export async function enregistrerErreurOperation(
  profileId,
  operationId,
  erreur
) {
  const message =
    texte(erreur?.message) ||
    texte(erreur) ||
    'Erreur de synchronisation.';

  return transactionLocale(async (tx) => {
    const resultat = await tx.runAsync(
      `UPDATE sync_operations
       SET attempts = attempts + 1,
           last_attempt_at = ?,
           last_error = ?
       WHERE operation_id = ?
         AND profile_id = ?`,
      [
        maintenant(),
        message.slice(0, 500),
        validerId(operationId),
        validerProfil(profileId),
      ]
    );

    return resultat.changes > 0;
  });
}

// ==========================================
// 27. IDENTIFIANT SERVEUR D'UNE PLAYLIST
// ==========================================

export async function associerPlaylistServeur(
  profileId,
  localId,
  serverId
) {
  const profil = validerProfil(profileId);
  const id = validerId(localId);
  const remoteId = validerIdServeur(serverId);

  return transactionLocale(async (tx) => {
    const playlist = await tx.getFirstAsync(
      `SELECT *
       FROM local_playlists
       WHERE local_id = ?
         AND profile_id = ?`,
      [
        id,
        profil,
      ]
    );

    if (!playlist) {
      throw new Error(
        'Playlist locale introuvable.'
      );
    }

    if (
      playlist.server_id != null &&
      Number(playlist.server_id) !== remoteId
    ) {
      throw new Error(
        'Cette playlist possède déjà un autre identifiant serveur.'
      );
    }

    const doublon = await tx.getFirstAsync(
      `SELECT local_id
       FROM local_playlists
       WHERE profile_id = ?
         AND server_id = ?
         AND local_id <> ?`,
      [
        profil,
        remoteId,
        id,
      ]
    );

    if (doublon) {
      throw new Error(
        'Identifiant serveur déjà associé.'
      );
    }

    await tx.runAsync(
      `UPDATE local_playlists
       SET server_id = ?
       WHERE local_id = ?
         AND profile_id = ?`,
      [
        remoteId,
        id,
        profil,
      ]
    );

    // Ne pas marquer automatiquement SYNCED.
    // D'autres modifications peuvent etre
    // encore en attente pour cette playlist.

    return true;
  });
}

export async function obtenirIdServeurPlaylist(
  profileId,
  localId
) {
  const db = await initialiserDatabase();

  const playlist = await db.getFirstAsync(
    `SELECT server_id
     FROM local_playlists
     WHERE local_id = ?
       AND profile_id = ?`,
    [
      validerId(localId),
      validerProfil(profileId),
    ]
  );

  return playlist?.server_id ?? null;
}

// ==========================================
// 28. METADONNEES DE SYNCHRONISATION
// ==========================================

export async function obtenirMetadonneesSync(
  profileId
) {
  const db = await initialiserDatabase();

  return db.getFirstAsync(
    `SELECT *
     FROM sync_metadata
     WHERE profile_id = ?`,
    [
      validerProfil(profileId),
    ]
  );
}

export async function modifierMetadonneesSync(
  profileId,
  updates = {}
) {
  const profil = validerProfil(profileId);

  return transactionLocale(async (tx) => {
    const current =
      await tx.getFirstAsync(
        `SELECT *
         FROM sync_metadata
         WHERE profile_id = ?`,
        [
          profil,
        ]
      );

    const next = {
      last_sync_at:
        updates.lastSyncAt === undefined
          ? current?.last_sync_at ?? null
          : updates.lastSyncAt,

      last_pull_at:
        updates.lastPullAt === undefined
          ? current?.last_pull_at ?? null
          : updates.lastPullAt,

      last_push_at:
        updates.lastPushAt === undefined
          ? current?.last_push_at ?? null
          : updates.lastPushAt,

      last_error:
        updates.lastError === undefined
          ? current?.last_error ?? null
          : updates.lastError,
    };

    await tx.runAsync(
      `INSERT INTO sync_metadata (
        profile_id,
        last_sync_at,
        last_pull_at,
        last_push_at,
        last_error
      )
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(profile_id)
      DO UPDATE SET
        last_sync_at = excluded.last_sync_at,
        last_pull_at = excluded.last_pull_at,
        last_push_at = excluded.last_push_at,
        last_error = excluded.last_error`,
      [
        profil,
        next.last_sync_at,
        next.last_pull_at,
        next.last_push_at,
        next.last_error,
      ]
    );

    return true;
  });
}

// ==========================================
// 29. SUPPRIMER LES DONNEES LOCALES D'UN COMPTE
// ==========================================


export async function supprimerDonneesCompte(profileIds) {
  if (!Array.isArray(profileIds)) {
    throw new Error('Liste des profils invalide.');
  }

  const profils = [
    ...new Set(
      profileIds.map((id) => validerProfil(id))
    ),
  ];

  if (profils.length === 0) {
    return {
      success: true,
      deletedProfileIds: [],
    };
  }

  return transactionLocale(async (tx) => {

    // Conserver les identifiants des profils supprimés.
    await tx.execAsync(`
      CREATE TABLE IF NOT EXISTS deleted_profiles (
        profile_id TEXT PRIMARY KEY NOT NULL
      );
    `);

    // Protéger les tables contenant des données
    // personnelles contre les anciennes écritures.
    const tables = [
      'local_playlists',
      'local_favorites',
      'local_listening_history',
      'sync_operations',
      'sync_metadata',
    ];

    for (const table of tables) {
      for (const action of ['INSERT', 'UPDATE']) {

        const triggerName =
          `protect_${table}_${action.toLowerCase()}`;

        await tx.execAsync(`
          CREATE TRIGGER IF NOT EXISTS ${triggerName}
          BEFORE ${action} ON ${table}
          FOR EACH ROW
          WHEN EXISTS (
            SELECT 1
            FROM deleted_profiles
            WHERE profile_id = CAST(NEW.profile_id AS TEXT)
          )
          BEGIN
            SELECT RAISE(ABORT, 'PROFILE_DELETED');
          END;
        `);
      }
    }

    for (const profil of profils) {

      // Bloquer définitivement les anciennes écritures.
      await tx.runAsync(
        `INSERT OR IGNORE INTO deleted_profiles
         (profile_id) VALUES (?)`,
        [profil]
      );

      // Supprimer les opérations en attente.
      await tx.runAsync(
        `DELETE FROM sync_operations
         WHERE profile_id = ?`,
        [profil]
      );

      // Supprimer les associations des playlists.
      await tx.runAsync(
        `DELETE FROM local_playlist_songs
         WHERE playlist_local_id IN (
           SELECT local_id
           FROM local_playlists
           WHERE profile_id = ?
         )`,
        [profil]
      );

      // Supprimer les playlists.
      await tx.runAsync(
        `DELETE FROM local_playlists
         WHERE profile_id = ?`,
        [profil]
      );

      // Supprimer les favoris.
      await tx.runAsync(
        `DELETE FROM local_favorites
         WHERE profile_id = ?`,
        [profil]
      );

      // Supprimer l'historique.
      await tx.runAsync(
        `DELETE FROM local_listening_history
         WHERE profile_id = ?`,
        [profil]
      );

      // Supprimer les métadonnées.
      await tx.runAsync(
        `DELETE FROM sync_metadata
         WHERE profile_id = ?`,
        [profil]
      );
    }

    // Vérifier l'intégrité de la base.
    const violations = await tx.getAllAsync(
      'PRAGMA foreign_key_check;'
    );

    if (violations.length > 0) {
      throw new Error(
        'Erreur d’intégrité après la suppression locale.'
      );
    }

    return {
      success: true,
      deletedProfileIds: profils.map(Number),
    };
  });
}

