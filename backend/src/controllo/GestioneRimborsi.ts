/**
 * CONTROLLO – GestioneRimborsi
 * AI-3 Rimborso per malfunzionamento del sistema
 *
 * Al riavvio del server, identifica le corse rimaste in stato 'attiva' o
 * 'inPausa' (bloccate a causa del crash) e le termina applicando rimborso
 * completo: costo = 0.00, mezzo → disponibile.
 *
 * Soglia: corse avviate oltre MAX_ORE_ATTIVA ore fa — distingue le corse
 * genuinamente in corso da quelle bloccate da un malfunzionamento prolungato.
 * Corse recenti (< MAX_ORE_ATTIVA) sono lasciate aperte perché l'utente
 * potrebbe essere ancora in viaggio dopo un breve restart.
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';

const MAX_ORE_ATTIVA = 12; // corse attive da più di 12h → bloccate da malfunzionamento

interface CorsaBloccata {
  IDCorsa:  string;
  IDMezzo:  string;
  IDUtente: string;
  oreAttiva: number;
}

export async function gestisciCorseMalfunzionamento(): Promise<number> {
  const conn = await pool.getConnection();
  try {
    // Identifica corse bloccate (AI-3 step 1)
    const [bloccate] = await conn.execute<RowDataPacket[]>(
      `SELECT c.IDCorsa, c.IDMezzo, c.IDUtente,
              TIMESTAMPDIFF(HOUR, c.inizioCorsa, NOW()) AS oreAttiva
         FROM Corsa c
        WHERE c.statoCorsa IN ('attiva', 'inPausa')
          AND c.inizioCorsa < NOW() - INTERVAL ? HOUR`,
      [MAX_ORE_ATTIVA],
    );

    if (!bloccate.length) return 0;

    console.log(`[AI-3] Rilevate ${bloccate.length} corse bloccate da malfunzionamento.`);

    let rimborsite = 0;
    for (const corsa of bloccate as CorsaBloccata[]) {
      try {
        await conn.beginTransaction();

        // AI-3 step 2: termina corsa con rimborso completo (costo = 0)
        await conn.execute(
          `UPDATE Corsa
              SET statoCorsa  = 'terminata',
                  fineCorsa   = NOW(),
                  fineSosta   = CASE WHEN statoCorsa = 'inPausa' THEN NOW() ELSE fineSosta END,
                  costo       = 0.00
            WHERE IDCorsa = ?`,
          [corsa.IDCorsa],
        );

        // AI-3 step 3: libera il mezzo
        await conn.execute(
          `UPDATE Mezzo SET stato = 'disponibile' WHERE IDMezzo = ?`,
          [corsa.IDMezzo],
        );

        await conn.commit();
        rimborsite++;

        console.log(
          `[AI-3] Corsa ${corsa.IDCorsa} (${corsa.oreAttiva}h attiva) rimborsata — mezzo ${corsa.IDMezzo} liberato.`,
        );
      } catch (err) {
        await conn.rollback();
        console.error(`[AI-3] Errore rimborso corsa ${corsa.IDCorsa}:`, err);
      }
    }

    return rimborsite;
  } finally {
    conn.release();
  }
}
