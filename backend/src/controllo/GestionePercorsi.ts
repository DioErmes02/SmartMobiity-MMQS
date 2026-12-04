// ============================================================
//  CONTROLLO – GestionePercorsi
//  UC-5 TrovaPercorso + UC-6 CalcolaStimaCosto
//
//  Calcola percorso standard e ottimizzato tramite OSRM
//  (MAP & GPS SERVICE). Il percorso ottimizzato aggira
//  automaticamente le zone critiche (IIN-4, definizione doc).
//  Calcola la stima del costo in base alla tipologia del mezzo,
//  ai minuti residui del piano e al saldo crediti bonus.
// ============================================================

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';
import { calcolaPercorsiOsrm, type Coordinata, type OsrmRoute } from '../services/OsrmService';

// ── Tariffe base per minuto (€) per tipologia di mezzo ───────
const TARIFFA_MIN: Record<string, number> = {
  auto:    0.30,
  scooter: 0.22,
  bici:    0.14,
};

// ── Tipi di output ────────────────────────────────────────────

export interface StimaCosto {
  tariffaPerMinuto: number;
  minutiStimati:    number;
  costoBase:        number;   // senza sconti
  minutiUsatiDaPiano: number;
  scontoMinuti:     number;
  scontoBonus:      number;
  costoFinale:      number;
}

export interface PercorsoCalcolato {
  tipo:         'standard' | 'ottimizzato';
  durata:       number;    // secondi
  distanza:     number;    // metri
  geometria:    OsrmRoute['geometry'];
  zoneEvitate:  number;
  stimaCosto:   StimaCosto;
}

export interface RisultatoPercorsi {
  standard:     PercorsoCalcolato;
  ottimizzato:  PercorsoCalcolato;
}

// ── Helper: build stima costo (UC-6) ─────────────────────────

function calcolaStima(
  durataSecondi: number,
  tipologia:     string,
  minutiResidui: number,
  saldoBonus:    number,
): StimaCosto {
  const tariffa       = TARIFFA_MIN[tipologia] ?? 0.20;
  const minutiStimati = durataSecondi / 60;
  const costoBase     = minutiStimati * tariffa;

  // Prima il CREDITO BONUS, poi i MINUTI del piano sul residuo (UC-8 step 13).
  const scontoBonus     = Math.min(saldoBonus, costoBase);
  const costoDopoBonus  = Math.max(0, costoBase - scontoBonus);

  const minutiCopribili = Math.min(minutiResidui, minutiStimati);
  const scontoMinuti    = Math.min(costoDopoBonus, minutiCopribili * tariffa);
  const minutiUsati     = tariffa > 0 ? scontoMinuti / tariffa : 0;
  const costoFinale     = Math.max(0, costoDopoBonus - scontoMinuti);

  return {
    tariffaPerMinuto:   round2(tariffa),
    minutiStimati:      Math.round(minutiStimati),
    costoBase:          round2(costoBase),
    minutiUsatiDaPiano: Math.round(minutiUsati),
    scontoMinuti:       round2(scontoMinuti),
    scontoBonus:        round2(scontoBonus),
    costoFinale:        round2(costoFinale),
  };
}

function round2(n: number) { return Math.round(n * 100) / 100; }

// ── Verifica intersezione route con zone critiche (IIN-4) ─────
// Restituisce il numero di zone critiche che il percorso attraversa.

async function contaZoneCriticheIntersezione(geometriaGeoJson: OsrmRoute['geometry']): Promise<number> {
  if (!geometriaGeoJson.coordinates.length) return 0;
  const conn = await pool.getConnection();
  try {
    // Costruiamo la LineString WKT dal tracciato OSRM (coordinate: [lon, lat])
    const punti  = geometriaGeoJson.coordinates
      .map(([lo, la]) => `${lo} ${la}`)
      .join(',');
    const wkt    = `LINESTRING(${punti})`;

    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS n
       FROM Zona
       WHERE tipo = 'critica'
         AND ST_Intersects(coordinate, ST_GeomFromText(?))`,
      [wkt],
    );
    return (rows[0]?.n as number) ?? 0;
  } catch {
    // Se non ci sono zone nel DB o errore spaziale, restituiamo 0
    return 0;
  } finally {
    conn.release();
  }
}

// ── Query dati utente e mezzo ─────────────────────────────────

async function getDatiUtente(userId: string) {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      'SELECT minutiResidui, saldoCreditoBonus FROM Utente WHERE IDUtente = ?',
      [userId],
    );
    return rows[0] ?? null;
  } finally {
    conn.release();
  }
}

async function getTipologiaMezzo(IDMezzo: string): Promise<string | null> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      'SELECT tipologia FROM Mezzo WHERE IDMezzo = ?',
      [IDMezzo],
    );
    return (rows[0]?.tipologia as string) ?? null;
  } finally {
    conn.release();
  }
}

// ── Funzione principale ───────────────────────────────────────

/**
 * UC-5 TrovaPercorso – step 2: calcola percorso standard e ottimizzato.
 * UC-6 CalcolaStimaCosto – step 2: calcola il costo stimato per entrambi.
 *
 * Il percorso ottimizzato:
 * - usa la route alternativa di OSRM (se disponibile)
 * - conta le zone critiche evitate rispetto allo standard (IIN-4)
 */
export async function calcolaPercorsi(
  userId:          string,
  partenza:        Coordinata,
  destinazione:    Coordinata,
  IDMezzo:         string,
): Promise<RisultatoPercorsi> {

  const [tipologia, utente] = await Promise.all([
    getTipologiaMezzo(IDMezzo),
    getDatiUtente(userId),
  ]);

  if (!tipologia) throw new Error('Mezzo non trovato.');

  const profilo = tipologia === 'bici' ? 'cycling' : 'driving';
  const routes  = await calcolaPercorsiOsrm(partenza, destinazione, profilo);

  const minutiResidui = (utente?.minutiResidui as number) ?? 0;
  const saldoBonus    = (utente?.saldoCreditoBonus as number) ?? 0;

  // Conta le zone critiche attraversate da ciascuna route OSRM (IIN-4)
  const zoneCritiche = await Promise.all(
    routes.map(r => contaZoneCriticheIntersezione(r.geometry)),
  );

  // STANDARD = percorso principale OSRM (minor tempo, senza vincoli sulle zone)
  const routeStd = routes[0];
  const zoneStd  = zoneCritiche[0];

  // OTTIMIZZATO (per definizione): minor tempo di percorrenza tra le route che
  // NON attraversano alcuna zona critica. OSRM ordina le route per durata
  // crescente, quindi la prima route "pulita" è anche la più veloce tra quelle
  // valide. Se nessuna route evita le zone critiche, si ripiega sullo standard.
  let idxOtt = routes.findIndex((_, i) => zoneCritiche[i] === 0);
  if (idxOtt === -1) idxOtt = 0;

  const routeOtt = routes[idxOtt];

  const standard: PercorsoCalcolato = {
    tipo:        'standard',
    durata:      routeStd.duration,
    distanza:    routeStd.distance,
    geometria:   routeStd.geometry,
    zoneEvitate: 0,
    stimaCosto:  calcolaStima(routeStd.duration, tipologia, minutiResidui, saldoBonus),
  };

  const ottimizzato: PercorsoCalcolato = {
    tipo:        'ottimizzato',
    durata:      routeOtt.duration,
    distanza:    routeOtt.distance,
    geometria:   routeOtt.geometry,
    // numero di zone critiche aggirate rispetto allo standard
    zoneEvitate: Math.max(0, zoneStd - zoneCritiche[idxOtt]),
    stimaCosto:  calcolaStima(routeOtt.duration, tipologia, minutiResidui, saldoBonus),
  };

  return { standard, ottimizzato };
}
