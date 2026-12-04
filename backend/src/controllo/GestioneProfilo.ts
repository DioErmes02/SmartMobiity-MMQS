/**
 * CONTROLLO – GestioneProfilo
 * Gestione documenti (carta d'identità, patente) e metodi di pagamento
 * dell'Utente dopo l'accesso.
 *
 * IIN-2: token del circuito bancario cifrato (AES-256-GCM).
 * VALIDATION SERVICE: verifica validità dei documenti (carta d'identità, patente).
 */

import { RowDataPacket } from 'mysql2/promise';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../db/connessioneMySQL';
import { verificaDocumento, type TipoDocumento } from '../services/ValidationService';
import { encryptToken, decryptToken, buildDisplayMetodo } from './GestionePagamenti';

export interface DocumentoInfo {
  codice:           string;
  scadenza:         string;
  statoValidazione: string;
  valido:           boolean;   // valido AND non scaduto
}

export interface MetodoInfo {
  id:          string;
  display:     string;
  scadenza:    string;
  predefinito: boolean;
  valido:      boolean;
}

export interface ProfiloInfo {
  cartaIdentita:   DocumentoInfo | null;
  patente:         DocumentoInfo | null;
  metodiPagamento: MetodoInfo[];
}

// Formatta una scadenza (mysql2 restituisce le DATE come oggetti Date) in 'YYYY-MM-DD'
function fmtDate(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

function toDocInfo(r: RowDataPacket | undefined): DocumentoInfo | null {
  if (!r) return null;
  const scad = fmtDate(r.scadenza);
  const valido = r.statoValidazione === 'valido' && new Date(scad) >= new Date(new Date().toDateString());
  return { codice: r.IDDocumento, scadenza: scad, statoValidazione: r.statoValidazione, valido };
}

export async function getProfilo(userId: string): Promise<ProfiloInfo> {
  const conn = await pool.getConnection();
  try {
    const [docs] = await conn.execute<RowDataPacket[]>(
      `SELECT IDDocumento, tipo, scadenza, statoValidazione FROM Documento WHERE IDUtente = ?`,
      [userId],
    );
    const carta   = docs.find(d => d.tipo === 'cartaIdentita');
    const patente = docs.find(d => d.tipo === 'patente');

    const [met] = await conn.execute<RowDataPacket[]>(
      `SELECT IDMetodoDiPagamento, scadenza, tokenCircuitoBancario, predefinito
         FROM MetodoDiPagamento WHERE IDUtente = ? ORDER BY predefinito DESC, scadenza DESC`,
      [userId],
    );
    const oggi = new Date(new Date().toDateString());
    const metodiPagamento: MetodoInfo[] = met.map(m => {
      const scad  = fmtDate(m.scadenza);
      const plain = decryptToken(String(m.tokenCircuitoBancario));
      return {
        id:          m.IDMetodoDiPagamento,
        display:     plain ? buildDisplayMetodo(plain, scad) : 'Carta registrata',
        scadenza:    scad,
        predefinito: !!m.predefinito,
        valido:      new Date(scad) >= oggi,
      };
    });

    return { cartaIdentita: toDocInfo(carta), patente: toDocInfo(patente), metodiPagamento };
  } finally {
    conn.release();
  }
}

// Inserisce/aggiorna un documento (carta d'identità o patente) previa validazione.
export async function aggiornaDocumento(
  userId: string,
  tipo: TipoDocumento,
  codice: string,
): Promise<'OK' | 'NON_VALIDO' | 'DOCUMENTO_ESISTENTE'> {
  const conn = await pool.getConnection();
  try {
    // Il codice (IDDocumento) non può appartenere a un altro utente
    const [altro] = await conn.execute<RowDataPacket[]>(
      `SELECT IDUtente FROM Documento WHERE IDDocumento = ? AND IDUtente <> ?`,
      [codice, userId],
    );
    if (altro.length > 0) return 'DOCUMENTO_ESISTENTE';

    // VALIDATION SERVICE
    const esito = await verificaDocumento(codice, tipo);
    if (!esito.valido || !esito.scadenza) return 'NON_VALIDO';

    await conn.beginTransaction();
    // Sostituisce l'eventuale documento esistente dello stesso tipo
    await conn.execute(`DELETE FROM Documento WHERE IDUtente = ? AND tipo = ?`, [userId, tipo]);
    await conn.execute(
      `INSERT INTO Documento (IDDocumento, tipo, scadenza, statoValidazione, IDUtente)
       VALUES (?, ?, ?, 'valido', ?)`,
      [codice, tipo, esito.scadenza, userId],
    );
    await conn.commit();
    return 'OK';
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

// Aggiunge un metodo di pagamento (token cifrato). Diventa predefinito se è il primo.
export async function aggiungiMetodoPagamento(
  userId: string,
  numeroCarta: string,
  scadenza: string,   // 'YYYY-MM-DD'
): Promise<'OK' | 'NON_VALIDO'> {
  const numero = numeroCarta.replace(/\s+/g, '');
  if (!/^\d{12,19}$/.test(numero)) return 'NON_VALIDO';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scadenza) || new Date(scadenza) < new Date(new Date().toDateString())) {
    return 'NON_VALIDO';
  }

  const conn = await pool.getConnection();
  try {
    const [esist] = await conn.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS n FROM MetodoDiPagamento WHERE IDUtente = ?`, [userId],
    );
    const primo = Number(esist[0].n) === 0;
    await conn.execute(
      `INSERT INTO MetodoDiPagamento (IDMetodoDiPagamento, scadenza, tokenCircuitoBancario, predefinito, IDUtente)
       VALUES (?, ?, ?, ?, ?)`,
      [uuidv4(), scadenza, encryptToken(numero), primo ? 1 : 0, userId],
    );
    return 'OK';
  } finally {
    conn.release();
  }
}

export async function impostaPredefinito(userId: string, idMetodo: string): Promise<boolean> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(`UPDATE MetodoDiPagamento SET predefinito = 0 WHERE IDUtente = ?`, [userId]);
    const [res] = await conn.execute<import('mysql2').ResultSetHeader>(
      `UPDATE MetodoDiPagamento SET predefinito = 1 WHERE IDMetodoDiPagamento = ? AND IDUtente = ?`,
      [idMetodo, userId],
    );
    await conn.commit();
    return res.affectedRows > 0;
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

export async function rimuoviMetodoPagamento(userId: string, idMetodo: string): Promise<void> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT predefinito FROM MetodoDiPagamento WHERE IDMetodoDiPagamento = ? AND IDUtente = ?`,
      [idMetodo, userId],
    );
    if (!rows.length) return;
    await conn.execute(
      `DELETE FROM MetodoDiPagamento WHERE IDMetodoDiPagamento = ? AND IDUtente = ?`,
      [idMetodo, userId],
    );
    // Se era predefinito, promuovi un altro metodo (se esiste)
    if (rows[0].predefinito) {
      await conn.execute(
        `UPDATE MetodoDiPagamento SET predefinito = 1
          WHERE IDUtente = ? ORDER BY scadenza DESC LIMIT 1`,
        [userId],
      );
    }
  } finally {
    conn.release();
  }
}
