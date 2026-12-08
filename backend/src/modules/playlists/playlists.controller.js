import * as playlistsService from '../services/playlists.service.js';

export async function getPlaylists(req, res, next) {
  try {
    const rows = await playlistsService.listPlaylists(req.profileId, req.query.lastSync);
    res.json(rows);
  } catch (e) {
    next(e);
  }
}

export async function getPlaylist(req, res, next) {
  try {
    const playlistId = Number(req.params.id);
    if (!playlistId) return res.status(400).json({ erreur: 'Identifiant invalide' });

    const playlist = await playlistsService.getPlaylistById(req.profileId, playlistId);
    if (!playlist) return res.status(404).json({ erreur: 'Playlist introuvable' });
    res.json(playlist);
  } catch (e) {
    next(e);
  }
}

export async function createPlaylist(req, res, next) {
  try {
    const { name, coverUri, clientOperationId } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ erreur: 'Nom requis' });
    }

    const created = await playlistsService.createPlaylist(req.profileId, {
      name: name.trim(),
      coverUri,
      clientOperationId: typeof clientOperationId === 'string' ? clientOperationId.trim() : null,
    });
    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
}

export async function updatePlaylist(req, res, next) {
  try {
    const playlistId = Number(req.params.id);
    if (!playlistId) return res.status(400).json({ erreur: 'Identifiant invalide' });

    const updated = await playlistsService.updatePlaylist(req.profileId, playlistId, req.body ?? {});
    if (!updated) return res.status(404).json({ erreur: 'Playlist introuvable' });
    res.json(updated);
  } catch (e) {
    next(e);
  }
}

export async function deletePlaylist(req, res, next) {
  try {
    const playlistId = Number(req.params.id);
    if (!playlistId) return res.status(400).json({ erreur: 'Identifiant invalide' });

    const ok = await playlistsService.deletePlaylist(req.profileId, playlistId);
    if (!ok) return res.status(404).json({ erreur: 'Playlist introuvable' });
    res.status(204).send();
  } catch (e) {
    next(e);
  }
}

export async function addSong(req, res, next) {
  try {
    const playlistId = Number(req.params.id);
    const songId = Number(req.body?.songId);
    const position = req.body?.position !== undefined ? Number(req.body.position) : null;

    if (!playlistId || !songId) {
      return res.status(400).json({ erreur: 'Identifiants invalides' });
    }

    const result = await playlistsService.addSongToPlaylist(req.profileId, playlistId, songId, position);
    if (result.error === 'PLAYLIST_NOT_FOUND') {
      return res.status(404).json({ erreur: 'Playlist introuvable' });
    }
    if (result.error === 'SONG_NOT_FOUND') {
      return res.status(404).json({ erreur: 'Chanson introuvable' });
    }

    res.status(201).json(result.data);
  } catch (e) {
    next(e);
  }
}

export async function removeSong(req, res, next) {
  try {
    const playlistId = Number(req.params.id);
    const songId = Number(req.params.songId);
    if (!playlistId || !songId) {
      return res.status(400).json({ erreur: 'Identifiants invalides' });
    }

    const ok = await playlistsService.removeSongFromPlaylist(req.profileId, playlistId, songId);
    if (!ok) return res.status(404).json({ erreur: 'Non trouvé' });
    res.status(204).send();
  } catch (e) {
    next(e);
  }
}