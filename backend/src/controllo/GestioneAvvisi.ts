/**
 * CONTROLLO – GestioneAvvisi
 * UC-4 ImpostaAvvisoDisponibilita
 *
 * Non-functional:
 *   IIN-1  UUID come chiavi primarie
 *   AI-2   Notifica di conferma quando un mezzo diventa disponibile nella zona
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';
import { v4 as uuidv4 } from 'uuid';

export interface NotificaRow {
  IDNotifica: string;
  messaggio:  string;
  letta:      boolean;
  creata:     string;
  IDZona:     string | null;
  nomeZona:   string | null;
}

export interface ZonaInteresse {
  IDZona: string;
  nome:   string;
  tipo:   string;
  coordinateWkt: string;
}

// ── UC-4 step 4.1 – iscriviti a una zona designata ───────────
export async function impostaAvviso(userId: string, IDZona: string): Promise<void> {
  const [zone] = await pool.execute<RowDataPacket[]>(
    `SELECT IDZona FROM Zona WHERE IDZona = ? AND tipo = 'designata'`,
    [IDZona],
  );
  if (!zone.length) throw new Error('ZONA_NON_TROVATA');

  await pool.execute(
    `INSERT IGNORE INTO UtenteInteressatoAZona (IDUtente, IDZona) VALUES (?, ?)`,
    [userId, IDZona],
  );
}

// ── Rimuovi avviso per una zona ───────────────────────────────
export async function rimuoviAvviso(userId: string, IDZona: string): Promise<void> {
  await pool.execute(
    `DELETE FROM UtenteInteressatoAZona WHERE IDUtente = ? AND IDZona = ?`,
    [userId, IDZona],
  );
}

// ── Recupera zone designate a cui l'utente è iscritto ────────
export async function getAvvisiUtente(userId: string): Promise<ZonaInteresse[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT z.IDZona, z.nome, z.tipo, ST_AsText(z.coordinate) AS coordinateWkt
       FROM Zona z
       JOIN UtenteInteressatoAZona uiz ON uiz.IDZona = z.IDZona
      WHERE uiz.IDUtente = ?
      ORDER BY z.nome`,
    [userId],
  );
  return rows as ZonaInteresse[];
}

// ── Recupera tutte le zone designate (per la mappa) ──────────
export async function getZoneDesignate(): Promise<ZonaInteresse[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT IDZona, nome, tipo, ST_AsText(coordinate) AS coordinateWkt
       FROM Zona
      WHERE tipo = 'designata'
      ORDER BY nome`,
  );
  return rows as ZonaInteresse[];
}

// ── Recupera notifiche dell'utente ────────────────────────────
export async function getNotifiche(userId: string): Promise<NotificaRow[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT n.IDNotifica, n.messaggio, n.letta, n.creata,
            n.IDZona, z.nome AS nomeZona
       FROM Notifica n
       LEFT JOIN Zona z ON z.IDZona = n.IDZona
      WHERE n.IDUtente = ?
      ORDER BY n.creata DESC
      LIMIT 50`,
    [userId],
  );
  return rows.map(r => ({ ...r, letta: Boolean(r.letta) })) as NotificaRow[];
}

// ── Segna notifica come letta ─────────────────────────────────
export async function segnaLetta(IDNotifica: string, userId: string): Promise<void> {
  await pool.execute(
    `UPDATE Notifica SET letta = 1 WHERE IDNotifica = ? AND IDUtente = ?`,
    [IDNotifica, userId],
  );
}

// ── Segna tutte le notifiche come lette ──────────────────────
export async function segnaLetteTutte(userId: string): Promise<void> {
  await pool.execute(
    `UPDATE Notifica SET letta = 1 WHERE IDUtente = ?`,
    [userId],
  );
}

// ── AI-2: invia notifiche quando un mezzo torna disponibile ──
// Chiamata da GestioneCorse dopo che un mezzo torna a 'disponibile'.
export async function inviaNotificheDisponibilita(IDMezzo: string): Promise<void> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT z.IDZona, z.nome AS nomeZona, uiz.IDUtente
       FROM Zona z
       JOIN UtenteInteressatoAZona uiz ON uiz.IDZona = z.IDZona
       JOIN Mezzo m ON m.IDMezzo = ?
      WHERE z.tipo = 'designata'
        AND ST_Contains(z.coordinate, m.posizione)`,
    [IDMezzo],
  );

  for (const r of rows) {
    const [mezzoInfo] = await pool.execute<RowDataPacket[]>(
      `SELECT tipologia, modello FROM Mezzo WHERE IDMezzo = ?`,
      [IDMezzo],
    );
    const m = mezzoInfo[0];
    const messaggio = m
      ? `Un mezzo di tipo ${m.tipologia} (${m.modello}) è ora disponibile nella zona "${r.nomeZona}".`
      : `Un mezzo è ora disponibile nella zona "${r.nomeZona}".`;

    await pool.execute(
      `INSERT INTO Notifica (IDNotifica, messaggio, letta, creata, IDUtente, IDZona)
       VALUES (?, ?, 0, NOW(), ?, ?)`,
      [uuidv4(), messaggio, r.IDUtente, r.IDZona],
    );
  }
}
