// ============================================================
//  CONTROLLO – GestioneMezzi
//  UC-2 VisualizzaMezzi / UC-3 VisualizzaCaratteristicheMezzo
//
//  Fornisce i mezzi disponibili entro un raggio configurabile,
//  con filtro opzionale per tipologia (IF-UT.1, IF-UT.4).
//  Restituisce posizione e autonomia aggiornate (IIN-3).
//  Distanza calcolata con formula Haversine in MySQL.
// ============================================================

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';

export interface MezzoConDistanza {
  IDMezzo:         string;
  tipologia:       'auto' | 'bici' | 'scooter';
  stato:           string;
  modello:         string;
  targa:           string;
  autonomia:       number;
  livelloBatteria: number;
  lat:             number;
  lon:             number;
  distanzaKm:      number;
}

// Frammento SQL Haversine (distanza in km tra POINT(lon lat) e parametri)
// Convenzione colonna: ST_X = lon, ST_Y = lat
const HAVERSINE_KM = `
  6371 * 2 * ASIN(SQRT(
    POW(SIN((RADIANS(ST_Y(posizione)) - RADIANS(?)) / 2), 2) +
    COS(RADIANS(?)) * COS(RADIANS(ST_Y(posizione))) *
    POW(SIN((RADIANS(ST_X(posizione)) - RADIANS(?)) / 2), 2)
  ))
`;

/**
 * UC-2 – step 2/3.2/4.2: restituisce i mezzi disponibili
 * entro un raggio (km) dalla posizione dell'Utente,
 * con filtro opzionale per tipologia.
 *
 * Ordina per distanza crescente (IIN-3: dati aggiornati).
 */
export async function getMezziDisponibili(
  lat:        number,
  lon:        number,
  raggioKm:   number | null,   // null = nessun filtro distanza (mostra tutti i disponibili)
  tipologia?: string,
): Promise<MezzoConDistanza[]> {
  const conn = await pool.getConnection();
  try {
    let query = `
      SELECT sub.*
      FROM (
        SELECT
          IDMezzo, tipologia, stato, modello, targa, autonomia, livelloBatteria,
          ST_X(posizione) AS lon,
          ST_Y(posizione) AS lat,
          ROUND(${HAVERSINE_KM}, 3) AS distanzaKm
        FROM Mezzo
        WHERE stato = 'disponibile'
    `;

    const params: (string | number)[] = [lat, lat, lon];

    if (tipologia) {
      query += ` AND tipologia = ?`;
      params.push(tipologia);
    }

    query += `) AS sub`;

    // Filtro distanza solo se è stato richiesto un raggio
    if (raggioKm != null) {
      query += ` WHERE sub.distanzaKm <= ?`;
      params.push(raggioKm);
    }

    query += ` ORDER BY sub.distanzaKm ASC`;

    const [rows] = await conn.execute<(MezzoConDistanza & RowDataPacket)[]>(query, params);
    return rows;
  } finally {
    conn.release();
  }
}

/**
 * UC-3 – step 2: recupera tutte le caratteristiche di un mezzo specifico
 * (statiche + dinamiche: autonomia, batteria, stato).
 */
export async function getMezzoById(id: string): Promise<MezzoConDistanza | null> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<(MezzoConDistanza & RowDataPacket)[]>(
      `SELECT
         IDMezzo, tipologia, stato, modello, targa, autonomia, livelloBatteria,
         ST_X(posizione) AS lon,
         ST_Y(posizione) AS lat
       FROM Mezzo
       WHERE IDMezzo = ?`,
      [id],
    );
    return rows[0] ?? null;
  } finally {
    conn.release();
  }
}
