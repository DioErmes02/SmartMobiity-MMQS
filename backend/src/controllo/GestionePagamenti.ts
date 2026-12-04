/**
 * CONTROLLO – GestionePagamenti (UC-11 EffettuaPagamento)
 *
 * Dialoga con la componente esterna BLACK-BOX «GATEWAY DI PAGAMENTO»
 * (contestoSmartMobility.md §1.4.1.4).
 * IIN-2 Protezione dati sensibili — cifratura AES-256-GCM del tokenCircuitoBancario
 *
 * Il token bancario viene cifrato (AES-256-GCM) prima della persistenza e
 * decifrato al momento della lettura. La chiave è derivata dalla variabile
 * d'ambiente TOKEN_ENCRYPTION_KEY (32 byte hex); in assenza usa una chiave
 * di default solo per sviluppo locale — in produzione DEVE essere impostata.
 *
 * Mock del gateway: simula un circuito esterno con latenza ~200ms.
 * In un sistema reale questa funzione chiamerebbe l'API del circuito
 * bancario (Stripe, Braintree, …). L'interfaccia rimane identica —
 * solo questa funzione va sostituita.
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';
import { v4 as uuidv4 } from 'uuid';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

// ── Chiave AES-256 (32 byte) ──────────────────────────────────
const DEV_KEY = '0000000000000000000000000000000000000000000000000000000000000000';
const HEX_KEY = process.env.TOKEN_ENCRYPTION_KEY ?? DEV_KEY;
const ENC_KEY  = Buffer.from(HEX_KEY.slice(0, 64), 'hex'); // 32 byte

const ALGO = 'aes-256-gcm';

// ── Cifratura / decifratura ───────────────────────────────────

/**
 * IIN-2: cifra il token prima di persistere su DB.
 * Formato memorizzato: <iv_hex>:<authTag_hex>:<ciphertext_hex>
 */
export function encryptToken(plainToken: string): string {
  const iv         = randomBytes(12);                          // 96-bit IV per GCM
  const cipher     = createCipheriv(ALGO, ENC_KEY, iv);
  const encrypted  = Buffer.concat([cipher.update(plainToken, 'utf8'), cipher.final()]);
  const authTag    = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * IIN-2: decifra il token letto dal DB.
 * Restituisce null se il formato non è valido o la chiave è errata.
 */
export function decryptToken(stored: string): string | null {
  try {
    const [ivHex, tagHex, ctHex] = stored.split(':');
    if (!ivHex || !tagHex || !ctHex) return null;
    const decipher = createDecipheriv(ALGO, ENC_KEY, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(ctHex, 'hex')),
      decipher.final(),
    ]);
    return plain.toString('utf8');
  } catch {
    return null;
  }
}

// ── Display ────────────────────────────────────────────────────

// Costruisce stringa display dal token in chiaro e dalla scadenza.
// Robusta a qualsiasi formato di data in ingresso (stringa 'YYYY-MM-DD' o
// oggetto Date convertito in stringa da mysql2).
export function buildDisplayMetodo(plainToken: string | Date, scadenza: string | Date): string {
  const suffix = String(plainToken).slice(-4).toUpperCase();
  const d = new Date(scadenza as string);
  let mm = '--', yy = '--';
  if (!isNaN(d.getTime())) {
    mm = String(d.getMonth() + 1).padStart(2, '0');
    yy = String(d.getFullYear()).slice(2);
  }
  return `Carta •••• ${suffix} (scad. ${mm}/${yy})`;
}

// ── Interfacce ─────────────────────────────────────────────────

export interface EsitoTransazione {
  IDTransazione:   string;  // usato come IDPagamento
  successo:        boolean;
  metodoPagamento: string;  // stringa display per l'utente (step 2 / step 4 UC-11)
}

// ── UC-11 step 3: elabora transazione ─────────────────────────

export async function elaboraTransazione(
  importo:             number,
  IDMetodoDiPagamento: string,
): Promise<EsitoTransazione> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT tokenCircuitoBancario, scadenza
       FROM MetodoDiPagamento
      WHERE IDMetodoDiPagamento = ?`,
    [IDMetodoDiPagamento],
  );

  const metodo = rows[0];
  let metodoPagamento = 'Metodo di pagamento registrato';
  if (metodo) {
    // IIN-2: decifra il token prima di costruire il display
    const plain = decryptToken(String(metodo.tokenCircuitoBancario));
    if (plain) metodoPagamento = buildDisplayMetodo(plain, String(metodo.scadenza));
  }

  // Simula latenza elaborazione (~200ms) — mock di rete
  await new Promise(resolve => setTimeout(resolve, 200));

  if (importo <= 0) {
    return { IDTransazione: uuidv4(), successo: false, metodoPagamento };
  }

  return { IDTransazione: uuidv4(), successo: true, metodoPagamento };
}

// Recupera display del metodo prima del pagamento (UC-11 step 2)
export async function getDisplayMetodoPagamento(IDUtente: string): Promise<string | null> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT tokenCircuitoBancario, scadenza
       FROM MetodoDiPagamento
      WHERE IDUtente = ? AND scadenza > CURDATE()
      ORDER BY predefinito DESC
      LIMIT 1`,
    [IDUtente],
  );
  if (!rows[0]) return null;
  // IIN-2: decifra prima di mostrare
  const plain = decryptToken(String(rows[0].tokenCircuitoBancario));
  if (!plain) return 'Metodo di pagamento registrato';
  return buildDisplayMetodo(plain, String(rows[0].scadenza));
}
