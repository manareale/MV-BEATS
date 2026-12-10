
import { Router } from 'express';

import {
  requireAuth,
  requireRole,
} from '../../middleware/auth.js';

import {
  getUsers,
  updateUser,
  deleteAccount,
} from './users.controller.js';

const router = Router();

// ==========================================
// 1. RÉCUPÉRER LES UTILISATEURS
// Réservé à l'administrateur.
// ==========================================

router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  getUsers
);

// ==========================================
// 2. SUPPRIMER SON PROPRE COMPTE
// Réservé aux clients authentifiés.
// ==========================================

router.delete(
  '/me',
  requireAuth,
  requireRole('client'),
  deleteAccount
);

// ==========================================
// 3. MODIFIER UN UTILISATEUR
// ==========================================

router.put(
  '/:id',
  requireAuth,
  updateUser
);

export default router;
