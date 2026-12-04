/**
 * CONTROLLO – GestionePianiTariffari
 * UC-10  VisualizzaPianiTariffari
 * UC-11  EffettuaPagamento (estensione — acquisto piano)
 *
 * Post-condition: acquisto piano → minutiResidui += piano.minutiInclusi
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool }          from '../db/connessioneMySQL';
import { elaboraTransazione, getDisplayMetodoPagamento } from './GestionePagamenti';

export interface PianoInfo {
  IDPianoTariffario: string;
  descrizione:       string;
  costo:             number;
  minutiInclusi:     number;
}

export interface PianoUtenteInfo {
  minutiResidui:     number | null;
  saldoCreditoBonus: number;
  pianoCorrente:     PianoInfo | null;
  metodoPagamento:   string | null;  // UC-11 step 2: display metodo per conferma acquisto
  cartaIdentita:     string | null;  // codice carta d'identità (IDDocumento)
}

// ── UC-10 step 2: mostra piani disponibili ───────────────────

export async function getPianiDisponibili(): Promise<PianoInfo[]> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT IDPianoTariffario, descrizione, costo, minutiInclusi
         FROM PianoTariffario
        ORDER BY costo ASC`,
    );
    return rows as PianoInfo[];
  } finally {
    conn.release();
  }
}

// ── Dettaglio piano e stato corrente dell'utente ─────────────

export async function getPianoUtente(userId: string): Promise<PianoUtenteInfo> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT u.minutiResidui, u.saldoCreditoBonus,
              p.IDPianoTariffario, p.descrizione, p.costo, p.minutiInclusi
         FROM Utente u
         LEFT JOIN PianoTariffario p ON p.IDPianoTariffario = u.IDPianoTariffario
        WHERE u.IDUtente = ?`,
      [userId],
    );
    const r = rows[0];
    const metodoPagamento = await getDisplayMetodoPagamento(userId);

    const [docRows] = await conn.execute<RowDataPacket[]>(
      `SELECT IDDocumento FROM Documento
        WHERE IDUtente = ? AND tipo = 'cartaIdentita' LIMIT 1`,
      [userId],
    );

    return {
      minutiResidui:     r?.minutiResidui ?? null,
      saldoCreditoBonus: r?.saldoCreditoBonus ?? 0,
      pianoCorrente: r?.IDPianoTariffario
        ? {
            IDPianoTariffario: r.IDPianoTariffario,
            descrizione:       r.descrizione,
            costo:             r.costo,
            minutiInclusi:     r.minutiInclusi,
          }
        : null,
      metodoPagamento,
      cartaIdentita: docRows[0]?.IDDocumento ?? null,
    };
  } finally {
    conn.release();
  }
}

// ── UC-10 step 3.1: acquista piano (stub pagamento) ──────────

export async function acquistaPiano(
  userId: string,
  IDPianoTariffario: string,
): Promise<{ minutiAggiunti: number; costoAddebitato: number; minutiResidui: number; IDTransazione: string; metodoPagamento: string }> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Vincolo: un solo piano attivo per volta. L'utente può acquistare un nuovo
    // piano solo quando i minuti residui sono esauriti (= 0 o nullo).
    const [utenteRows] = await conn.execute<RowDataPacket[]>(
      `SELECT minutiResidui FROM Utente WHERE IDUtente = ? FOR UPDATE`,
      [userId],
    );
    if ((utenteRows[0]?.minutiResidui ?? 0) > 0) {
      throw new Error('PIANO_GIA_ATTIVO');
    }

    // Verifica piano
    const [piani] = await conn.execute<RowDataPacket[]>(
      `SELECT IDPianoTariffario, costo, minutiInclusi
         FROM PianoTariffario
        WHERE IDPianoTariffario = ?`,
      [IDPianoTariffario],
    );
    if (!piani.length) throw new Error('Piano tariffario non trovato.');
    const piano = piani[0];

    // Verifica metodo di pagamento
    const [mdp] = await conn.execute<RowDataPacket[]>(
      `SELECT IDMetodoDiPagamento
         FROM MetodoDiPagamento
        WHERE IDUtente = ? AND scadenza > CURDATE()
        ORDER BY predefinito DESC
        LIMIT 1`,
      [userId],
    );
    if (!mdp.length) throw new Error('METODO_PAGAMENTO_MANCANTE');
    const IDMetodoDiPagamento = mdp[0].IDMetodoDiPagamento;

    // UC-11 EffettuaPagamento — elabora tramite gateway mock
    const esito = await elaboraTransazione(piano.costo, IDMetodoDiPagamento);
    await conn.execute(
      `INSERT INTO Pagamento
         (IDPagamento, importo, dataPagamento, stato, IDMetodoDiPagamento, IDPianoTariffario)
       VALUES (?, ?, NOW(), 'elaborato', ?, ?)`,
      [esito.IDTransazione, piano.costo, IDMetodoDiPagamento, IDPianoTariffario],
    );

    // Post-condition: incrementa minutiResidui e aggiorna piano corrente
    await conn.execute(
      `UPDATE Utente
          SET IDPianoTariffario = ?,
              minutiResidui = COALESCE(minutiResidui, 0) + ?
        WHERE IDUtente = ?`,
      [IDPianoTariffario, piano.minutiInclusi, userId],
    );

    // Legge minutiResidui aggiornati
    const [updated] = await conn.execute<RowDataPacket[]>(
      `SELECT minutiResidui FROM Utente WHERE IDUtente = ?`,
      [userId],
    );

    await conn.commit();

    return {
      minutiAggiunti:  piano.minutiInclusi,
      costoAddebitato: piano.costo,
      minutiResidui:   updated[0]?.minutiResidui ?? piano.minutiInclusi,
      IDTransazione:   esito.IDTransazione,
      metodoPagamento: esito.metodoPagamento,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
