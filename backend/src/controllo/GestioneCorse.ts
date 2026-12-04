/**
 * CONTROLLO – GestioneCorse
 * UC-7  PrenotaMezzo
 *
 * Non-functional:
 *   AI-1  Blocca prenotazione auto/scooter senza patente valida
 *   AI-2  Notifica di conferma al completamento (ritornata al client)
 *   IIN-1 UUID come chiavi primarie
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';
import { v4 as uuidv4 } from 'uuid';
import { inviaNotificheDisponibilita } from './GestioneAvvisi';

export type BookingErrorCode =
  | 'METODO_PAGAMENTO_MANCANTE'
  | 'PRENOTAZIONE_GIA_ATTIVA'
  | 'MEZZO_NON_DISPONIBILE'
  | 'PATENTE_RICHIESTA';

export class BookingError extends Error {
  constructor(public readonly code: BookingErrorCode) {
    super(code);
    this.name = 'BookingError';
  }
}

export interface PrenotazioneResult {
  IDPrenotazione: string;
  scadenza:       string;   // ISO string
  IDMezzo:        string;
  tipologia:      string;
  modello:        string;
  targa:          string;
}

const DURATA_PRENOTAZIONE_MIN = 15;

// ── UC-7: prenota mezzo ───────────────────────────────────────

export async function prenotaMezzo(
  userId: string,
  IDMezzo: string,
): Promise<PrenotazioneResult> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Pre-condition: metodo di pagamento valido
    const [mdp] = await conn.execute<RowDataPacket[]>(
      `SELECT IDMetodoDiPagamento
         FROM MetodoDiPagamento
        WHERE IDUtente = ? AND scadenza > CURDATE()
        ORDER BY predefinito DESC
        LIMIT 1`,
      [userId],
    );
    if (!mdp.length) throw new BookingError('METODO_PAGAMENTO_MANCANTE');

    // Pre-condition: nessuna prenotazione attiva in corso
    const [attive] = await conn.execute<RowDataPacket[]>(
      `SELECT IDPrenotazione
         FROM Prenotazione
        WHERE IDUtente = ? AND stato = 'attiva'
        LIMIT 1`,
      [userId],
    );
    if (attive.length) throw new BookingError('PRENOTAZIONE_GIA_ATTIVA');

    // Legge il mezzo con lock per evitare double-booking
    const [mezzi] = await conn.execute<RowDataPacket[]>(
      `SELECT IDMezzo, tipologia, modello, targa, stato
         FROM Mezzo
        WHERE IDMezzo = ? AND stato = 'disponibile'
        FOR UPDATE`,
      [IDMezzo],
    );
    if (!mezzi.length) throw new BookingError('MEZZO_NON_DISPONIBILE');
    const mezzo = mezzi[0];

    // AI-1: patente obbligatoria per auto e scooter
    if (mezzo.tipologia === 'auto' || mezzo.tipologia === 'scooter') {
      const [patenti] = await conn.execute<RowDataPacket[]>(
        `SELECT IDDocumento
           FROM Documento
          WHERE IDUtente = ?
            AND tipo = 'patente'
            AND statoValidazione = 'valido'
            AND scadenza > CURDATE()
          LIMIT 1`,
        [userId],
      );
      if (!patenti.length) throw new BookingError('PATENTE_RICHIESTA');
    }

    // Step 4.1 – riserva il mezzo
    await conn.execute(
      `UPDATE Mezzo SET stato = 'prenotato' WHERE IDMezzo = ?`,
      [IDMezzo],
    );

    // Step 4.2 – avvia timer (15 min)
    const IDPrenotazione = uuidv4();
    const scadenza = new Date(Date.now() + DURATA_PRENOTAZIONE_MIN * 60_000);

    await conn.execute(
      `INSERT INTO Prenotazione
         (IDPrenotazione, dataPrenotazione, scadenza, stato, IDUtente, IDMezzo)
       VALUES (?, NOW(), ?, 'attiva', ?, ?)`,
      [IDPrenotazione, scadenza, userId, IDMezzo],
    );

    await conn.commit();

    return {
      IDPrenotazione,
      scadenza: scadenza.toISOString(),
      IDMezzo:  mezzo.IDMezzo,
      tipologia: mezzo.tipologia,
      modello:  mezzo.modello,
      targa:    mezzo.targa,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// ── Prenotazione attiva dell'utente ──────────────────────────

export async function getPrenotazioneAttiva(
  userId: string,
): Promise<PrenotazioneResult | null> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT p.IDPrenotazione, p.scadenza,
              m.IDMezzo, m.tipologia, m.modello, m.targa
         FROM Prenotazione p
         JOIN Mezzo m ON m.IDMezzo = p.IDMezzo
        WHERE p.IDUtente = ? AND p.stato = 'attiva' AND p.scadenza > NOW()
        LIMIT 1`,
      [userId],
    );
    if (!rows.length) return null;
    const r = rows[0];
    return {
      IDPrenotazione: r.IDPrenotazione,
      scadenza:       new Date(r.scadenza).toISOString(),
      IDMezzo:        r.IDMezzo,
      tipologia:      r.tipologia,
      modello:        r.modello,
      targa:          r.targa,
    };
  } finally {
    conn.release();
  }
}

// ── Job di pulizia prenotazioni scadute (post-condition) ─────

export async function cancellaPrenotazioniScadute(): Promise<number> {
  const conn = await pool.getConnection();
  try {
    const [scadute] = await conn.execute<RowDataPacket[]>(
      `SELECT IDPrenotazione, IDMezzo
         FROM Prenotazione
        WHERE stato = 'attiva' AND scadenza < NOW()`,
    );
    for (const r of scadute) {
      await conn.execute(
        `UPDATE Prenotazione SET stato = 'annullata' WHERE IDPrenotazione = ?`,
        [r.IDPrenotazione],
      );
      await conn.execute(
        `UPDATE Mezzo SET stato = 'disponibile' WHERE IDMezzo = ?`,
        [r.IDMezzo],
      );
      inviaNotificheDisponibilita(r.IDMezzo).catch(() => {});
    }
    return scadute.length;
  } finally {
    conn.release();
  }
}

// ── AI-1: verifica se l'utente ha una patente di guida valida ──
// Usata per il controllo anticipato all'avvio diretto della corsa (auto/scooter).
export async function patenteValida(userId: string): Promise<boolean> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT IDDocumento FROM Documento
      WHERE IDUtente = ? AND tipo = 'patente'
        AND statoValidazione = 'valido' AND scadenza > CURDATE()
      LIMIT 1`,
    [userId],
  );
  return rows.length > 0;
}
