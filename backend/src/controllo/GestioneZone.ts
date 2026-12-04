/**
 * CONTROLLO – GestioneZone
 * UC-23 DefinisciZone
 *
 * Non-functional:
 *   IIN-1  UUID come chiavi primarie
 *   IIN-4  ST_Intersects per verifica sovrapposizione poligoni
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';
import { v4 as uuidv4 } from 'uuid';

export type TipoZona = 'critica' | 'designata';

export interface ZonaRow {
  IDZona:      string;
  nome:        string;
  tipo:        TipoZona;
  coordinateWkt: string;   // risultato di ST_AsText(coordinate)
  IDAP:        string | null;
  IDOperatore: string | null;
}

// ── Converte array [[lat,lon],...] in WKT POLYGON ─────────────
export function latLonToWkt(points: [number, number][]): string {
  if (points.length < 3) throw new Error('Servono almeno 3 vertici');
  const coords = [...points, points[0]]
    .map(([lat, lon]) => `${lon} ${lat}`)
    .join(', ');
  return `POLYGON((${coords}))`;
}

// ── UC-23 step 4.2 – verifica sovrapposizione (IIN-4) ─────────
export async function verificaSovrapposizione(wkt: string): Promise<boolean> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS n
       FROM Zona
      WHERE ST_Intersects(coordinate, ST_GeomFromText(?))`,
    [wkt],
  );
  return (rows[0].n as number) > 0;
}

// ── UC-23 step 4.3 – registra zona ───────────────────────────
export async function creaZona(
  nome:       string,
  wkt:        string,
  tipo:       TipoZona,
  attrId:     string,  // IDAP o IDOperatore
): Promise<string> {
  const IDZona = uuidv4();
  const idAP  = tipo === 'critica'    ? attrId : null;
  const idOp  = tipo === 'designata'  ? attrId : null;

  await pool.execute(
    `INSERT INTO Zona (IDZona, nome, coordinate, tipo, IDAP, IDOperatore)
     VALUES (?, ?, ST_GeomFromText(?), ?, ?, ?)`,
    [IDZona, nome, wkt, tipo, idAP, idOp],
  );
  return IDZona;
}

// ── Recupera tutte le zone (opzionale filtro tipo) ───────────
export async function getZone(tipo?: TipoZona): Promise<ZonaRow[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT IDZona, nome, tipo, ST_AsText(coordinate) AS coordinateWkt, IDAP, IDOperatore
       FROM Zona
      ${tipo ? 'WHERE tipo = ?' : ''}
      ORDER BY nome`,
    tipo ? [tipo] : [],
  );
  return rows as ZonaRow[];
}
