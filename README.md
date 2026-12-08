MV-Beats
Une application web hors-ligne qui permet d'écouter de la musique en tout temps!
docker run --name mv-beats -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=mv_beats -p 3306:3306 -d mysql:8.4


Get-Content "./database/001_create_database.sql" | docker exec -i mv-beats mysql -uroot -proot

Get-Content "./database/002_create_tables.sql" | docker exec -i mv-beats mysql -uroot -proot

cd backend
npm run import:jamendo

open a quick instance