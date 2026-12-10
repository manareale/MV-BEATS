
import { initialiserDatabase } from '../db/database';

import {
  listerOperationsEnAttente,
  compterOperationsEnAttente,
  modifierMetadonneesSync,
} from '../db/localRepository';

import {
  pushSyncOperations,
  pullSyncChanges,
  SYNC_TYPES,
} from './sync.api';

import { fetchSongs } from './songs.api';

// ==========================================
// 1. CONTROLE DES SYNCHRONISATIONS
// ==========================================

const synchronisations = new Set();
const profilsSuspendus = new Set();
const finsSynchronisations = new Map();

function idServeur(value) {
  if (!/^[1-9]\d*$/.test(String(value ?? ''))) {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) ? id : null;
}

export function estSynchronisationSuspendue(profileId) {
  return profilsSuspendus.has(idServeur(profileId));
}

export async function suspendreSynchronisations(profileIds) {
  if (!Array.isArray(profileIds)) {
    throw new Error('Liste des profils invalide.');
  }

  const profils = [
    ...new Set(profileIds.map(idServeur)),
  ];

  if (profils.includes(null)) {
    throw new Error('Identifiant de profil invalide.');
  }

  // Bloquer immédiatement les nouvelles synchronisations.
  for (const profil of profils) {
    profilsSuspendus.add(profil);
  }

  // Attendre les synchronisations déjà lancées.
  await Promise.all(
    profils.map((profil) =>
      finsSynchronisations.get(profil)
      ?? Promise.resolve()
    )
  );
}

export function reprendreSynchronisations(profileIds) {
  for (const id of profileIds) {
    profilsSuspendus.delete(idServeur(id));
  }
}

// ==========================================
// 2. FONCTIONS UTILITAIRES
// ==========================================

function supprime(value) {
  return value === true || value === 1 || value === '1';
}

function lirePayload(operation) {
  const payload = JSON.parse(operation.payload || '{}');

  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    throw new Error('Payload de synchronisation invalide.');
  }

  return payload;
}

async function obtenirPlaylist(profileId, localId) {
  const db = await initialiserDatabase();

  return db.getFirstAsync(
    `SELECT *
     FROM local_playlists
     WHERE profile_id = ? AND local_id = ?`,
    [String(profileId), String(localId)]
  );
}

// ==========================================
// 3. CONVERTIR LES OPERATIONS LOCALES
// ==========================================

async function convertirOperation(profileId, operation) {
  const payload = lirePayload(operation);
  const id = operation.operation_id;
  const entity = operation.entity_type;
  const action = operation.operation;

  if (entity === 'history') {
    return null;
  }

  // FAVORIS
  if (entity === 'favorite') {
    const songId = idServeur(
      payload.song_id ?? operation.entity_local_id
    );

    if (!songId) return null;

    const type =
      action === 'CREATE'
        ? SYNC_TYPES.FAVORITE_ADD
        : action === 'DELETE'
          ? SYNC_TYPES.FAVORITE_REMOVE
          : null;

    if (!type) {
      throw new Error(`Action favorite invalide : ${action}`);
    }

    return {
      operationId: id,
      type,
      payload: { songId },
    };
  }

  // PLAYLISTS
  if (entity === 'playlist') {
    const localId = String(
      payload.local_id ?? operation.entity_local_id
    );

    const playlist = await obtenirPlaylist(
      profileId,
      localId
    );

    if (!playlist) {
      throw new Error(
        `Playlist locale introuvable : ${localId}`
      );
    }

    if (action === 'CREATE') {
      return {
        operationId: id,
        type: SYNC_TYPES.PLAYLIST_CREATE,
        payload: {
          name: payload.name ?? playlist.name,
          coverUri:
            payload.cover_uri ??
            playlist.cover_uri ??
            null,
        },
        localId,
      };
    }

    const serverId = idServeur(playlist.server_id);

    if (!serverId) {
      throw new Error(
        `Playlist non associée à MySQL : ${localId}`
      );
    }

    if (action === 'UPDATE') {
      return {
        operationId: id,
        type: SYNC_TYPES.PLAYLIST_UPDATE,
        payload: {
          playlistId: serverId,
          name: payload.name ?? playlist.name,
          coverUri:
            payload.cover_uri === undefined
              ? playlist.cover_uri
              : payload.cover_uri,
        },
        localId,
      };
    }

    if (action === 'DELETE') {
      return {
        operationId: id,
        type: SYNC_TYPES.PLAYLIST_DELETE,
        payload: { playlistId: serverId },
        localId,
      };
    }
  }

  // CHANSONS DES PLAYLISTS
  if (entity === 'playlist_song') {
    const localId = String(
      payload.playlist_local_id ??
      operation.entity_local_id
    );

    const playlist = await obtenirPlaylist(
      profileId,
      localId
    );

    const serverId = idServeur(playlist?.server_id);
    const songId = idServeur(payload.song_id);

    if (!serverId || !songId) {
      throw new Error(
        `Association non synchronisable : ${localId}`
      );
    }

    if (action === 'CREATE') {
      return {
        operationId: id,
        type: SYNC_TYPES.PLAYLIST_SONG_ADD,
        payload: {
          playlistId: serverId,
          songId,
          position: payload.position ?? null,
        },
        localId,
      };
    }

    if (action === 'DELETE') {
      return {
        operationId: id,
        type: SYNC_TYPES.PLAYLIST_SONG_REMOVE,
        payload: {
          playlistId: serverId,
          songId,
        },
        localId,
      };
    }
  }

  throw new Error(
    `Opération non prise en charge : ${entity}/${action}`
  );
}

// ==========================================
// 4. CONFIRMER UNE OPERATION SYNCHRONISEE
// ==========================================

async function confirmerOperation(
  profileId,
  operation,
  convertie,
  resultat
) {
  const db = await initialiserDatabase();

  await db.withExclusiveTransactionAsync(async (tx) => {
    const existante = await tx.getFirstAsync(
      `SELECT operation_id
       FROM sync_operations
       WHERE operation_id = ? AND profile_id = ?`,
      [operation.operation_id, String(profileId)]
    );

    if (!existante) return;

    // Associer une nouvelle playlist à son ID MySQL.
    if (convertie.type === SYNC_TYPES.PLAYLIST_CREATE) {
      const serverId = idServeur(resultat.data?.id);

      if (!serverId) {
        throw new Error(
          'Identifiant MySQL de playlist manquant.'
        );
      }

      const conflit = await tx.getFirstAsync(
        `SELECT local_id
         FROM local_playlists
         WHERE profile_id = ?
           AND server_id = ?
           AND local_id <> ?`,
        [
          String(profileId),
          serverId,
          convertie.localId,
        ]
      );

      if (conflit) {
        throw new Error(
          'Identifiant de playlist MySQL déjà associé.'
        );
      }

      await tx.runAsync(
        `UPDATE local_playlists
         SET server_id = ?
         WHERE profile_id = ? AND local_id = ?
           AND (server_id IS NULL OR server_id = ?)`,
        [
          serverId,
          String(profileId),
          convertie.localId,
          serverId,
        ]
      );
    }

    // Retirer l'opération confirmée de la file locale.
    await tx.runAsync(
      `DELETE FROM sync_operations
       WHERE operation_id = ? AND profile_id = ?`,
      [operation.operation_id, String(profileId)]
    );

    // Mettre à jour le statut des favoris.
    if (operation.entity_type === 'favorite') {
      const songId = String(
        lirePayload(operation).song_id ??
        operation.entity_local_id
      );

      const reste = await tx.getFirstAsync(
        `SELECT COUNT(*) AS total
         FROM sync_operations
         WHERE profile_id = ?
           AND entity_type = 'favorite'
           AND entity_local_id = ?`,
        [String(profileId), songId]
      );

      if (Number(reste?.total) === 0) {
        await tx.runAsync(
          `UPDATE local_favorites
           SET sync_status = 'SYNCED'
           WHERE profile_id = ? AND song_id = ?`,
          [String(profileId), songId]
        );
      }
    }

    // Mettre à jour le statut des playlists.
    if (operation.entity_type === 'playlist') {
      const localId = convertie.localId;

      const reste = await tx.getFirstAsync(
        `SELECT COUNT(*) AS total
         FROM sync_operations
         WHERE profile_id = ?
           AND entity_type = 'playlist'
           AND entity_local_id = ?`,
        [String(profileId), localId]
      );

      if (Number(reste?.total) === 0) {
        await tx.runAsync(
          `UPDATE local_playlists
           SET sync_status = 'SYNCED'
           WHERE profile_id = ? AND local_id = ?`,
          [String(profileId), localId]
        );
      }
    }

    // Mettre à jour le statut des associations.
    if (operation.entity_type === 'playlist_song') {
      const payload = lirePayload(operation);

      const reste = await tx.getAllAsync(
        `SELECT payload
         FROM sync_operations
         WHERE profile_id = ?
           AND entity_type = 'playlist_song'
           AND entity_local_id = ?`,
        [
          String(profileId),
          convertie.localId,
        ]
      );

      const encoreEnAttente = reste.some((row) =>
        String(JSON.parse(row.payload).song_id) ===
        String(payload.song_id)
      );

      if (!encoreEnAttente) {
        await tx.runAsync(
          `UPDATE local_playlist_songs
           SET sync_status = 'SYNCED'
           WHERE playlist_local_id = ?
             AND song_id = ?`,
          [
            convertie.localId,
            String(payload.song_id),
          ]
        );
      }
    }
  });
}

// ==========================================
// 5. ENVOYER LES MODIFICATIONS AU SERVEUR
// ==========================================

async function envoyerModifications(profileId, token) {
  const operations = await listerOperationsEnAttente(
    profileId
  );

  const bilan = {
    envoyees: 0,
    ignorees: 0,
  };

  for (const operation of operations) {

    // Ne pas envoyer de nouvelles opérations
    // pendant la suppression du compte.
    if (estSynchronisationSuspendue(profileId)) {
      break;
    }

    const convertie = await convertirOperation(
      profileId,
      operation
    );

    if (!convertie) {
      bilan.ignorees += 1;
      continue;
    }

    if (estSynchronisationSuspendue(profileId)) {
      break;
    }

    let resultat;

    try {
      const response = await pushSyncOperations({
        token,
        profileId,
        operations: [convertie],
      });

      resultat = response.results[0];

      if (resultat?.status !== 'OK') {
        throw new Error(
          resultat?.message ??
          `Synchronisation refusée : ${
            resultat?.status ?? 'UNKNOWN'
          }`
        );
      }

      // Terminer la confirmation de l'opération
      // déjà envoyée avant de suspendre la sync.
      await confirmerOperation(
        profileId,
        operation,
        convertie,
        resultat
      );

      bilan.envoyees += 1;

    } catch (error) {
      const db = await initialiserDatabase();

      await db.runAsync(
        `UPDATE sync_operations
         SET attempts = attempts + 1,
             last_attempt_at = ?,
             last_error = ?
         WHERE profile_id = ? AND operation_id = ?`,
        [
          new Date().toISOString(),
          String(error.message).slice(0, 500),
          String(profileId),
          operation.operation_id,
        ]
      );

      throw error;
    }
  }

  return bilan;
}

// ==========================================
// 6. NORMALISER UNE CHANSON
// ==========================================

function normaliserChanson(source) {
  const id = idServeur(source?.id ?? source?.songId);

  if (!id || !source?.title) return null;

  return {
    id: String(id),
    title: source.title,
    artist: source.artist ?? 'Artiste inconnu',
    coverUri: source.coverUri ?? source.image ?? null,
    audioUrl: source.audioUrl ?? null,
    duration: Number(source.duration) || 0,
    externalId: source.externalId ?? null,
  };
}

// ==========================================
// 7. APPLIQUER LES DONNEES DU SERVEUR
// ==========================================

async function appliquerReception(
  profileId,
  donnees,
  catalogue
) {
  const db = await initialiserDatabase();
  const profil = String(profileId);
  const chansons = new Map();

  for (const source of [
    ...catalogue,
    ...donnees.favorites,
  ]) {
    const chanson = normaliserChanson(source);

    if (chanson) {
      chansons.set(chanson.id, chanson);
    }
  }

  const bilan = {
    playlists: 0,
    favoris: 0,
    associations: 0,
  };

  await db.withExclusiveTransactionAsync(async (tx) => {

    // Récupérer les modifications locales en attente.
    const operations = await tx.getAllAsync(
      `SELECT *
       FROM sync_operations
       WHERE profile_id = ?`,
      [profil]
    );

    const playlistsEnAttente = new Set();
    const favorisEnAttente = new Set();
    const associationsEnAttente = new Set();

    for (const operation of operations) {
      const payload = lirePayload(operation);

      if (operation.entity_type === 'playlist') {
        playlistsEnAttente.add(
          String(operation.entity_local_id)
        );
      }

      if (operation.entity_type === 'favorite') {
        favorisEnAttente.add(
          String(
            payload.song_id ??
            operation.entity_local_id
          )
        );
      }

      if (operation.entity_type === 'playlist_song') {
        associationsEnAttente.add(
          `${payload.playlist_local_id}:${payload.song_id}`
        );
      }
    }

    // Enregistrer une chanson nécessaire localement.
    const enregistrerChanson = async (songId) => {
      const chanson = chansons.get(String(songId));

      if (!chanson) return false;

      await tx.runAsync(
        `INSERT INTO local_songs
          (id, title, artist_name, source,
           cover_uri, audio_url, duration, external_id)
         VALUES (?, ?, ?, 'JAMENDO', ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           artist_name = excluded.artist_name,
           cover_uri = COALESCE(
             excluded.cover_uri, local_songs.cover_uri
           ),
           audio_url = COALESCE(
             excluded.audio_url, local_songs.audio_url
           ),
           duration = excluded.duration`,
        [
          chanson.id,
          chanson.title,
          chanson.artist,
          chanson.coverUri,
          chanson.audioUrl,
          chanson.duration,
          chanson.externalId,
        ]
      );

      return true;
    };

    // ==========================================
    // SYNCHRONISER LES PLAYLISTS
    // ==========================================

    const playlistsServeur = new Set();

    for (const playlist of donnees.playlists) {
      const serverId = idServeur(playlist.id);

      if (
        !serverId ||
        supprime(playlist.isDeleted)
      ) {
        continue;
      }

      playlistsServeur.add(serverId);

      const locale = await tx.getFirstAsync(
        `SELECT local_id
         FROM local_playlists
         WHERE profile_id = ? AND server_id = ?`,
        [profil, serverId]
      );

      if (locale) {
        if (!playlistsEnAttente.has(locale.local_id)) {
          await tx.runAsync(
            `UPDATE local_playlists
             SET name = ?, cover_uri = ?,
                 is_deleted = 0, sync_status = 'SYNCED'
             WHERE profile_id = ? AND local_id = ?`,
            [
              playlist.name,
              playlist.coverUri ?? null,
              profil,
              locale.local_id,
            ]
          );
        }

      } else {
        await tx.runAsync(
          `INSERT OR IGNORE INTO local_playlists
            (local_id, server_id, profile_id, name,
             cover_uri, description, is_deleted,
             sync_status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, '', 0, 'SYNCED', ?, ?)`,
          [
            `server-${profil}-${serverId}`,
            serverId,
            profil,
            playlist.name ?? 'Sans titre',
            playlist.coverUri ?? null,
            playlist.createdAt ?? new Date().toISOString(),
            playlist.updatedAt ?? new Date().toISOString(),
          ]
        );
      }

      bilan.playlists += 1;
    }

    // Identifier les playlists supprimées du serveur.
    const locales = await tx.getAllAsync(
      `SELECT local_id, server_id
       FROM local_playlists
       WHERE profile_id = ?
         AND server_id IS NOT NULL
         AND is_deleted = 0`,
      [profil]
    );

    for (const playlist of locales) {
      if (
        !playlistsServeur.has(Number(playlist.server_id)) &&
        !playlistsEnAttente.has(playlist.local_id)
      ) {
        await tx.runAsync(
          `UPDATE local_playlists
           SET is_deleted = 1, sync_status = 'SYNCED'
           WHERE profile_id = ? AND local_id = ?`,
          [profil, playlist.local_id]
        );
      }
    }

    // ==========================================
    // SYNCHRONISER LES FAVORIS
    // ==========================================

    const favorisServeur = new Set();

    for (const favori of donnees.favorites) {
      const songId = idServeur(favori.songId);

      if (
        !songId ||
        supprime(favori.isDeleted)
      ) {
        continue;
      }

      const id = String(songId);

      favorisServeur.add(id);

      if (favorisEnAttente.has(id)) continue;

      if (!(await enregistrerChanson(id))) continue;

      await tx.runAsync(
        `INSERT INTO local_favorites
          (profile_id, song_id, is_deleted,
           sync_status, updated_at)
         VALUES (?, ?, 0, 'SYNCED', ?)
         ON CONFLICT(profile_id, song_id)
         DO UPDATE SET
           is_deleted = 0,
           sync_status = 'SYNCED',
           updated_at = excluded.updated_at`,
        [
          profil,
          id,
          new Date().toISOString(),
        ]
      );

      bilan.favoris += 1;
    }

    // Identifier les favoris supprimés du serveur.
    const favorisLocaux = await tx.getAllAsync(
      `SELECT song_id FROM local_favorites
       WHERE profile_id = ? AND is_deleted = 0`,
      [profil]
    );

    for (const favori of favorisLocaux) {
      const id = String(favori.song_id);

      if (
        idServeur(id) &&
        !favorisServeur.has(id) &&
        !favorisEnAttente.has(id)
      ) {
        await tx.runAsync(
          `UPDATE local_favorites
           SET is_deleted = 1, sync_status = 'SYNCED'
           WHERE profile_id = ? AND song_id = ?`,
          [profil, id]
        );
      }
    }

    // ==========================================
    // SYNCHRONISER LES CHANSONS DES PLAYLISTS
    // ==========================================

    const associationsServeur = new Set();

    for (const association of donnees.playlistSongs) {
      const serverId = idServeur(
        association.playlistId
      );

      const songId = idServeur(
        association.songId
      );

      if (
        !serverId ||
        !songId ||
        supprime(association.isDeleted)
      ) {
        continue;
      }

      const playlist = await tx.getFirstAsync(
        `SELECT local_id FROM local_playlists
         WHERE profile_id = ? AND server_id = ?
           AND is_deleted = 0`,
        [profil, serverId]
      );

      if (!playlist) continue;

      const cle = `${playlist.local_id}:${songId}`;

      associationsServeur.add(cle);

      if (
        playlistsEnAttente.has(playlist.local_id) ||
        associationsEnAttente.has(cle)
      ) {
        continue;
      }

      if (!(await enregistrerChanson(songId))) continue;

      await tx.runAsync(
        `INSERT INTO local_playlist_songs
          (playlist_local_id, song_id, position,
           is_deleted, sync_status, updated_at)
         VALUES (?, ?, ?, 0, 'SYNCED', ?)
         ON CONFLICT(playlist_local_id, song_id)
         DO UPDATE SET
           position = excluded.position,
           is_deleted = 0,
           sync_status = 'SYNCED',
           updated_at = excluded.updated_at`,
        [
          playlist.local_id,
          String(songId),
          Number(association.position) || 0,
          new Date().toISOString(),
        ]
      );

      bilan.associations += 1;
    }

    // Identifier les associations supprimées du serveur.
    const localesAssociees = await tx.getAllAsync(
      `SELECT ps.playlist_local_id, ps.song_id
       FROM local_playlist_songs ps
       JOIN local_playlists p
         ON p.local_id = ps.playlist_local_id
       WHERE p.profile_id = ?
         AND p.server_id IS NOT NULL
         AND p.is_deleted = 0
         AND ps.is_deleted = 0`,
      [profil]
    );

    for (const association of localesAssociees) {
      const cle =
        `${association.playlist_local_id}:${association.song_id}`;

      if (
        !associationsServeur.has(cle) &&
        !associationsEnAttente.has(cle) &&
        !playlistsEnAttente.has(
          association.playlist_local_id
        )
      ) {
        await tx.runAsync(
          `UPDATE local_playlist_songs
           SET is_deleted = 1, sync_status = 'SYNCED'
           WHERE playlist_local_id = ? AND song_id = ?`,
          [
            association.playlist_local_id,
            association.song_id,
          ]
        );
      }
    }
  });

  return bilan;
}

// ==========================================
// 8. SYNCHRONISATION PRINCIPALE
// ==========================================

function resultatSuspension() {
  return {
    success: false,
    suspended: true,
    message: 'Synchronisation suspendue.',
  };
}

export async function synchroniserBibliotheque({
  token,
  profileId,
}) {
  const profil = idServeur(profileId);

  // Vérifier la session.
  if (!profil || !token) {
    return {
      success: false,
      message: 'Session ou profil invalide.',
    };
  }

  // Refuser une synchronisation pendant
  // la suppression du compte.
  if (estSynchronisationSuspendue(profil)) {
    return resultatSuspension();
  }

  // Éviter les synchronisations simultanées.
  if (synchronisations.has(profil)) {
    return {
      success: false,
      message: 'Synchronisation déjà en cours.',
    };
  }

  synchronisations.add(profil);

  // Permettre à AuthContext d'attendre
  // la fin de la synchronisation.
  let terminer;

  const fin = new Promise((resolve) => {
    terminer = resolve;
  });

  finsSynchronisations.set(profil, fin);

  try {

    // PUSH : envoyer les modifications locales.
    const push = await envoyerModifications(
      profil,
      token
    );

    if (estSynchronisationSuspendue(profil)) {
      return resultatSuspension();
    }

    // PULL : récupérer les données du serveur.
    const [catalogue, donnees] = await Promise.all([
      fetchSongs({ token }),

      pullSyncChanges({
        token,
        profileId: profil,
        lastSync: null,
      }),
    ]);

    // Ne pas réintroduire les données d'un profil
    // dont la suppression a été demandée.
    if (estSynchronisationSuspendue(profil)) {
      return resultatSuspension();
    }

    // Appliquer les données dans SQLite.
    await appliquerReception(
      profil,
      donnees,
      catalogue
    );

    if (estSynchronisationSuspendue(profil)) {
      return resultatSuspension();
    }

    // Mettre à jour les métadonnées.
    await modifierMetadonneesSync(profil, {
      lastSyncAt: donnees.serverTime,
      lastPushAt: new Date().toISOString(),
      lastPullAt: new Date().toISOString(),
      lastError: null,
    });

    return {
      success: true,
      push,
      pending: await compterOperationsEnAttente(
        profil
      ),
    };

  } catch (error) {

    if (estSynchronisationSuspendue(profil)) {
      return resultatSuspension();
    }

    await modifierMetadonneesSync(profil, {
      lastError: error.message,
    }).catch(() => undefined);

    return {
      success: false,
      status: error.status,
      message: error.message,
    };

  } finally {

    // Libérer le verrou de synchronisation.
    synchronisations.delete(profil);
    finsSynchronisations.delete(profil);

    // Signaler que toutes les écritures
    // de cette synchronisation sont terminées.
    terminer();
  }
}
