/**
 * CONTROLLO – GestioneFlotta
 * UC-13 ControllaStatoMezzi
 * UC-16 AttivaBloccoForzato
 *
 * Restituisce l'intera flotta con stato, autonomia e flag manutenzione.
 * Il filtraggio avviene lato client per evitare round-trip multipli.
 */

import { RowDataPacket } from "mysql2/promise";
import { pool } from "../db/connessioneMySQL";

export interface MezzoFlotta {
  IDMezzo: string;
  tipologia: "auto" | "bici" | "scooter";
  stato:
    | "disponibile"
    | "prenotato"
    | "inUso"
    | "inAnomalia"
    | "nonDisponibile";
  modello: string;
  targa: string;
  autonomia: number;
  livelloBatteria: number;
  lat: number;
  lon: number;
  richiedeManutenzione: boolean; // UC-13 step 5.1 – manutenzione periodica scaduta
}

// UC-16 – mezzi attualmente in anomalia
export async function getMezziInAnomalia(): Promise<MezzoFlotta[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT
       m.IDMezzo, m.tipologia, m.stato, m.modello, m.targa,
       m.autonomia, m.livelloBatteria,
       ST_Y(m.posizione) AS lat,
       ST_X(m.posizione) AS lon,
       0 AS richiedeManutenzione
     FROM Mezzo m
    WHERE m.stato = 'inAnomalia'
    ORDER BY m.tipologia`,
  );
  return rows.map((r) => ({
    ...r,
    richiedeManutenzione: false,
  })) as MezzoFlotta[];
}

// UC-16 – blocco forzato: inAnomalia → nonDisponibile
export async function attivaBloccoForzato(IDMezzo: string): Promise<boolean> {
  const [result] = await pool.execute<import("mysql2/promise").ResultSetHeader>(
    `UPDATE Mezzo SET stato = 'nonDisponibile'
      WHERE IDMezzo = ? AND stato = 'inAnomalia'`,
    [IDMezzo],
  );
  return result.affectedRows > 0;
}

export async function getFlottaCompleta(): Promise<MezzoFlotta[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT
       m.IDMezzo,
       m.tipologia,
       m.stato,
       m.modello,
       m.targa,
       m.autonomia,
       m.livelloBatteria,
       ST_Y(m.posizione) AS lat,
       ST_X(m.posizione) AS lon,
       EXISTS (
         SELECT 1 FROM Manutenzione mn
          WHERE mn.IDMezzo = m.IDMezzo
            AND mn.tipo   = 'periodica'
            AND mn.stato  = 'nonCompletata'
            AND mn.dataPianificata <= CURDATE()
       ) AS richiedeManutenzione
     FROM Mezzo m
     ORDER BY FIELD(m.stato,'inAnomalia','nonDisponibile','prenotato','inUso','disponibile'),
              m.tipologia`,
  );
  return rows.map((r) => ({
    ...r,
    richiedeManutenzione: Boolean(r.richiedeManutenzione),
  })) as MezzoFlotta[];
}
