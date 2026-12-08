import pool from '../../config/database.js';
import * as favoritesService from '../favorites/favorites.service.js';
import * as playlistsService from '../playlists/playlists.service.js';

export async function pushOperations(profileId, operations = []) {
  const results = [];

  for (const op of operations) {
    const { operationId, type, payload } = op;

    try {
      switch (type) {
        case 'FAVORITE_ADD': {
          const fav = await favoritesService.addFavorite(profileId, Number(payload.songId));
          results.push({ operationId, status: fav ? 'OK' : 'NOT_FOUND', data: fav });
          break;
        }
        case 'FAVORITE_REMOVE': {
          await favoritesService.removeFavorite(profileId, Number(payload.songId));
          results.push({ operationId, status: 'OK' });
          break;
        }
        case 'PLAYLIST_CREATE': {
          const pl = await playlistsService.createPlaylist(profileId, {
            name: payload.name,
            coverUri: payload.coverUri ?? null,
            clientOperationId: operationId ?? payload.clientOperationId ?? null,
          });
          results.push({ operationId, status: 'OK', data: pl });
          break;
        }
        case 'PLAYLIST_UPDATE': {
          const pl = await playlistsService.updatePlaylist(profileId, Number(payload.playlistId), {
            name: payload.name,
            coverUri: payload.coverUri,
          });
          results.push({ operationId, status: pl ? 'OK' : 'NOT_FOUND', data: pl });
          break;
        }
        case 'PLAYLIST_DELETE': {
          await playlistsService.deletePlaylist(profileId, Number(payload.playlistId));
          results.push({ operationId, status: 'OK' });
          break;
        }
        case 'PLAYLIST_SONG_ADD': {
          const res = await playlistsService.addSongToPlaylist(
            profileId,
            Number(payload.playlistId),
            Number(payload.songId),
            payload.position ?? null
          );
          results.push({
            operationId,
            status: res.error ? res.error : 'OK',
            data: res.data ?? null,
          });
          break;
        }
        case 'PLAYLIST_SONG_REMOVE': {
          await playlistsService.removeSongFromPlaylist(
            profileId,
            Number(payload.playlistId),
            Number(payload.songId)
          );
          results.push({ operationId, status: 'OK' });
          break;
        }
        default:
          results.push({ operationId, status: 'UNKNOWN_OPERATION' });
      }
    } catch (err) {
      results.push({ operationId, status: 'ERROR', message: err.message });
    }
  }

  return {
    serverTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
    results,
  };
}

export async function pullChanges(profileId, lastSync) {
  const favorites = await favoritesService.listFavorites(profileId, lastSync);
  const playlists = await playlistsService.listPlaylists(profileId, lastSync);

  let psSql = `
    SELECT ps.id, ps.playlist_id AS playlistId, ps.song_id AS songId,
           ps.position, ps.is_deleted AS isDeleted,
           ps.added_at AS addedAt, ps.updated_at AS updatedAt
    FROM playlist_songs ps
    JOIN playlists p ON p.id = ps.playlist_id
    WHERE p.profile_id = ?
  `;
  const psParams = [profileId];

  if (lastSync) {
    psSql += ' AND ps.updated_at > ?';
    psParams.push(lastSync);
  } else {
    psSql += ' AND ps.is_deleted = 0';
  }

  const [playlistSongs] = await pool.query(psSql, psParams);

  return {
    serverTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
    favorites,
    playlists,
    playlistSongs,
  };
}