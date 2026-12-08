/*
 * MV Beats - Connexion SQLite locale
 *
 * Architecture Offline First.
 * Gestion des versions et migrations.
 */

import * as SQLite from 'expo-sqlite';

import {
  DATABASE_VERSION,
  SCHEMA_SQL,
  MIGRATION_V1_TO_V2_SQL,
  INDEXES_SQL,
  EXPECTED_TABLES,
} from './schema';

// ==========================================
// 1. CONFIGURATION
// ==========================================

const DATABASE_NAME = 'mv_beats.db';

let databasePromise = null;
let initialisationPromise = null;

// ==========================================
// 2. CONNEXION SQLITE
// ==========================================

export function getDatabase() {
  if (!databasePromise) {
    databasePromise = SQLite
      .openDatabaseAsync(DATABASE_NAME)
      .catch((erreur) => {
        databasePromise = null;
        throw erreur;
      });
  }

  return databasePromise;
}

// ==========================================
// 3. CONFIGURATION DE LA CONNEXION
// ==========================================

async function configurerDatabase(db) {
  // Attendre si la base est temporairement occupee.
  await db.execAsync(`
    PRAGMA busy_timeout = 5000;
  `);

  // Ameliorer les performances.
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
  `);

  // Activer les contraintes relationnelles.
  await db.execAsync(`
    PRAGMA foreign_keys = ON;
  `);

  // Compromis entre performances et durabilite.
  await db.execAsync(`
    PRAGMA synchronous = NORMAL;
  `);
}

// ==========================================
// 4. RECUPERER LA VERSION ACTUELLE
// ==========================================

async function obtenirVersion(db) {
  const resultat = await db.getFirstAsync(
    'PRAGMA user_version;'
  );

  const version = Number(
    resultat?.user_version
  );

  if (
    !Number.isInteger(version) ||
    version < 0
  ) {
    throw new Error(
      'Version SQLite invalide.'
    );
  }

  return version;
}

// ==========================================
// 5. VERIFIER LES TABLES
// ==========================================

async function verifierStructure(db) {
  const tables = await db.getAllAsync(`
    SELECT name
    FROM sqlite_master
    WHERE type = 'table'
      AND name NOT LIKE 'sqlite_%'
    ORDER BY name;
  `);

  const noms = tables.map(
    (table) => table.name
  );

  const tablesManquantes =
    EXPECTED_TABLES.filter(
      (nom) => !noms.includes(nom)
    );

  if (tablesManquantes.length > 0) {
    throw new Error(
      `Tables SQLite manquantes : ${
        tablesManquantes.join(', ')
      }`
    );
  }

  return tables;
}

// ==========================================
// 6. VERIFIER LES CLES ETRANGERES
// ==========================================

async function verifierClesEtrangeres(db) {
  const violations = await db.getAllAsync(
    'PRAGMA foreign_key_check;'
  );

  if (violations.length > 0) {
    throw new Error(
      `${violations.length} violation(s) de clés étrangères détectée(s).`
    );
  }

  return true;
}

// ==========================================
// 7. CREER UNE NOUVELLE BASE
// ==========================================

async function creerDatabase(tx) {
  console.log(
    '[SQLite] Creation de la base locale.'
  );

  // Creer les huit tables.
  await tx.execAsync(SCHEMA_SQL);

  // Creer les index.
  await tx.execAsync(INDEXES_SQL);

  // Verifier la structure avant validation.
  await verifierStructure(tx);

  await verifierClesEtrangeres(tx);

  // Enregistrer la version uniquement
  // apres la reussite des operations.
  await tx.execAsync(`
    PRAGMA user_version = ${DATABASE_VERSION};
  `);
}

// ==========================================
// 8. MIGRATION VERSION 1 VERS VERSION 2
// ==========================================

async function migrerVersion1Vers2(tx) {
  console.log(
    '[SQLite] Migration V1 vers V2.'
  );

  // Ajouter les nouvelles colonnes
  // aux tables deja existantes.
  await tx.execAsync(
    MIGRATION_V1_TO_V2_SQL
  );

  // Creer les nouvelles tables.
  // Les anciennes tables sont conservees.
  await tx.execAsync(SCHEMA_SQL);

  // Creer les nouveaux index.
  await tx.execAsync(INDEXES_SQL);

  // Verifier les donnees et la structure.
  await verifierStructure(tx);

  await verifierClesEtrangeres(tx);

  // Marquer la migration comme terminee.
  await tx.execAsync(`
    PRAGMA user_version = 2;
  `);
}

// ==========================================
// 9. GERER LES MIGRATIONS
// ==========================================

async function appliquerMigrations(db) {
  await db.withExclusiveTransactionAsync(
    async (tx) => {
      const version =
        await obtenirVersion(tx);

      console.log(
        `[SQLite] Version actuelle : ${version}`
      );

      // Eviter d'ouvrir une base creee
      // par une version plus recente.
      if (version > DATABASE_VERSION) {
        throw new Error(
          `Version SQLite ${version} non prise en charge.`
        );
      }

      // Base non versionnee.
      if (version === 0) {
        const tables = await tx.getAllAsync(`
          SELECT name
          FROM sqlite_master
          WHERE type = 'table'
            AND name NOT LIKE 'sqlite_%';
        `);

        const tablesExistantes = tables.filter(
          (table) =>
            EXPECTED_TABLES.includes(table.name)
        );

        // Ne pas supposer qu'une ancienne base
        // non versionnee est une base vide.
        if (tablesExistantes.length > 0) {
          throw new Error(
            'Base MV Beats existante sans version. Une migration manuelle est nécessaire.'
          );
        }

        await creerDatabase(tx);
        return;
      }

      // Ancienne base en version 1.
      if (version === 1) {
        await migrerVersion1Vers2(tx);
        return;
      }

      // Base deja a jour.
      if (version === DATABASE_VERSION) {
        await verifierStructure(tx);

        await tx.execAsync(INDEXES_SQL);

        await verifierClesEtrangeres(tx);

        return;
      }

      throw new Error(
        `Migration SQLite non disponible pour la version ${version}.`
      );
    }
  );
}

// ==========================================
// 10. INITIALISER LA BASE
// ==========================================

export function initialiserDatabase() {
  if (!initialisationPromise) {
    initialisationPromise = (async () => {
      const db = await getDatabase();

      // Configurer la connexion.
      await configurerDatabase(db);

      // Creer ou migrer la base.
      await appliquerMigrations(db);

      // Verifier la version finale.
      const version =
        await obtenirVersion(db);

      if (version !== DATABASE_VERSION) {
        throw new Error(
          'La migration SQLite est incomplete.'
        );
      }

      console.log(
        `[SQLite] MV Beats initialisee — version ${version}.`
      );

      return db;

    })().catch((erreur) => {
      // Autoriser une nouvelle tentative
      // apres une erreur d'initialisation.
      initialisationPromise = null;

      console.error(
        '[SQLite] Erreur initialisation :',
        erreur
      );

      throw erreur;
    });
  }

  return initialisationPromise;
}

// ==========================================
// 11. AFFICHER LES TABLES
// ==========================================

export async function verifierTables() {
  const db = await initialiserDatabase();

  const tables =
    await verifierStructure(db);

  console.log(
    '[SQLite] Tables disponibles :',
    tables.map((table) => table.name)
  );

  return tables;
}

// ==========================================
// 12. VERIFIER L'INTEGRITE DE LA BASE
// ==========================================

export async function verifierIntegriteDatabase() {
  const db = await initialiserDatabase();

  const resultats = await db.getAllAsync(
    'PRAGMA integrity_check;'
  );

  const erreurs = resultats.filter(
    (resultat) =>
      resultat.integrity_check !== 'ok'
  );

  if (erreurs.length > 0) {
    throw new Error(
      'La vérification d’intégrité SQLite a échoué.'
    );
  }

  await verifierClesEtrangeres(db);

  return true;
}

// ==========================================
// 13. INFORMATIONS DE DIAGNOSTIC
// ==========================================

export async function obtenirInformationsDatabase() {
  const db = await initialiserDatabase();

  const version =
    await obtenirVersion(db);

  const tables =
    await verifierStructure(db);

  const journal = await db.getFirstAsync(
    'PRAGMA journal_mode;'
  );

  const foreignKeys = await db.getFirstAsync(
    'PRAGMA foreign_keys;'
  );

  const informations = {
    name: DATABASE_NAME,

    version,

    expectedVersion: DATABASE_VERSION,

    tableCount: tables.length,

    tables: tables.map(
      (table) => table.name
    ),

    journalMode:
      journal?.journal_mode ?? null,

    foreignKeysEnabled:
      Number(foreignKeys?.foreign_keys) === 1,
  };

  console.log(
    '[SQLite] Informations :',
    informations
  );

  return informations;
}