import * as authService from '../../services/auth.service.js';

const emailValide = (e) => typeof e === 'string' && /^\S+@\S+\.\S+$/.test(e);

export async function signUp(req, res, next) {
  try {
    const { email, password, displayName } = req.body ?? {};
    if (!emailValide(email) || typeof password !== 'string' || password.length < 6
        || typeof displayName !== 'string' || !displayName.trim()) {
      return res.status(400).json({ erreur: 'Données invalides' });
    }
    const result = await authService.signUp(email, password, displayName.trim());
    if (!result) return res.status(403).json({ erreur: 'Courriel déjà utilisé' });
    res.status(200).json(result);
  } catch (e) { next(e); }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    if (!emailValide(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({ erreur: 'Données invalides' });
    }
    const result = await authService.login(email, password);
    if (!result) return res.status(401).json({ erreur: 'Identifiants invalides' });
    res.status(200).json(result);
  } catch (e) { next(e); }
}

export function logout(req, res) {
  res.status(204).send();
}