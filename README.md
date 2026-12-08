# MV Beats
Application mobile de bibliothèque musicale (cours 420-512-MV).

## Équipe
Manare Alouache, Ellyn Saint-Firmin, Alben Matonde, Dusly Nestor

## Démarrage prévu
### Serveur
    cd backend
    npm install
    copier .env.example en .env et remplir les valeurs
    npm run dev
### Mobile
    cd frontend
    npm install
    copier .env.example en .env
    npx expo start

## Tests
    cd backend && npm test
    cd frontend && npm test

## Ressources externes
- API Jamendo (musique sous licence Creative Commons) : https://developer.jamendo.com

## Utilisation de l'intelligence artificielle
À compléter : outils utilisés, pour quoi, et ce que l'équipe a vérifié.

## Limites connues
À compléter.
docker run --name mv-beats -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=mv_beats -p 3306:3306 -d mysql:8.4


Get-Content "./database/001_create_database.sql" | docker exec -i mv-beats mysql -uroot -proot

Get-Content "./database/002_create_tables.sql" | docker exec -i mv-beats mysql -uroot -proot

cd backend
npm run import:jamendo

open a quick instance
