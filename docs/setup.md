# Instalimi lokal

**Kërkesat:** PHP 8.2+, Composer, MySQL/MariaDB, Node.js 22.12+ dhe npm.

## 1. Databaza

Krijoni një databazë MySQL/MariaDB:

```sql
CREATE DATABASE lipjan_directory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## 2. Backend

Kopjoni `backend/.env.example` në `backend/.env` dhe vendosni `DB_DATABASE`, `DB_USERNAME` dhe `DB_PASSWORD` sipas databazës suaj. Mos publikoni `.env`.

Nga rrënja e projektit:

```bash
cd backend
composer install
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan storage:link
php artisan admin:create
php artisan serve --host=127.0.0.1 --port=8000
```

`admin:create` kërkon emrin, email-in dhe fjalëkalimin e administratorit. `db:seed` shton të dhëna demonstrimi; mos e përsëritni pas ndryshimeve manuale në ato të dhëna.

## 3. Frontend

Në një terminal tjetër, nga rrënja e projektit:

```bash
cd frontend
npm ci
npm run dev
```

Hapni **http://127.0.0.1:5173**.

Gjatë zhvillimit Vite i dërgon kërkesat `/api`, `/sanctum`, `/storage` dhe `/demo` te backend-i në portin 8000. Paneli administrues është te **http://127.0.0.1:5173/admin/login**.

## 4. Testet

```bash
cd frontend && npm test                       # funksionet në src/lib
cd backend && php artisan test                # SQLite në memorie
```

Disa teste (kufizimet e databazës, transaksionet) kalohen në SQLite dhe ekzekutohen vetëm me MySQL/MariaDB. Për to krijoni një databazë të veçantë testimi, që fshihet në çdo ekzekutim:

```sql
CREATE DATABASE lipjan_directory_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```bash
cd backend
php vendor/bin/phpunit -c phpunit.mysql.xml   # përdor DB_HOST, DB_USERNAME, DB_PASSWORD nga .env
sh tests/deploy/render-start.test.sh          # skripti i nisjes në Render, pa Docker
vendor/bin/pint --test                        # stili i kodit PHP
```

## 5. Të dhëna opsionale

`php artisan db:seed` shton profilet demonstruese (të shënuara “Demo” në faqe) dhe reklamat e tyre. Tre biznese reale, me kontakte të publikuara nga vetë bizneset dhe burimet e shënuara në skedar, shtohen vetëm kur i kërkoni:

```bash
php artisan db:seed --class=VerifiedLipjanBusinessesSeeder
```

Ky seeder nuk ndryshon biznese që ekzistojnë. Kontrolloni burimet përpara se ta ekzekutoni në një databazë publike.

## 6. Deploy

Frontend-i është në Vercel (`frontend/vercel.json` i dërgon `/api`, `/sanctum`, `/storage` dhe `/demo` te backend-i). Backend-i është imazhi Docker `backend/Dockerfile` në Render; komanda e nisjes është `render-start.sh`.

Variablat e backend-it në Render, përveç atyre të zakonshme të Laravel (`APP_KEY`, `APP_URL`, `DB_*`, `SESSION_*`, `SANCTUM_STATEFUL_DOMAINS`):

| Variabla | Parazgjedhja | Përdorimi |
|---|---|---|
| `SEED_DEMO_IF_EMPTY` | `false` | `true`: shton të dhënat demonstruese vetëm kur katalogu është bosh. |
| `DB_STARTUP_TIMEOUT` | `90` | Sekonda për migrimet dhe hapat e tjerë të databazës gjatë nisjes; pas tyre Apache niset gjithsesi dhe API kthen 503 derisa databaza të arrihet. |
| `DB_CONNECT_TIMEOUT` | `10` | Sekonda për lidhjen me databazën në çdo kërkesë. |
| `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | bosh | Krijojnë administratorin e parë vetëm nëse nuk ka asnjë; të treja ose asnjëra. Fjalëkalimi të paktën 12 karaktere. Hiqini pas nisjes së parë. |
| `MYSQL_ATTR_SSL_CA` | `/etc/ssl/certs/ca-certificates.crt` (në imazh) | Skedari i CA-së për TLS me databazën. Mjafton për një ofrues me certifikatë publike (p.sh. TiDB Cloud). |
| `DB_CA_CERT_B64` | bosh | Vetëm për një ofrues me CA private: certifikata në base64; shkruhet në `/tmp/db-ca.pem` dhe `MYSQL_ATTR_SSL_CA` drejtohet te ajo. Emri i vjetër `AIVEN_CA_CERT_B64` lexohet ende. |
| `CORS_ALLOWED_ORIGINS` | bosh | Origjina të lejuara për CORS, të ndara me presje. Faqja nuk ka nevojë (thërret API-n nga e njëjta origjinë përmes Vercel). |

Në Vercel, opsionalisht: `VITE_MAP_TILE_URL` për një shërbim tjetër pllakash harte (parazgjedhja është OpenStreetMap).

Kufizim i njohur: API publike nuk ka kufi kërkesash për IP, sepse pas Vercel dhe Render backend-i nuk e sheh me siguri IP-në e vizitorit (një kufi i tillë do të ndahej nga të gjithë); kufiri i hyrjes në panel numëron sipas email-it.

Mos vendosni fjalëkalime ose çelësa në repo; vendosini vetëm në panelet e Render dhe Vercel.
