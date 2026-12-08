
/*
 * MV Beats - Operations SQLite locales
 *
 * Chapitre 10 : CRUD avec expo-sqlite
 * Chapitre 14 : Offline First et synchronisation
 *
 * Les donnees sont enregistrees sur le telephone.
 * Les modifications a envoyer au serveur sont
 * conservees dans sync_operations.
 */

import { initialiserDatabase } from './database';

// Generer un identifiant pour les donnees locales.
function genererId() {
  return `local-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

// Enregistrer une modification en attente.
// Cette fonction doit etre appelee dans une transaction.
async function ajouterOperation(
  db,
  profileId,
  type,
  entityId,
  operation,
  donnees
) {
  await db.runAsync(
    `INSERT INTO sync_operations
      (operation_id, profile_id, entity_type,
       entity_local_id, operation, payload)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      genererId(),
      String(profileId),
      type,
      String(entityId),
      operation,
      JSON.stringify(donnees),
    ]
  );
}

// ======================================
// CHANSONS
// ======================================

// Enregistrer les informations d'une chanson.
export async function enregistrerChanson(chanson) {
  const db = await initialiserDatabase();

  if (chanson.id == null || !chanson.title) {
    throw new Error('Identifiant et titre obligatoires.');
  }

  await db.runAsync(
    `INSERT INTO local_songs
      (id, external_id, source, title,
       artist_name, cover_uri, audio_url, duration)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title,
       artist_name = excluded.artist_name,
       cover_uri = excluded.cover_uri,
       audio_url = excluded.audio_url,
       duration = excluded.duration,
       updated_at = CURRENT_TIMESTAMP`,
    [
      String(chanson.id),
      chanson.external_id == null
        ? null
        : String(chanson.external_id),
      chanson.source ?? 'JAMENDO',
      chanson.title,
      chanson.artist_name ?? 'Artiste inconnu',
      chanson.cover_uri ?? null,
      chanson.audio_url ?? null,
      chanson.duration ?? null,
    ]
  );
}

// Recuperer toutes les chansons enregistrees.
export async function listerChansons() {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    'SELECT * FROM local_songs ORDER BY title'
  );
}

// Rechercher une chanson par identifiant.
export async function chercherChanson(chansonId) {
  const db = await initialiserDatabase();

  return db.getFirstAsync(
    'SELECT * FROM local_songs WHERE id = ?',
    [String(chansonId)]
  );
}

// ======================================
// PLAYLISTS
// ======================================

// Creer une playlist sans avoir besoin du reseau.
export async function creerPlaylist(
  profileId,
  nom,
  description = ''
) {
  const db = await initialiserDatabase();

  if (profileId == null || !nom?.trim()) {
    throw new Error('Profil et nom obligatoires.');
  }

  const localId = genererId();
  const date = new Date().toISOString();

  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      `INSERT INTO local_playlists
        (local_id, profile_id, name,
         description, sync_status, updated_at)
       VALUES (?, ?, ?, ?, 'PENDING', ?)`,
      [
        localId,
        String(profileId),
        nom.trim(),
        description.trim(),
        date,
      ]
    );

    await ajouterOperation(
      tx,
      profileId,
      'playlist',
      localId,
      'CREATE',
      {
        local_id: localId,
        name: nom.trim(),
        description: description.trim(),
      }
    );
  });

  return localId;
}

// Recuperer les playlists d'un profil.
export async function listerPlaylists(profileId) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT *
     FROM local_playlists
     WHERE profile_id = ?
       AND is_deleted = 0
     ORDER BY updated_at DESC`,
    [String(profileId)]
  );
}

// Modifier le nom d'une playlist.
export async function renommerPlaylist(
  profileId,
  localId,
  nouveauNom
) {
  const db = await initialiserDatabase();

  if (!nouveauNom?.trim()) {
    throw new Error('Le nom est obligatoire.');
  }

  const date = new Date().toISOString();

  await db.withExclusiveTransactionAsync(async (tx) => {
    const resultat = await tx.runAsync(
      `UPDATE local_playlists
       SET name = ?, sync_status = 'PENDING',
           updated_at = ?
       WHERE local_id = ?
         AND profile_id = ?
         AND is_deleted = 0`,
      [
        nouveauNom.trim(),
        date,
        localId,
        String(profileId),
      ]
    );

    if (resultat.changes === 0) {
      throw new Error('Playlist introuvable.');
    }

    await ajouterOperation(
      tx,
      profileId,
      'playlist',
      localId,
      'UPDATE',
      { name: nouveauNom.trim() }
    );
  });
}

// Supprimer logiquement une playlist.
export async function supprimerPlaylist(
  profileId,
  localId
) {
  const db = await initialiserDatabase();

  await db.withExclusiveTransactionAsync(async (tx) => {
    const resultat = await tx.runAsync(
      `UPDATE local_playlists
       SET is_deleted = 1,
           sync_status = 'PENDING',
           updated_at = ?
       WHERE local_id = ?
         AND profile_id = ?
         AND is_deleted = 0`,
      [
        new Date().toISOString(),
        localId,
        String(profileId),
      ]
    );

    if (resultat.changes === 0) {
      throw new Error('Playlist introuvable.');
    }

    await ajouterOperation(
      tx,
      profileId,
      'playlist',
      localId,
      'DELETE',
      { local_id: localId }
    );
  });
}

// ======================================
// FAVORIS
// ======================================

// Ajouter une chanson aux favoris.
export async function ajouterFavori(
  profileId,
  chansonId
) {
  const db = await initialiserDatabase();
  const date = new Date().toISOString();

  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      `INSERT INTO local_favorites
        (profile_id, song_id,
         is_deleted, sync_status, updated_at)
       VALUES (?, ?, 0, 'PENDING', ?)
       ON CONFLICT(profile_id, song_id)
       DO UPDATE SET
         is_deleted = 0,
         sync_status = 'PENDING',
         updated_at = excluded.updated_at`,
      [String(profileId), String(chansonId), date]
    );

    await ajouterOperation(
      tx,
      profileId,
      'favorite',
      chansonId,
      'CREATE',
      { song_id: String(chansonId) }
    );
  });
}

// Retirer une chanson des favoris.
export async function retirerFavori(
  profileId,
  chansonId
) {
  const db = await initialiserDatabase();

  await db.withExclusiveTransactionAsync(async (tx) => {
    const resultat = await tx.runAsync(
      `UPDATE local_favorites
       SET is_deleted = 1,
           sync_status = 'PENDING',
           updated_at = ?
       WHERE profile_id = ?
         AND song_id = ?
         AND is_deleted = 0`,
      [
        new Date().toISOString(),
        String(profileId),
        String(chansonId),
      ]
    );

    if (resultat.changes === 0) {
      return;
    }

    await ajouterOperation(
      tx,
      profileId,
      'favorite',
      chansonId,
      'DELETE',
      { song_id: String(chansonId) }
    );
  });
}

// Recuperer les chansons favorites d'un profil.
export async function listerFavoris(profileId) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT s.*
     FROM local_songs s
     JOIN local_favorites f ON f.song_id = s.id
     WHERE f.profile_id = ?
       AND f.is_deleted = 0
     ORDER BY s.title`,
    [String(profileId)]
  );
}

// ======================================
// OPERATIONS EN ATTENTE
// ======================================

// Voir les modifications a synchroniser.
export async function listerOperationsEnAttente() {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT *
     FROM sync_operations
     ORDER BY created_at, rowid`
  );
}


// ======================================
// CHANSONS DANS LES PLAYLISTS
// ======================================

// Ajouter une chanson a une playlist locale.
export async function ajouterChansonPlaylist(
  profileId,
  playlistId,
  chansonId
) {
  const db = await initialiserDatabase();

  await db.withExclusiveTransactionAsync(async (tx) => {
    // Verifier que la playlist appartient au profil.
    const playlist = await tx.getFirstAsync(
      `SELECT local_id
       FROM local_playlists
       WHERE local_id = ?
         AND profile_id = ?
         AND is_deleted = 0`,
      [String(playlistId), String(profileId)]
    );

    if (!playlist) {
      throw new Error('Playlist introuvable.');
    }

    // Verifier que la chanson existe localement.
    const chanson = await tx.getFirstAsync(
      'SELECT id FROM local_songs WHERE id = ?',
      [String(chansonId)]
    );

    if (!chanson) {
      throw new Error('Chanson introuvable.');
    }

    // Eviter de recreer une association deja active.
    const association = await tx.getFirstAsync(
      `SELECT is_deleted
       FROM local_playlist_songs
       WHERE playlist_local_id = ? AND song_id = ?`,
      [String(playlistId), String(chansonId)]
    );

    if (association?.is_deleted === 0) {
      return;
    }

    await tx.runAsync(
      `INSERT INTO local_playlist_songs
        (playlist_local_id, song_id,
         is_deleted, sync_status)
       VALUES (?, ?, 0, 'PENDING')
       ON CONFLICT(playlist_local_id, song_id)
       DO UPDATE SET
         is_deleted = 0,
         sync_status = 'PENDING'`,
      [String(playlistId), String(chansonId)]
    );

    await ajouterOperation(
      tx,
      profileId,
      'playlist_song',
      playlistId,
      'CREATE',
      {
        playlist_local_id: String(playlistId),
        song_id: String(chansonId),
      }
    );
  });
}

// Retirer une chanson d'une playlist locale.
export async function retirerChansonPlaylist(
  profileId,
  playlistId,
  chansonId
) {
  const db = await initialiserDatabase();

  await db.withExclusiveTransactionAsync(async (tx) => {
    const playlist = await tx.getFirstAsync(
      `SELECT local_id
       FROM local_playlists
       WHERE local_id = ?
         AND profile_id = ?
         AND is_deleted = 0`,
      [String(playlistId), String(profileId)]
    );

    if (!playlist) {
      throw new Error('Playlist introuvable.');
    }

    const resultat = await tx.runAsync(
      `UPDATE local_playlist_songs
       SET is_deleted = 1,
           sync_status = 'PENDING'
       WHERE playlist_local_id = ?
         AND song_id = ?
         AND is_deleted = 0`,
      [String(playlistId), String(chansonId)]
    );

    // Rien a synchroniser si la chanson est absente.
    if (resultat.changes === 0) {
      return;
    }

    await ajouterOperation(
      tx,
      profileId,
      'playlist_song',
      playlistId,
      'DELETE',
      {
        playlist_local_id: String(playlistId),
        song_id: String(chansonId),
      }
    );
  });
}

// Recuperer les chansons actives d'une playlist.
export async function listerChansonsPlaylist(
  profileId,
  playlistId
) {
  const db = await initialiserDatabase();

  return db.getAllAsync(
    `SELECT s.*
     FROM local_songs s
     JOIN local_playlist_songs ps
       ON ps.song_id = s.id
     JOIN local_playlists p
       ON p.local_id = ps.playlist_local_id
     WHERE p.local_id = ?
       AND p.profile_id = ?
       AND p.is_deleted = 0
       AND ps.is_deleted = 0
     ORDER BY ps.position, s.title`,
    [String(playlistId), String(profileId)]
  );
}

 // ======================================
 // MODIFIER UNE PLAYLIST SQLITE
 // ======================================

export async function modifierPlaylist(
  profileId,
  localId,
  nouveauNom,
  description = ''
) {
  const db = await initialiserDatabase();

  if (profileId == null || localId == null) {
    throw new Error('Profil ou playlist invalide.');
  }

  const nom = nouveauNom.trim();
  const nouvelleDescription = description.trim();

  if (!nom) {
    throw new Error('Le nom est obligatoire.');
  }

  const date = new Date().toISOString();

  await db.withExclusiveTransactionAsync(async (tx) => {
    const resultat = await tx.runAsync(
      `UPDATE local_playlists
       SET name = ?,
           description = ?,
           sync_status = 'PENDING',
           updated_at = ?
       WHERE local_id = ?
         AND profile_id = ?
         AND is_deleted = 0`,
      [
        nom,
        nouvelleDescription,
        date,
        String(localId),
        String(profileId),
      ]
    );

    if (resultat.changes === 0) {
      throw new Error('Playlist introuvable.');
    }

    await ajouterOperation(
      tx,
      profileId,
      'playlist',
      localId,
      'UPDATE',
      {
        name: nom,
        description: nouvelleDescription,
      }
    );
  });
}
