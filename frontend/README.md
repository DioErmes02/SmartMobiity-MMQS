# Smart Mobility – Zootropolis

Piattaforma integrata per la gestione digitale di servizi di mobilità sostenibile condivisa (car sharing, bike sharing, scooter sharing) per il comune di Zootropolis.

## Descrizione

Il sistema copre l'intero ciclo di vita del noleggio (ricerca → prenotazione/avvio → utilizzo → pagamento) e fornisce strumenti di monitoraggio per tre attori principali:

- **Utenti** — registrazione con validazione documenti, ricerca percorsi e mezzi, prenotazione/noleggio, gestione profilo (documenti e metodi di pagamento), piani tariffari, segnalazioni.
- **Operatori** — stato flotta, densità mezzi nelle zone, tempi di servizio, gestione segnalazioni, documentazione multimediale, blocco forzato mezzi.
- **Amministrazione Pubblica** — report CO₂ risparmiata, numero corse, punti d'interesse, transiti tratte, gestione zone (con export CSV).

## Tecnologie

| Layer | Stack |
|-------|-------|
| Frontend | React 18, TypeScript, Tailwind CSS, Leaflet |
| Backend | Node.js, Express, TypeScript |
| Database | MySQL 8 (tipi/funzioni spaziali) |
| Auth | JWT (8h), bcrypt; AES-256-GCM per il token bancario |
| Map & GPS | OSRM (routing, mock disponibile) + Nominatim (geocoding) |
| Validazione documenti | VALIDATION SERVICE (mock interno) |

## Componenti esterne (black-box)

Il sistema si interfaccia con cinque componenti esterne (black-box), simulate o reali, in linea con `contestoSmartMobility.md` §1.4.1.4:

| Componente | Implementazione |
|------------|-----------------|
| GATEWAY DI PAGAMENTO | `backend/src/controllo/GestionePagamenti.ts` (mock) |
| MAP & GPS SERVICE | `backend/src/services/OsrmService.ts` (OSRM + Nominatim) |
| VALIDATION SERVICE | `backend/src/services/ValidationService.ts` (mock) |
| SISTEMI SW AP | `backend/src/routes/interfacciaSistemiSwAp.ts` (REST/CSV) |
| DBMS MySQL | `backend/src/db/connessioneMySQL.ts` (pool mysql2) |

## Prerequisiti

- [Node.js](https://nodejs.org) v18 o superiore (include npm)
- MySQL Server 8.x
- MySQL installato in `/usr/local/mysql` (macOS) o disponibile nel PATH

## Installazione

### 1. Clona il repository

```bash
git clone <url-repository>
cd SmartMobility
```

### 2. Crea il database

```bash
/usr/local/mysql/bin/mysql -u root -p < database/schema.sql
```

### 3. Configura il backend

```bash
cd backend
cp .env.example .env
```

Apri `backend/.env` e imposta almeno:

```env
DB_PASSWORD=la_tua_password_mysql
JWT_SECRET=stringa_segreta_lunga
```

### 4. Installa le dipendenze

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 5. Popola il database con i dati demo

```bash
cd backend
npm run seed
```

## Avvio in locale

Apri **due terminali separati**:

**Terminale 1 — Backend (porta 3001):**
```bash
cd backend
npm run dev
```

**Terminale 2 — Frontend (porta 5173):**
```bash
cd frontend
npm run dev
```

Apri il browser su **http://localhost:5173**

## Credenziali demo

| Ruolo | Identificatore | Password |
|-------|---------------|----------|
| Utente | `mario.rossi@zootropolis.it` | `SmartMobility2024!` |
| Operatore | `OP001` | `SmartMobility2024!` |
| Amministrazione Pubblica | `Mobilità Sostenibile` | `SmartMobility2024!` |

## Struttura del progetto

```
SmartMobility/
├── frontend/            # Frontend React
│   └── src/
│       ├── pages/       # utente, operatore, ap (+ Login, Register)
│       ├── components/  # mappa, pannelli, gate carta d'identità
│       ├── hooks/       # es. useCountdown
│       ├── i18n/        # traduzioni IT/EN
│       └── App.tsx
├── backend/             # Backend Express
│   └── src/
│       ├── controllo/   # business logic (CONTROLLO)
│       ├── routes/      # API REST (incl. interfacciaSistemiSwAp.ts)
│       ├── services/    # adapter black-box (OSRM, Validation)
│       ├── db/          # connessioneMySQL.ts (pool)
│       ├── middleware/  # auth
│       ├── seed.ts
│       └── index.ts
└── database/
    └── schema.sql       # schema MySQL
```

## Variabili d'ambiente

Il file `backend/.env` (non incluso nel repository) deve contenere:

| Variabile | Descrizione |
|-----------|-------------|
| `DB_HOST` | Host MySQL (default: `localhost`) |
| `DB_USER` | Utente MySQL (default: `root`) |
| `DB_PASSWORD` | Password MySQL |
| `DB_NAME` | Nome database (default: `smart_mobility`) |
| `JWT_SECRET` | Chiave segreta per JWT |
| `TOKEN_ENCRYPTION_KEY` | Chiave AES-256-GCM per tokenCircuitoBancario (64 char hex) |
| `PORT` | Porta backend (default: `3001`) |
| `OSRM_URL` | URL servizio routing (default: OSRM pubblico) |
| `OSRM_MOCK` | `true` per percorsi simulati senza OSRM |

Il file `backend/.env.example` contiene un template con valori di default.
