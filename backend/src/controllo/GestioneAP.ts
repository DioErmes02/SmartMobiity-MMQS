/**
 * CONTROLLO – GestioneAP
 * UC-19  VisualizzaCO2Risparmiata
 * UC-20  VisualizzaNumeroCorse
 * UC-21  VisualizzaPuntiInteresseStrategico
 * UC-22  VisualizzaTransitiTratteStradali
 *
 * CO₂ model (stima):
 *   distanza_km = durata_viaggio_ore × velocità_media_kmh
 *   CO₂_salvata_g = distanza_km × fattore_emissione_gPerKm  (veicolo privato evitato)
 *
 * Velocità medie urbane:   auto 30 km/h | scooter 25 km/h | bici 15 km/h
 * Emissioni medie evitate: auto 120 g/km | scooter 80 g/km | bici 120 g/km
 *   (bici → si assume che l'utente avrebbe usato l'auto)
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';

// ── Costanti del modello CO₂ ────────────────────────────────

const VELOCITA_MEDIA_KMH: Record<string, number>  = { auto: 30, scooter: 25, bici: 15 };
const CO2_EVITATA_G_KM:   Record<string, number>  = { auto: 120, scooter: 80, bici: 120 };

// ── Tipi di risposta ────────────────────────────────────────

export interface CO2PerTipologia {
  tipologia:   string;
  numCorse:    number;
  distanzaKm:  number;
  co2KgSalvata: number;
}

export interface CO2Report {
  totaleCO2Kg:  number;
  numCorseTotali: number;
  perTipologia: CO2PerTipologia[];
}

export interface GiornoCorse {
  giorno:    string;   // YYYY-MM-DD
  auto:      number;
  bici:      number;
  scooter:   number;
  totale:    number;
}

export interface CorseReport {
  totale:      number;
  perTipologia: Record<string, number>;
  perGiorno:   GiornoCorse[];
}

// ── UC-19: CO₂ risparmiata (tutte le corse completate) ──────

export async function calcolaCO2Risparmiata(): Promise<CO2Report> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT
         m.tipologia,
         COUNT(c.IDCorsa)                                           AS numCorse,
         COALESCE(
           SUM(TIMESTAMPDIFF(MINUTE, c.inizioCorsa, c.fineCorsa)), 0
         )                                                          AS minTotali
       FROM Corsa c
       JOIN Mezzo m ON m.IDMezzo = c.IDMezzo
       WHERE c.statoCorsa = 'terminata'
         AND c.fineCorsa IS NOT NULL
       GROUP BY m.tipologia`,
    );

    let totaleCO2Kg    = 0;
    let numCorseTotali = 0;
    const perTipologia: CO2PerTipologia[] = [];

    for (const r of rows) {
      const tip       = r.tipologia as string;
      const minTot    = Number(r.minTotali);
      const distKm    = (minTot / 60) * (VELOCITA_MEDIA_KMH[tip] ?? 20);
      const co2Kg     = distKm * (CO2_EVITATA_G_KM[tip] ?? 100) / 1000;

      totaleCO2Kg    += co2Kg;
      numCorseTotali += Number(r.numCorse);

      perTipologia.push({
        tipologia:    tip,
        numCorse:     Number(r.numCorse),
        distanzaKm:   Math.round(distKm * 10) / 10,
        co2KgSalvata: Math.round(co2Kg * 100) / 100,
      });
    }

    return {
      totaleCO2Kg:    Math.round(totaleCO2Kg * 100) / 100,
      numCorseTotali,
      perTipologia,
    };
  } finally {
    conn.release();
  }
}

// ── UC-21: punti di interesse strategico ────────────────────

export interface PuntoInteresse {
  IDPunto:  string;
  nome:     string;
  tipo:     string;
  lat:      number;
  lon:      number;
}

export async function getPuntiInteresse(): Promise<PuntoInteresse[]> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT IDPunto, nome, tipo,
              ST_Y(posizione) AS lat,
              ST_X(posizione) AS lon
         FROM PuntoInteresseStrategico
        ORDER BY tipo, nome`,
    );
    return rows.map(r => ({
      IDPunto: r.IDPunto,
      nome:    r.nome,
      tipo:    r.tipo,
      lat:     Number(r.lat),
      lon:     Number(r.lon),
    }));
  } finally {
    conn.release();
  }
}

// ── UC-22: transiti tratte stradali ─────────────────────────

export interface TrattaTransiti {
  IDTratta:     string;
  nome:         string;
  startLat:     number;
  startLon:     number;
  endLat:       number;
  endLon:       number;
  numTransiti:  number;
}

export async function getTransitiTratte(
  dataInizio: string,
  dataFine:   string,
  soglia:     number,
): Promise<TrattaTransiti[]> {
  const conn = await pool.getConnection();
  try {
    // Conta le Corsa (via PercorsoFormaCorsa) il cui Percorso interseca
    // (MBRIntersects) con la tratta, filtrate per arco temporale.
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT
         t.IDTratta, t.nome,
         t.startLat, t.startLon, t.endLat, t.endLon,
         COUNT(DISTINCT c.IDCorsa) AS numTransiti
       FROM TrattaStradalePredefinita t
       LEFT JOIN Percorso p
         ON MBRIntersects(t.tracciato, p.tracciatoGPS)
       LEFT JOIN PercorsoFormaCorsa pfc
         ON pfc.IDPercorso = p.IDPercorso
       LEFT JOIN Corsa c
         ON c.IDCorsa = pfc.IDCorsa
        AND c.inizioCorsa BETWEEN ? AND CONCAT(?, ' 23:59:59')
       GROUP BY t.IDTratta, t.nome, t.startLat, t.startLon, t.endLat, t.endLon
       HAVING numTransiti >= ?
       ORDER BY numTransiti DESC`,
      [dataInizio, dataFine, soglia],
    );
    return rows.map(r => ({
      IDTratta:    r.IDTratta,
      nome:        r.nome,
      startLat:    Number(r.startLat),
      startLon:    Number(r.startLon),
      endLat:      Number(r.endLat),
      endLon:      Number(r.endLon),
      numTransiti: Number(r.numTransiti),
    }));
  } finally {
    conn.release();
  }
}

// Tutte le tratte (senza soglia) per inizializzare la mappa
export async function getTutteLeTratte(): Promise<TrattaTransiti[]> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT IDTratta, nome, startLat, startLon, endLat, endLon, 0 AS numTransiti
         FROM TrattaStradalePredefinita ORDER BY nome`,
    );
    return rows.map(r => ({
      IDTratta:    r.IDTratta,
      nome:        r.nome,
      startLat:    Number(r.startLat),
      startLon:    Number(r.startLon),
      endLat:      Number(r.endLat),
      endLon:      Number(r.endLon),
      numTransiti: 0,
    }));
  } finally {
    conn.release();
  }
}

// ── UC-20: numero corse con filtri ──────────────────────────

export async function getNumeroCorse(
  dataInizio: string,
  dataFine:   string,
  tipologia?: string,
): Promise<CorseReport> {
  const conn = await pool.getConnection();
  try {
    // Totale e breakdown per tipologia
    const [righe] = await conn.execute<RowDataPacket[]>(
      `SELECT
         m.tipologia,
         COUNT(c.IDCorsa) AS numCorse
       FROM Corsa c
       JOIN Mezzo m ON m.IDMezzo = c.IDMezzo
       WHERE c.inizioCorsa BETWEEN ? AND CONCAT(?, ' 23:59:59')
         ${tipologia ? 'AND m.tipologia = ?' : ''}
       GROUP BY m.tipologia`,
      tipologia ? [dataInizio, dataFine, tipologia] : [dataInizio, dataFine],
    );

    const perTipologia: Record<string, number> = { auto: 0, bici: 0, scooter: 0 };
    let totale = 0;
    for (const r of righe) {
      perTipologia[r.tipologia] = Number(r.numCorse);
      totale += Number(r.numCorse);
    }

    // Serie temporale per andamento giornaliero
    const [serie] = await conn.execute<RowDataPacket[]>(
      `SELECT
         DATE(c.inizioCorsa)  AS giorno,
         m.tipologia,
         COUNT(c.IDCorsa)     AS numCorse
       FROM Corsa c
       JOIN Mezzo m ON m.IDMezzo = c.IDMezzo
       WHERE c.inizioCorsa BETWEEN ? AND CONCAT(?, ' 23:59:59')
         ${tipologia ? 'AND m.tipologia = ?' : ''}
       GROUP BY giorno, m.tipologia
       ORDER BY giorno ASC`,
      tipologia ? [dataInizio, dataFine, tipologia] : [dataInizio, dataFine],
    );

    // Aggrega per giorno
    const giornoMap = new Map<string, GiornoCorse>();
    for (const r of serie) {
      const g = r.giorno instanceof Date
        ? r.giorno.toISOString().slice(0, 10)
        : String(r.giorno);
      if (!giornoMap.has(g)) {
        giornoMap.set(g, { giorno: g, auto: 0, bici: 0, scooter: 0, totale: 0 });
      }
      const entry = giornoMap.get(g)!;
      const n     = Number(r.numCorse);
      const tip   = String(r.tipologia) as 'auto' | 'bici' | 'scooter';
      if (tip === 'auto' || tip === 'bici' || tip === 'scooter') entry[tip] = n;
      entry.totale += n;
    }

    return {
      totale,
      perTipologia,
      perGiorno: Array.from(giornoMap.values()),
    };
  } finally {
    conn.release();
  }
}
