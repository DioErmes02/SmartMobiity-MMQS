/**
 * CONTROLLO – GestioneDocumentazione
 * UC-17 EsaminaDocumentazioneMultimediale
 *
 * Fornisce all'Operatore la lista dei mezzi con documentazione allegata
 * e il dettaglio delle risorse per mezzo selezionato.
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';

export interface MezzoConDoc {
  IDMezzo:    string;
  tipologia:  string;
  modello:    string;
  targa:      string;
  stato:      string;
  numCorseConDoc: number;
  ultimaCorsa:    string | null;
}

export interface DocCorsa {
  IDCorsa:    string;
  inizioCorsa: string;
  fineCorsa:  string | null;
  statoCorsa: string;
  URLRisorsa: string;
}

// Step 2: elenco mezzi con almeno un documento allegato
export async function getMezziConDocumentazione(): Promise<MezzoConDoc[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT
       m.IDMezzo, m.tipologia, m.modello, m.targa, m.stato,
       COUNT(d.IDDocumentazioneMultimediale) AS numCorseConDoc,
       MAX(c.inizioCorsa)                   AS ultimaCorsa
     FROM Mezzo m
     JOIN Corsa c ON c.IDMezzo = m.IDMezzo
     JOIN DocumentazioneMultimediale d ON d.IDCorsa = c.IDCorsa
    GROUP BY m.IDMezzo
    ORDER BY ultimaCorsa DESC`,
  );
  return rows as MezzoConDoc[];
}

// Step 4: documentazione di tutte le corse di un mezzo
export async function getDocumentazioneMezzo(IDMezzo: string): Promise<DocCorsa[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT
       c.IDCorsa, c.inizioCorsa, c.fineCorsa, c.statoCorsa,
       d.URLRisorsa
     FROM Corsa c
     JOIN DocumentazioneMultimediale d ON d.IDCorsa = c.IDCorsa
    WHERE c.IDMezzo = ?
    ORDER BY c.inizioCorsa DESC`,
    [IDMezzo],
  );
  return rows as DocCorsa[];
}
