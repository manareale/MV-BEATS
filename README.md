# MV Beats

Application mobile de bibliothèque musicale (cours 420-512-MV – Développement d'applications mobiles).

Les utilisateurs explorent un catalogue de chansons libres de droits (Jamendo), écoutent, créent des playlists, gèrent leurs favoris et consultent leur historique, y compris avec une connexion instable grâce à une approche « offline first ».

**Équipe** : Manare Alouache, Ellyn Saint-Firmin, Alben Matonde, Dusly Nestor
**Dépôt** : https://github.com/manareale/Projet_MV-Beats.git

**Conteneur** : Manare , 10.10.1.103

**Compte admin pour tester les focntionnalites** :Admin@mvbeats.com / AdminAdmin123

---

## 1. Déploiement officiel (conteneur de l'école)

- **Backend** : déployé dans un conteneur sur les serveurs de l'école, accessible à `http://<hôte-ecole>:<port>`.
- **APK** : téléchargeable à `http://<hôte-ecole>:<port>/apk/mv-beats.apk`.
- **Accès au conteneur** : `ssh <utilisateur>@<hôte-ecole> -p <port-ssh>`.
- Le serveur est géré par `pm2` (`pm2 status`, `pm2 logs mv-beats`, `pm2 restart mv-beats`).
- MySQL est installé directement dans le conteneur (`apt install mysql-server`).
- Le serveur et l'APK ne sont accessibles que depuis le réseau de l'école (ou le VPN).

> **À compléter** : remplacer `<hôte-ecole>`, `<port>`, `<port-ssh>` et `<utilisateur>` par les valeurs fournies par l'école.

---

## 2. Technologies

| Couche | Technologie |
|---|---|
| Mobile | React Native, Expo, TypeScript, React Navigation |
| Lecteur audio | expo-audio |
| Données mobiles | expo-sqlite (base locale chiffrée), expo-secure-store |
| Serveur | Node.js, Express (JavaScript, modules ES) |
| Base de données serveur | MySQL 8 |
| Authentification | JWT (jsonwebtoken), mots de passe hachés avec bcrypt |
| Catalogue musical | API Jamendo |
| Déploiement | Conteneur de l'école (SSH, pm2), APK servi par Express |
| Tests | Jest, Supertest |

---

## 3. Structure du dépôt

```
MV-BEATS/
├── README.md
├── docs/                 Livrables, schémas, documentation
├── frontend/             Application mobile (Expo)
└── backend/
    ├── .env.example      Variables d'environnement (sans secrets)
    ├── database/         Scripts SQL (001, 002, 003)
    ├── scripts/          Import du catalogue Jamendo
    ├── public/apk/       APK servi par Express (non versionné)
    ├── src/
    │   ├── config/       Connexion MySQL
    │   ├── middleware/   Authentification, rôles, profil, erreurs
    │   ├── routes/       Routes REST
    │   ├── controllers/  Traitement des requêtes
    │   ├── services/     Logique métier et requêtes SQL
    │   ├── app.js        Application Express
    │   └── server.js     Démarrage du serveur
    └── tests/            Tests automatisés de l'API
```

---

## 4. Prérequis

- Node.js 22 LTS ou plus récent
- MySQL 8 (conteneur de l'école) ou Docker Desktop (développement local)
- Un client Jamendo gratuit : créer une application sur https://developer.jamendo.com et copier le `client_id`
- Expo Go sur un téléphone, ou un émulateur Android
- Git

---

## 5. Déploiement sur le conteneur de l'école

### 5.1 Connexion

```bash
ssh <utilisateur>@<hôte-ecole> -p <port-ssh>
```

### 5.2 Installer Node.js

```bash
curl -fsSL https://fnm.vercel.app/install | bash
source ~/.bashrc
fnm use --install-if-missing 22
node -v
```

### 5.3 Installer et démarrer MySQL

```bash
sudo apt update && sudo apt install -y mysql-server
sudo service mysql start
```

Créer un utilisateur dédié (plutôt que `root`) :

```bash
sudo mysql
```
```sql
CREATE USER 'mvbeats'@'localhost' IDENTIFIED BY 'un_mot_de_passe_solide';
GRANT ALL PRIVILEGES ON mv_beats.* TO 'mvbeats'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 5.4 Récupérer le code

```bash
git clone https://github.com/manareale/Projet_MV-Beats.git
cd Projet_MV-Beats/backend
npm install
```

### 5.5 Créer la base et les tables

```bash
sudo mysql < database/001_create_database.sql
sudo mysql < database/002_create_tables.sql
```

### 5.6 Variables d'environnement

Créer `backend/.env` sur le conteneur (jamais versionné) :

```
PORT=<port-expose-par-l-ecole>
MYSQL_HOST='127.0.0.1'
MYSQL_USER='mvbeats'
MYSQL_PASSWORD='un_mot_de_passe_solide'
MYSQL_DATABASE='mv_beats'
JWT_SECRET='une_longue_phrase_secrete_differente_de_celle_du_poste'
JAMENDO_CLIENT_ID='votre_client_id_jamendo'
```

### 5.7 Importer le catalogue et lancer en continu

```bash
npm run import:jamendo
npm install -g pm2
pm2 start src/server.js --name mv-beats
pm2 save
pm2 status
```

Variante sans `pm2` :
```bash
nohup npm start > server.log 2>&1 &
```

Tester depuis un autre poste : `http://<hôte-ecole>:<port>/auth/login` (réponse 400 ou 401 = le serveur répond).

### 5.8 Mettre à jour le serveur

```bash
cd ~/Projet_MV-Beats && git pull && cd backend && npm install && pm2 restart mv-beats
```

---

## 6. Développement local

### 6.1 Cloner et installer

```bash
git clone https://github.com/manareale/Projet_MV-Beats.git
cd Projet_MV-Beats/backend
npm install
```

### 6.2 Variables d'environnement

Copier `.env.example` vers `.env` :

```
PORT=3000
MYSQL_HOST='127.0.0.1'
MYSQL_USER='root'
MYSQL_PASSWORD='root'
MYSQL_DATABASE='mv_beats'
JWT_SECRET='une_longue_phrase_secrete_aleatoire'
JAMENDO_CLIENT_ID='votre_client_id_jamendo'
```

### 6.3 MySQL avec Docker (développement)

**Option A : initialisation automatique (recommandée)**

L'image `mysql:8.4` exécute, par ordre alphabétique, les fichiers `.sql` montés dans `/docker-entrypoint-initdb.d` au **premier démarrage** du conteneur.

PowerShell :
```powershell
docker run --name mv-beats -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=mv_beats -v "${PWD}/database:/docker-entrypoint-initdb.d" -p 3306:3306 -d mysql:8.4
```

Git Bash / Linux / Mac :
```bash
docker run --name mv-beats -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=mv_beats -v "$(pwd)/database:/docker-entrypoint-initdb.d" -p 3306:3306 -d mysql:8.4
```

Si un ancien conteneur existe, le supprimer d'abord :
```bash
docker rm -f mv-beats
```

Après une quinzaine de secondes, vérifier (on doit voir 11 tables) :
```bash
docker exec -i mv-beats mysql -uroot -proot -e "USE mv_beats; SHOW TABLES;"
```

**Option B : initialisation manuelle**

```bash
docker run --name mv-beats -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=mv_beats -p 3306:3306 -d mysql:8.4
```

Git Bash / Linux / Mac (`<` redirige le fichier vers la commande) :
```bash
docker exec -i mv-beats mysql -uroot -proot < ./database/001_create_database.sql
docker exec -i mv-beats mysql -uroot -proot < ./database/002_create_tables.sql
```

PowerShell (`<` n'est pas supporté : on lit le fichier avec `Get-Content` et on le passe par un pipe) :
```powershell
Get-Content ./database/001_create_database.sql | docker exec -i mv-beats mysql -uroot -proot
Get-Content ./database/002_create_tables.sql | docker exec -i mv-beats mysql -uroot -proot
```

Le script `003_verify_music_data.sql` est un simple contrôle du catalogue, à lancer après l'importation.

### 6.4 Importer le catalogue et démarrer

```bash
npm run import:jamendo
npm run dev
```
Le message `Serveur démarré sur http://localhost:3000` doit s'afficher.

---

## 7. Application mobile

> **À compléter par Dusly** (commandes exactes du frontend).

```bash
cd frontend
npm install
```

Créer `frontend/.env` :
```
EXPO_PUBLIC_API_URL=http://<hôte-ecole>:<port>
```
En développement local :
- téléphone réel : `http://<IP locale du PC>:3000` (`ipconfig` sous Windows), même réseau Wi-Fi ;
- émulateur Android : `http://10.0.2.2:3000`.

Lancer :
```bash
npx expo start
```
Scanner le code QR avec Expo Go, ou appuyer sur `a` pour l'émulateur Android.

---

## 8. Générer et distribuer l'APK

### 8.1 Configuration

`frontend/eas.json` : profil qui produit un `.apk` et fixe l'URL de l'API **avant** la compilation :
```json
{
  "build": {
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" },
      "env": { "EXPO_PUBLIC_API_URL": "http://<hôte-ecole>:<port>" }
    }
  }
}
```

Android bloque le HTTP en clair dans un APK. Comme l'API est en HTTP :
```bash
npx expo install expo-build-properties
```
Dans `app.json`, section `plugins` :
```json
["expo-build-properties", { "android": { "usesCleartextTraffic": true } }]
```

### 8.2 Compiler

```bash
cd frontend
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
Télécharger le `.apk` et le renommer `mv-beats.apk`.

### 8.3 Le déposer sur le conteneur

```bash
scp -P <port-ssh> mv-beats.apk <utilisateur>@<hôte-ecole>:~/Projet_MV-Beats/backend/public/apk/
```

Express le sert à `http://<hôte-ecole>:<port>/apk/mv-beats.apk`. Ouvrir ce lien sur le téléphone, télécharger, puis installer (autoriser les sources inconnues).

---

## 9. Comptes de démonstration

Les mots de passe sont hachés : les comptes se créent via l'API.

1. Client : `POST /auth/sign-up` avec
   ```json
   { "email": "client@mvbeats.com", "password": "123456", "displayName": "Client" }
   ```
2. Administrateur : s'inscrire avec `admin@mvbeats.com`, puis promouvoir.

   Conteneur de l'école :
   ```bash
   sudo mysql -e "USE mv_beats; UPDATE users SET role='ADMIN' WHERE email='admin@mvbeats.com';"
   ```
   Local (Docker) :
   ```bash
   docker exec -i mv-beats mysql -uroot -proot -e "USE mv_beats; UPDATE users SET role='ADMIN' WHERE email='admin@mvbeats.com';"
   ```
   Se reconnecter ensuite pour obtenir un nouveau jeton (le rôle est dans le jeton).

| Rôle | Courriel | Mot de passe |
|---|---|---|
| Client | client@mvbeats.com | 123456 |
| Administrateur | admin@mvbeats.com | 123456 |

---

## 10. API REST

Jeton : en-tête `Authorization: Bearer <jeton>`.
Les routes `/favorites` et `/playlists` exigent aussi `X-Profile-Id` (le serveur vérifie que le profil appartient à l'utilisateur du jeton).
Erreurs : `{ "erreur": "message" }`.

| Méthode et route | Accès | But |
|---|---|---|
| `POST /auth/sign-up` | Public | Créer un compte (rôle CLIENT) |
| `POST /auth/login` | Public | Ouvrir une session |
| `POST /auth/logout` | Connecté | Fermer la session |
| `GET /users` | Admin | Lister les utilisateurs |
| `PUT /users/:id` | Connecté | Modifier son compte (admin : tous) |
| `GET /profiles` | Connecté | Lister ses profils |
| `POST /profiles` | Connecté | Créer un profil |
| `GET /favorites` | Profil | Lister les favoris (`?lastSync=`) |
| `POST /favorites` | Profil | Ajouter un favori |
| `DELETE /favorites/:songId` | Profil | Retirer un favori (suppression logique) |
| `GET /playlists` | Profil | Lister les playlists (`?lastSync=`) |
| `POST /playlists` | Profil | Créer une playlist (`clientOperationId` évite les doublons) |
| `PUT /playlists/:id` | Profil | Renommer une playlist |
| `DELETE /playlists/:id` | Profil | Supprimer une playlist (logique) |
| `GET /playlists/:id/songs` | Profil | Chansons d'une playlist (plus récente en premier) |
| `POST /playlists/:id/songs` | Profil | Ajouter une chanson |
| `DELETE /playlists/:id/songs/:songId` | Profil | Retirer une chanson |
| `GET /apk/mv-beats.apk` | Public | Télécharger l'APK |

Codes : 200, 201, 204, 400, 401, 403, 404, 500.

> **À compléter** : routes `/songs` (Ellyn) et autres routes ajoutées.

---

## 11. Tests automatisés

La base MySQL doit être démarrée.

```bash
cd backend
npm test
```

Tests actuels : connexion invalide (401), `/users` sans jeton (401), client refusé sur `/users` (403).

> **À compléter** : tests des favoris, playlists, synchronisation et tests mobiles (React Native Testing Library).

---

## 12. Ressources musicales externes

- **API Jamendo** (https://developer.jamendo.com) : catalogue, pochettes et liens d'écoute.
- Pièces distribuées sous licences Creative Commons, ce qui évite les enjeux de droits d'auteur.

---

## 13. Limites connues

- La sélection de profil n'est plus utilisée dans l'interface actuelle.
- L'application mobile nécessite une URL d'API accessible (`EXPO_PUBLIC_API_URL`) depuis l'appareil ou l'émulateur pour communiquer avec le serveur backend.
- L'URL de l'API est fixée à la compilation : si l'adresse du conteneur change, il faut recompiler l'APK.
- L'API est servie en HTTP (sans TLS) ; l'APK autorise donc le trafic non chiffré (`usesCleartextTraffic`). En production réelle, il faudrait HTTPS.
- Le serveur et l'APK ne sont accessibles que depuis le réseau de l'école (ou le VPN).
- L'écoute nécessite Internet : seules les métadonnées (playlists, favoris, infos des chansons) sont consultables hors ligne. Pas de téléchargement audio permanent.
- Les scripts SQL Docker ne s'exécutent automatiquement que sur un conteneur neuf ; après modification du schéma, il faut supprimer et recréer le conteneur.
- Le jeton JWT n'est pas révoqué à la déconnexion : il reste valide jusqu'à expiration (7 jours). La table `sessions` n'est pas utilisée.
- Le rôle est inscrit dans le jeton : un changement de rôle ne prend effet qu'après une nouvelle connexion.
- Le catalogue dépend de Jamendo lors de l'importation ; ensuite il est lu depuis MySQL.
- Conflits de synchronisation : *last-delete-wins*, puis *last-write-wins*.

> **À compléter** : limites du chiffrement local et des statistiques selon ce qui est livré.

---

## 14. Utilisation de l'intelligence artificielle

> **À compléter par chaque membre** avec ses usages réels. Exemple :

- Outil : Claude (Anthropic).
- Usages : conception de l'architecture du backend, squelettes de code (authentification, middleware, favoris, playlists), débogage (modules ES, MySQL, déploiement), rédaction de la documentation.
- Vérification : code relu, testé manuellement (RapidAPI Client) et adapté par l'équipe ; chaque membre peut expliquer sa contribution.

---
