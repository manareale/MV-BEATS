import * as syncService from '../services/sync.service.js';

export async function pushSync(req, res, next) {
  try {
    const operations = req.body?.operations;
    if (!Array.isArray(operations)) {
      return res.status(400).json({ erreur: 'Le champ operations doit être un tableau' });
    }
    const result = await syncService.pushOperations(req.profileId, operations);
    res.json(result);
  } catch (e) {
    next(e);
  }
}

export async function pullSync(req, res, next) {
  try {
    const data = await syncService.pullChanges(req.profileId, req.query.lastSync);
    res.json(data);
  } catch (e) {
    next(e);
  }
}