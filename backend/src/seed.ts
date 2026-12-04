/**
 * Script di seed del database Smart Mobility.
 * Inserisce: Utente, Operatore, AP, Flotta mezzi, POI, Tratte stradali, Corse demo.
 *
 * Esecuzione: npm run seed  (dalla cartella /server)
 *
 * Credenziali di test:
 *   Utente:    mario.rossi@zootropolis.it  /  SmartMobility2024!
 *   Operatore: OP001                        /  SmartMobility2024!
 *   AP:        Mobilità Sostenibile         /  SmartMobility2024!
 */

import dotenv from 'dotenv';
import mysql, { RowDataPacket } from 'mysql2/promise';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { encryptToken } from './controllo/GestionePagamenti';

dotenv.config();

const PASSWORD    = 'SmartMobility2024!';
const SALT_ROUNDS = 10;

// Centro di Zootropolis (Milano Duomo come riferimento)
const CENTER = { lat: 45.4654, lon: 9.1866 };

// Flotta: [tipologia, stato, modello, targa, autonomia, batteria, dLat, dLon]
const FLOTTA: [string, string, string, string, number, number, number, number][] = [
  ['auto',    'disponibile', 'Fiat 500e',      'ZT001AA', 180, 92, +0.0120, -0.0080],
  ['auto',    'disponibile', 'Renault Zoe',    'ZT002BB', 240, 78, -0.0090, +0.0130],
  ['auto',    'disponibile', 'Peugeot e-208',  'ZT003CC', 210, 65, +0.0060, +0.0200],
  ['auto',    'disponibile', 'Fiat 500e',      'ZT004DD', 180, 88, -0.0050, -0.0160],
  ['auto',    'inAnomalia',  'Renault Zoe',    'ZT005EE', 110, 42, +0.0200, +0.0040],
  ['bici',    'disponibile', 'BikePRO S',      'ZT006FF',  55, 95, -0.0140, +0.0070],
  ['bici',    'disponibile', 'BikePRO S',      'ZT007GG',  48, 82, +0.0080, -0.0120],
  ['bici',    'disponibile', 'UrbanGo 3',      'ZT008HH',  60, 100,+0.0180, +0.0100],
  ['bici',    'disponibile', 'UrbanGo 3',      'ZT009II',  35, 60, -0.0030, +0.0240],
  ['bici',    'prenotato',   'BikePRO S',      'ZT010LL',  50, 74, -0.0170, -0.0050],
  ['scooter', 'disponibile', 'Askoll ES3',     'ZT011MM', 100, 90, +0.0100, -0.0050],
  ['scooter', 'disponibile', 'Niu MQi+ Sport', 'ZT012NN', 120, 85, -0.0070, +0.0090],
  ['scooter', 'disponibile', 'Askoll ES3',     'ZT013OO',  95, 72, +0.0040, +0.0170],
  ['scooter', 'disponibile', 'Niu MQi+ Sport', 'ZT014PP', 115, 95, +0.0160, -0.0110],
  ['scooter', 'inUso',       'Askoll ES3',     'ZT015QQ',  80, 55, -0.0110, +0.0180],
];

// ── Punti di interesse strategico (UC-21) ───────────────────
// [nome, tipo, lat, lon]
const PUNTI_INTERESSE: [string, string, number, number][] = [
  ['Piazza Duomo',                 'piazza',      45.4641, 9.1919],
  ['Stazione Centrale',            'stazione',    45.4862, 9.2045],
  ['Università Statale di Milano', 'università',  45.4588, 9.1955],
  ['Università Bocconi',           'università',  45.4500, 9.1873],
  ['Piazza Gae Aulenti',           'piazza',      45.4843, 9.1888],
  ['Piazza della Repubblica',      'piazza',      45.4794, 9.1991],
  ['Policlinico di Milano',        'ospedale',    45.4573, 9.2003],
  ['Metro M1 Loreto',              'metro',       45.4822, 9.2232],
];

// ── Tratte stradali predefinite (UC-22) ─────────────────────
// [nome, startLat, startLon, endLat, endLon]
const TRATTE: [string, number, number, number, number][] = [
  ['Corso Buenos Aires',      45.4654, 9.2098, 45.4820, 9.2070],
  ['Via Vittor Pisani',       45.4794, 9.1991, 45.4862, 9.2045],
  ['Corso Venezia',           45.4641, 9.1919, 45.4730, 9.2083],
  ['Via Torino',              45.4641, 9.1919, 45.4600, 9.1820],
  ['Corso Sempione',          45.4784, 9.1728, 45.4843, 9.1888],
  ['Via Monte Napoleone',     45.4675, 9.1960, 45.4730, 9.2000],
  ['Viale Tunisia',           45.4794, 9.1991, 45.4822, 9.2232],
  ['Corso di Porta Romana',   45.4571, 9.1900, 45.4641, 9.1919],
];

// ── Percorsi demo (UC-22): tracciati GPS che intersecano le tratte ──
// [wkt_linestring]  (coordinate: lon lat, SRID 0)
const PERCORSI_WKT: string[] = [
  // Duomo → Stazione Centrale (via Vittor Pisani e Venezia)
  'LINESTRING(9.1919 45.4641, 9.1960 45.4700, 9.1991 45.4794, 9.2045 45.4862)',
  // Bocconi → Piazza Repubblica (via Torino + Venezia)
  'LINESTRING(9.1873 45.4500, 9.1820 45.4600, 9.1919 45.4641, 9.1991 45.4794)',
  // Loreto → Duomo (Corso Buenos Aires + Venezia)
  'LINESTRING(9.2232 45.4822, 9.2070 45.4820, 9.2083 45.4730, 9.1919 45.4641)',
  // Gae Aulenti → Duomo (Sempione + centro)
  'LINESTRING(9.1888 45.4843, 9.1728 45.4784, 9.1866 45.4700, 9.1919 45.4641)',
  // Statale → Monte Napoleone
  'LINESTRING(9.1955 45.4588, 9.1919 45.4641, 9.1960 45.4675, 9.2000 45.4730)',
  // Via Torino → Repubblica
  'LINESTRING(9.1820 45.4600, 9.1919 45.4641, 9.1960 45.4700, 9.1991 45.4794)',
  // Buenos Aires → Viale Tunisia
  'LINESTRING(9.2098 45.4654, 9.2070 45.4820, 9.1991 45.4794, 9.2232 45.4822)',
];

// ── Zone (UC-23) ────────────────────────────────────────────
// Poligoni in coordinate "lon lat" (SRID 0), anello chiuso (primo = ultimo vertice).
// Designate (Operatore): erogano credito bonus al rilascio (IQ-3, IIN-4).
// Critiche (AP): vengono escluse/aggirate dal percorso ottimizzato (IIN-4).
const ZONE_DESIGNATE: [string, string][] = [
  ['Zona Designata Duomo',
   'POLYGON((9.1880 45.4610, 9.1960 45.4610, 9.1960 45.4670, 9.1880 45.4670, 9.1880 45.4610))'],
  ['Zona Designata Sempione',
   'POLYGON((9.1700 45.4680, 9.1800 45.4680, 9.1800 45.4760, 9.1700 45.4760, 9.1700 45.4680))'],
];
const ZONE_CRITICHE: [string, string][] = [
  ['Zona Critica Centro Storico',
   'POLYGON((9.1800 45.4580, 9.1860 45.4580, 9.1860 45.4640, 9.1800 45.4640, 9.1800 45.4580))'],
  ['Zona Critica Porta Venezia',
   'POLYGON((9.2000 45.4700, 9.2100 45.4700, 9.2100 45.4780, 9.2000 45.4780, 9.2000 45.4700))'],
];

// Corse demo: [durataMin, giornoOffset, targetTarga]
// giornoOffset negativo = N giorni fa
const CORSE_DEMO: [number, number, string, string][] = [
  [22, -1,  'ZT001AA', 'auto'],
  [14, -3,  'ZT006FF', 'bici'],
  [18, -5,  'ZT011MM', 'scooter'],
  [30, -7,  'ZT002BB', 'auto'],
  [12, -10, 'ZT012NN', 'scooter'],
  [25, -12, 'ZT003CC', 'auto'],
  [16, -15, 'ZT007GG', 'bici'],
];

async function seed() {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST     || 'localhost',
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME     || 'smart_mobility',
  });

  // ── Pulizia (idempotenza): svuota tutte le tabelle prima di reinserire ──
  // Evita duplicati se il seed viene eseguito più volte.
  console.log('🧹 Pulizia dati esistenti...');
  const TABELLE = [
    'Pagamento', 'CreditoBonus', 'DocumentazioneMultimediale', 'PercorsoFormaCorsa',
    'Notifica', 'Prenotazione', 'Corsa', 'Percorso', 'Segnalazione', 'Anomalia',
    'Manutenzione', 'UtenteInteressatoAZona', 'OperatoreMonitoraAnomalia',
    'OperatoreRevisionaManutenzione', 'OperatoreControllaSegnalazione', 'APConsultaReportAP',
    'MetodoDiPagamento', 'Documento', 'Zona', 'PuntoInteresseStrategico',
    'TrattaStradalePredefinita', 'ReportAP', 'Mezzo', 'Utente', 'Operatore', 'AP',
    'PianoTariffario',
  ];
  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of TABELLE) await conn.query(`TRUNCATE TABLE \`${t}\``);
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');

  console.log('🔐 Generazione hash password...');
  const hash = await bcrypt.hash(PASSWORD, SALT_ROUNDS);

  // ── Piani tariffari ─────────────────────────────────────────
  console.log('📋 Inserimento piani tariffari...');
  const piani = [
    [uuidv4(), 'Piano Base',    5.90,  30],
    [uuidv4(), 'Piano Smart',   9.90,  60],
    [uuidv4(), 'Piano Premium', 15.90, 120],
  ];
  for (const [id, desc, costo, min] of piani) {
    await conn.execute(
      `INSERT IGNORE INTO PianoTariffario (IDPianoTariffario, descrizione, costo, minutiInclusi)
       VALUES (?, ?, ?, ?)`,
      [id, desc, costo, min],
    );
  }

  // ── Attori ──────────────────────────────────────────────────
  const IDUtenteDemo = uuidv4();
  await conn.execute(
    `INSERT IGNORE INTO Utente (IDUtente, nome, cognome, email, password, saldoCreditoBonus)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [IDUtenteDemo, 'Mario', 'Rossi', 'mario.rossi@zootropolis.it', hash, 5.50],
  );

  // Documento carta d'identità valido per l'utente demo (coerenza con la registrazione)
  const scadenzaCI = new Date();
  scadenzaCI.setFullYear(scadenzaCI.getFullYear() + 10);
  await conn.execute(
    `INSERT IGNORE INTO Documento (IDDocumento, tipo, scadenza, statoValidazione, IDUtente)
     VALUES (?, 'cartaIdentita', ?, 'valido', ?)`,
    ['CADEMO12345', scadenzaCI.toISOString().split('T')[0], IDUtenteDemo],
  );

  await conn.execute(
    `INSERT IGNORE INTO Operatore (IDOperatore, matricola, password)
     VALUES (?, ?, ?)`,
    [uuidv4(), 'OP001', hash],
  );

  await conn.execute(
    `INSERT IGNORE INTO AP (IDAP, dipartimento, password)
     VALUES (?, ?, ?)`,
    [uuidv4(), 'Mobilità Sostenibile', hash],
  );

  // Recupera gli ID effettivi (l'INSERT IGNORE può aver saltato righe già presenti)
  const [[opRow]] = await conn.query<RowDataPacket[]>(
    `SELECT IDOperatore FROM Operatore WHERE matricola = 'OP001'`,
  );
  const [[apRow]] = await conn.query<RowDataPacket[]>(
    `SELECT IDAP FROM AP WHERE dipartimento = 'Mobilità Sostenibile'`,
  );
  const IDOperatoreDemo = (opRow as RowDataPacket).IDOperatore as string;
  const IDAPDemo        = (apRow as RowDataPacket).IDAP as string;

  // ── Metodo di pagamento demo (IIN-2: token cifrato con AES-256-GCM) ──
  const tokenDemo      = 'tok_demo_visa_4242424242424242';
  const tokenCifrato   = encryptToken(tokenDemo);
  const IDMetodoDemo   = uuidv4();
  const scadenzaMetodo = new Date();
  scadenzaMetodo.setFullYear(scadenzaMetodo.getFullYear() + 3);
  await conn.execute(
    `INSERT IGNORE INTO MetodoDiPagamento
       (IDMetodoDiPagamento, scadenza, tokenCircuitoBancario, predefinito, IDUtente)
     VALUES (?, ?, ?, 1, ?)`,
    [IDMetodoDemo, scadenzaMetodo.toISOString().split('T')[0], tokenCifrato, IDUtenteDemo],
  );

  // ── Flotta mezzi ────────────────────────────────────────────
  console.log('🚗 Inserimento flotta mezzi...');
  for (const [tipo, stato, modello, targa, autonomia, batteria, dLat, dLon] of FLOTTA) {
    const lat = CENTER.lat + dLat;
    const lon = CENTER.lon + dLon;
    await conn.execute(
      `INSERT IGNORE INTO Mezzo
         (IDMezzo, tipologia, stato, modello, targa, autonomia, livelloBatteria, posizione)
       VALUES (?, ?, ?, ?, ?, ?, ?, ST_GeomFromText(?))`,
      [uuidv4(), tipo, stato, modello, targa, autonomia, batteria, `POINT(${lon} ${lat})`],
    );
  }

  // ── Zone designate e critiche (UC-23, IIN-4, IQ-3) ──────────
  console.log('🗺️  Inserimento zone designate e critiche...');
  for (const [nome, wkt] of ZONE_DESIGNATE) {
    await conn.execute(
      `INSERT IGNORE INTO Zona (IDZona, nome, coordinate, tipo, IDOperatore)
       VALUES (?, ?, ST_GeomFromText(?), 'designata', ?)`,
      [uuidv4(), nome, wkt, IDOperatoreDemo],
    );
  }
  for (const [nome, wkt] of ZONE_CRITICHE) {
    await conn.execute(
      `INSERT IGNORE INTO Zona (IDZona, nome, coordinate, tipo, IDAP)
       VALUES (?, ?, ST_GeomFromText(?), 'critica', ?)`,
      [uuidv4(), nome, wkt, IDAPDemo],
    );
  }

  // ── Punti di interesse strategico (UC-21) ───────────────────
  console.log('📍 Inserimento punti di interesse...');
  for (const [nome, tipo, lat, lon] of PUNTI_INTERESSE) {
    await conn.execute(
      `INSERT IGNORE INTO PuntoInteresseStrategico (IDPunto, nome, tipo, posizione)
       VALUES (?, ?, ?, ST_GeomFromText(?))`,
      [uuidv4(), nome, tipo, `POINT(${lon} ${lat})`],
    );
  }

  // ── Tratte stradali predefinite (UC-22) ─────────────────────
  console.log('🛣️  Inserimento tratte stradali...');
  for (const [nome, sLat, sLon, eLat, eLon] of TRATTE) {
    await conn.execute(
      `INSERT IGNORE INTO TrattaStradalePredefinita
         (IDTratta, nome, tracciato, startLat, startLon, endLat, endLon)
       VALUES (?, ?, ST_GeomFromText(?), ?, ?, ?, ?)`,
      [
        uuidv4(), nome,
        `LINESTRING(${sLon} ${sLat}, ${eLon} ${eLat})`,
        sLat, sLon, eLat, eLon,
      ],
    );
  }

  // ── Corse demo + Percorsi (UC-19, UC-20, UC-22) ─────────────
  console.log('🏁 Inserimento corse demo...');

  // Recupera IDs dei mezzi per le corse demo
  const [mezziRows] = await conn.execute<RowDataPacket[]>(
    `SELECT IDMezzo, targa FROM Mezzo WHERE targa IN (${CORSE_DEMO.map(() => '?').join(',')})`,
    CORSE_DEMO.map(c => c[2]),
  );
  const mezzoByTarga = Object.fromEntries(
    (mezziRows as RowDataPacket[]).map(r => [r.targa, r.IDMezzo]),
  );

  for (let i = 0; i < CORSE_DEMO.length; i++) {
    const [durataMin, giornoOffset, targa] = CORSE_DEMO[i];
    const IDMezzo = mezzoByTarga[targa];
    if (!IDMezzo) continue;

    const inizio = new Date();
    inizio.setDate(inizio.getDate() + giornoOffset);
    inizio.setHours(9 + i, 0, 0, 0);
    const fine = new Date(inizio.getTime() + durataMin * 60_000);

    const IDCorsa = uuidv4();
    await conn.execute(
      `INSERT IGNORE INTO Corsa
         (IDCorsa, statoCorsa, inizioCorsa, fineCorsa, costo, IDUtente, IDMezzo)
       VALUES (?, 'terminata', ?, ?, ?, ?, ?)`,
      [IDCorsa, inizio, fine, (durataMin * 0.22).toFixed(2), IDUtenteDemo, IDMezzo],
    );

    // Percorso associato (se disponibile)
    if (i < PERCORSI_WKT.length) {
      const IDPercorso = uuidv4();
      const wkt = PERCORSI_WKT[i];
      await conn.execute(
        `INSERT IGNORE INTO Percorso (IDPercorso, tipo, tracciatoGPS)
         VALUES (?, 'standard', ST_GeomFromText(?))`,
        [IDPercorso, wkt],
      );
      await conn.execute(
        `INSERT IGNORE INTO PercorsoFormaCorsa (IDPercorso, IDCorsa)
         VALUES (?, ?)`,
        [IDPercorso, IDCorsa],
      );
    }
  }

  console.log('\n✅ Seed completato! Credenziali di test:');
  console.log('   Utente:    mario.rossi@zootropolis.it  /  SmartMobility2024!');
  console.log('   Operatore: OP001                        /  SmartMobility2024!');
  console.log('   AP:        Mobilità Sostenibile         /  SmartMobility2024!');
  console.log(`\n🗺️  Centro Zootropolis: lat=${CENTER.lat}, lon=${CENTER.lon}`);
  console.log(`   ${FLOTTA.filter(v => v[1] === 'disponibile').length} mezzi disponibili inseriti.`);
  console.log(`   ${PUNTI_INTERESSE.length} punti di interesse inseriti.`);
  console.log(`   ${TRATTE.length} tratte stradali inserite.`);
  console.log(`   ${ZONE_DESIGNATE.length} zone designate e ${ZONE_CRITICHE.length} zone critiche inserite.`);
  console.log(`   ${CORSE_DEMO.length} corse demo inserite.`);

  await conn.end();
}

seed().catch(err => {
  console.error('❌ Errore durante il seed:', err);
  process.exit(1);
});
