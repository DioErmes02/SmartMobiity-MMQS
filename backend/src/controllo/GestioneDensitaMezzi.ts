/**
 * CONTROLLO – GestioneDensitaMezzi
 * UC-15 VerificaDensitaMezzi
 *
 * Conta i mezzi all'interno di ciascuna zona tramite ST_Contains.
 * Non-functional: IIN-3 (auto-refresh lato client ogni 30s).
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';

export interface DensitaZona {
  IDZona:        string;
  nome:          string;
  tipo:          string;
  coordinateWkt: string;
  numMezzi:      number;
  numDisponibili: number;
}

export async function getDensitaPerZona(): Promise<DensitaZona[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT
        z.IDZona,
        z.nome,
        z.tipo,
        ST_AsText(z.coordinate) AS coordinateWkt,
        COUNT(m.IDMezzo)                                      AS numMezzi,
        SUM(m.stato = 'disponibile')                          AS numDisponibili
     FROM Zona z
     LEFT JOIN Mezzo m ON ST_Contains(z.coordinate, m.posizione)
     WHERE z.tipo = 'designata'
     GROUP BY z.IDZona, z.nome, z.tipo, z.coordinate
     ORDER BY numMezzi ASC`,
  );
  return rows.map(r => ({
    ...r,
    numMezzi:       Number(r.numMezzi),
    numDisponibili: Number(r.numDisponibili ?? 0),
  })) as DensitaZona[];
}
