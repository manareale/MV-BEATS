
/*
 * MV Beats - Connexion SQLite locale
 *
 * Methodes vues au chapitre 10 :
 * openDatabaseAsync, execAsync et getAllAsync.
 */

import * as SQLite from 'expo-sqlite';
import { SCHEMA_SQL } from './schema';

// Conserver une seule connexion SQLite.
let databasePromise = null;
let initialisationPromise = null;

// Ouvrir la base de donnees locale.
export function getDatabase() {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(
      'mv_beats.db'
    ).catch((erreur) => {
      databasePromise = null;
      throw erreur;
    });
  }

  return databasePromise;
}

// Initialiser la base SQLite.
export function initialiserDatabase() {
  if (!initialisationPromise) {
    initialisationPromise = (async () => {
      const db = await getDatabase();

      // Ameliorer les acces a la base.
      await db.execAsync(
        'PRAGMA journal_mode = WAL;'
      );

      // Activer les contraintes de cles etrangeres.
      await db.execAsync(
        'PRAGMA foreign_keys = ON;'
      );

      // Verifier la version du schema local.
      const version = await db.getFirstAsync(
        'PRAGMA user_version;'
      );

      if (version.user_version > 1) {
        throw new Error(
          'Version SQLite non prise en charge.'
        );
      }

      // Creer les tables si elles n'existent pas.
      await db.execAsync(SCHEMA_SQL);

      // Marquer la premiere version du schema.
      await db.execAsync(
        'PRAGMA user_version = 1;'
      );

      console.log(
        'Base SQLite MV Beats initialisee.'
      );

      return db;
    })().catch((erreur) => {
      initialisationPromise = null;

      console.error(
        'Erreur initialisation SQLite :',
        erreur
      );

      throw erreur;
    });
  }

  return initialisationPromise;
}

// Afficher les tables presentes dans la base.
export async function verifierTables() {
  const db = await initialiserDatabase();

  const tables = await db.getAllAsync(`
    SELECT name
    FROM sqlite_master
    WHERE type = 'table'
      AND name NOT LIKE 'sqlite_%'
    ORDER BY name;
  `);

  console.log(
    'Tables SQLite :',
    tables.map((table) => table.name)
  );

  return tables;
}
