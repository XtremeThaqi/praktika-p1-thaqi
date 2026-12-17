# Bizneset e Lipjanit

## Përmbledhje e projektit

Bizneset e Lipjanit është një katalog për të zbuluar biznese dhe shërbime lokale sipas kategorisë dhe vendbanimit. Vizitorët mund të kërkojnë në katalog, të shohin profilet e bizneseve dhe të eksplorojnë vendndodhjet e publikuara në hartë.

Projekt studentor me profile ilustruese dhe të dhëna të dokumentuara nga burime publike.

## Profilet demo

Profilet demonstruese shënohen “Demo” në katalog dhe publikohen pa telefon, adresë dhe pin në hartë. Kjo është zgjedhje e qëllimshme: të dhënat e shpikura nuk lejohen, dhe një telefon ose pin i shpikur mund t’i përkasë një personi a biznesi real. Bizneset reale kalojnë kontrollin e plotë para publikimit, me telefon, adresë dhe vendndodhje të konfirmuar.

## Pamje e faqes

![Ballina publike e Bizneseve të Lipjanit](docs/presentation-screenshots/after-home-1440.webp)

## Teknologjitë

- React
- Vite
- Tailwind CSS
- Laravel
- MariaDB/MySQL
- Leaflet

## Instalimi

Udhëzimet e plota janë te [docs/setup.md](docs/setup.md). Shkurt:

```bash
# Backend (PHP 8.2+, Composer, MySQL/MariaDB)
cd backend
cp .env.example .env        # vendosni DB_DATABASE, DB_USERNAME, DB_PASSWORD
composer install
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan admin:create
php artisan serve --host=127.0.0.1 --port=8000

# Frontend (Node.js 22.12+), në një terminal tjetër
cd frontend
npm ci
npm run dev                 # http://127.0.0.1:5173
```

Testet, të dhënat opsionale dhe variablat e deploy-it janë po te [docs/setup.md](docs/setup.md).
