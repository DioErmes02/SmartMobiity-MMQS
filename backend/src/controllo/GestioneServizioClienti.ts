/**
 * CONTROLLO – GestioneServizioClienti
 * UC-12  InviaSegnalazione
 *
 * Non-functional:
 *   AI-2  Invia notifica di conferma all'Utente (inclusa nella risposta)
 *   IIN-1 UUID come chiave primaria
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';
import { v4 as uuidv4 } from 'uuid';

export type CategoriaSegnalazione =
  | 'problemaTecnico'
  | 'mezzo'
  | 'reclamo'
  | 'noleggioEPagamento'
  | 'altro';

const CATEGORIE_VALIDE: CategoriaSegnalazione[] = [
  'problemaTecnico',
  'mezzo',
  'reclamo',
  'noleggioEPagamento',
  'altro',
];

export interface SegnalazioneResult {
  IDSegnalazione: string;
  messaggio:      string;   // AI-2: notifica di conferma
}

// ── UC-12: invia segnalazione ─────────────────────────────────

export async function inviaSegnalazione(
  userId: string,
  categoria: string,
  descrizione: string,
  IDMezzo?: string,
): Promise<SegnalazioneResult> {
  if (!CATEGORIE_VALIDE.includes(categoria as CategoriaSegnalazione)) {
    throw new Error('Categoria non valida.');
  }
  if (!descrizione?.trim()) {
    throw new Error('La descrizione è obbligatoria.');
  }
  if (categoria === 'mezzo' && !IDMezzo?.trim()) {
    throw new Error('ID mezzo obbligatorio per le segnalazioni di tipo mezzo.');
  }

  const conn = await pool.getConnection();
  try {
    // Se la segnalazione riguarda un mezzo, verifica che esista
    if (categoria === 'mezzo' && IDMezzo) {
      const [check] = await conn.execute<RowDataPacket[]>(
        `SELECT IDMezzo FROM Mezzo WHERE IDMezzo = ?`,
        [IDMezzo],
      );
      if (!check.length) throw new Error('Mezzo non trovato con l\'ID fornito.');
    }

    const IDSegnalazione = uuidv4();
    await conn.execute(
      `INSERT INTO Segnalazione
         (IDSegnalazione, categoria, descrizione, stato, IDUtente, IDMezzo)
       VALUES (?, ?, ?, 'aperta', ?, ?)`,
      [IDSegnalazione, categoria, descrizione.trim(), userId, IDMezzo ?? null],
    );

    // AI-2: messaggio di notifica di conferma
    const codice = IDSegnalazione.slice(0, 8).toUpperCase();
    const messaggio = `Segnalazione #${codice} ricevuta con successo. Il team la prenderà in carico entro 24 ore.`;

    return { IDSegnalazione, messaggio };
  } finally {
    conn.release();
  }
}

// ── UC-18 ControllaSegnalazioni – vista Operatore ─────────────

export interface SegnalazioneDettaglio {
  IDSegnalazione:  string;
  categoria:       string;
  descrizione:     string;
  stato:           string;
  tempoRisoluzione: string | null;
  IDUtente:        string;
  nomeUtente:      string;
  emailUtente:     string;
  IDMezzo:         string | null;
  tipologiaMezzo:  string | null;
  targaMezzo:      string | null;
}

// ── UC-14 MonitoraTempiServizioClienti ────────────────────────

export interface StatCategoria {
  categoria:    string;
  totale:       number;
  chiuse:       number;
  mediaSecondi: number | null;
}

export interface TempiMediResult {
  totale:       number;
  chiuse:       number;
  mediaSecondi: number | null;  // null = nessuna segnalazione chiusa con tempo registrato
  perCategoria: StatCategoria[];
}

export async function getTempiMediRisoluzione(): Promise<TempiMediResult> {
  const [overall] = await pool.execute<RowDataPacket[]>(
    `SELECT
       COUNT(*)                                                               AS totale,
       SUM(stato = 'chiusa')                                                  AS chiuse,
       AVG(CASE WHEN tempoRisoluzione IS NOT NULL THEN TIME_TO_SEC(tempoRisoluzione) END) AS mediaSecondi
     FROM Segnalazione`,
  );

  const [perCateg] = await pool.execute<RowDataPacket[]>(
    `SELECT
       categoria,
       COUNT(*)                                                               AS totale,
       SUM(stato = 'chiusa')                                                  AS chiuse,
       AVG(CASE WHEN tempoRisoluzione IS NOT NULL THEN TIME_TO_SEC(tempoRisoluzione) END) AS mediaSecondi
     FROM Segnalazione
     GROUP BY categoria
     ORDER BY AVG(CASE WHEN tempoRisoluzione IS NOT NULL THEN TIME_TO_SEC(tempoRisoluzione) END) DESC`,
  );

  const o = overall[0];
  return {
    totale:       Number(o.totale),
    chiuse:       Number(o.chiuse),
    mediaSecondi: o.mediaSecondi != null ? Number(o.mediaSecondi) : null,
    perCategoria: (perCateg as RowDataPacket[]).map(r => ({
      categoria:    r.categoria as string,
      totale:       Number(r.totale),
      chiuse:       Number(r.chiuse),
      mediaSecondi: r.mediaSecondi != null ? Number(r.mediaSecondi) : null,
    })),
  };
}

export async function getSegnalazioniAll(): Promise<SegnalazioneDettaglio[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT s.IDSegnalazione, s.categoria, s.descrizione, s.stato, s.tempoRisoluzione,
            s.IDUtente,
            CONCAT(u.nome, ' ', u.cognome) AS nomeUtente,
            u.email AS emailUtente,
            s.IDMezzo, m.tipologia AS tipologiaMezzo, m.targa AS targaMezzo
       FROM Segnalazione s
       JOIN Utente u ON u.IDUtente = s.IDUtente
       LEFT JOIN Mezzo m ON m.IDMezzo = s.IDMezzo
      ORDER BY
        FIELD(s.stato, 'aperta', 'inLavorazione', 'chiusa'),
        s.IDSegnalazione DESC`,
  );
  return rows as SegnalazioneDettaglio[];
}
