// ============================================================
//  CONTROLLO – GestioneAccesso
//  Gestisce il ciclo di vita delle sessioni autenticate.
//  Verifica credenziali (IIN-2: bcrypt), riconosce il ruolo,
//  instrada verso l'interfaccia corrispondente (UC-1 Accedi).
// ============================================================

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';
import { Utente, Operatore, AP, Ruolo, TokenPayload } from '../modello/types';
import { verificaDocumento } from '../services/ValidationService';

const JWT_SECRET     = process.env.JWT_SECRET || 'dev_secret_change_in_production';
const JWT_EXPIRES_IN = '8h';

export interface LoginResult {
  token:  string;
  ruolo:  Ruolo;
  attore: Omit<Utente, 'password'> | Omit<Operatore, 'password'> | Omit<AP, 'password'>;
}

/**
 * UC-1 Accedi – sequenza principale (step 4-5):
 * Cerca l'identificatore nelle tabelle Utente, Operatore e AP,
 * verifica la password con bcrypt, genera il JWT e restituisce
 * il ruolo riconosciuto insieme ai dati dell'attore (senza password).
 *
 * Restituisce null se le credenziali non sono valide (step 4.1).
 */
export async function login(
  identificatore: string,
  password: string,
): Promise<LoginResult | null> {
  const conn = await pool.getConnection();

  try {
    // --- Tentativo 1: Utente (identificatore = email) ---
    const [utenti] = await conn.execute<(Utente & RowDataPacket)[]>(
      'SELECT * FROM Utente WHERE email = ?',
      [identificatore],
    );
    if (utenti.length > 0 && await bcrypt.compare(password, utenti[0].password)) {
      const utente = utenti[0];
      const payload: TokenPayload = { id: utente.IDUtente, ruolo: 'utente', identificatore: utente.email };
      const token  = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
      const { password: _, ...attore } = utente;
      return { token, ruolo: 'utente', attore };
    }

    // --- Tentativo 2: Operatore (identificatore = matricola) ---
    const [operatori] = await conn.execute<(Operatore & RowDataPacket)[]>(
      'SELECT * FROM Operatore WHERE matricola = ?',
      [identificatore],
    );
    if (operatori.length > 0 && await bcrypt.compare(password, operatori[0].password)) {
      const operatore = operatori[0];
      const payload: TokenPayload = { id: operatore.IDOperatore, ruolo: 'operatore', identificatore: operatore.matricola };
      const token  = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
      const { password: _, ...attore } = operatore;
      return { token, ruolo: 'operatore', attore };
    }

    // --- Tentativo 3: AP (identificatore = dipartimento) ---
    const [aps] = await conn.execute<(AP & RowDataPacket)[]>(
      'SELECT * FROM AP WHERE dipartimento = ?',
      [identificatore],
    );
    if (aps.length > 0 && await bcrypt.compare(password, aps[0].password)) {
      const ap      = aps[0];
      const payload: TokenPayload = { id: ap.IDAP, ruolo: 'ap', identificatore: ap.dipartimento };
      const token   = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
      const { password: _, ...attore } = ap;
      return { token, ruolo: 'ap', attore };
    }

    // Credenziali non valide (step 4.1)
    return null;

  } finally {
    conn.release();
  }
}

/**
 * Registrazione di un nuovo Utente (solo ruolo 'utente').
 * Crea l'account con password hashata (IIN-2) e restituisce direttamente una
 * sessione autenticata (auto-login). Ritorna 'EMAIL_ESISTENTE' se l'email è già usata.
 */
export type RegistrazioneUtenteEsito =
  | LoginResult | 'EMAIL_ESISTENTE' | 'DOCUMENTO_ESISTENTE' | 'DOCUMENTO_NON_VALIDO';

export async function registraUtente(
  nome: string,
  cognome: string,
  email: string,
  password: string,
  codiceCartaIdentita: string,   // codice sulla carta d'identità = IDDocumento
): Promise<RegistrazioneUtenteEsito> {
  const conn = await pool.getConnection();
  try {
    // Email univoca
    const [esist] = await conn.execute<RowDataPacket[]>(
      'SELECT IDUtente FROM Utente WHERE email = ?', [email],
    );
    if (esist.length > 0) return 'EMAIL_ESISTENTE';

    // Documento non già registrato (IDDocumento è PK)
    const [docEsist] = await conn.execute<RowDataPacket[]>(
      'SELECT IDDocumento FROM Documento WHERE IDDocumento = ?', [codiceCartaIdentita],
    );
    if (docEsist.length > 0) return 'DOCUMENTO_ESISTENTE';

    // VALIDATION SERVICE: verifica validità + scadenza della carta d'identità
    const esito = await verificaDocumento(codiceCartaIdentita, 'cartaIdentita');
    if (!esito.valido || !esito.scadenza) return 'DOCUMENTO_NON_VALIDO';

    const IDUtente = uuidv4();
    const hash     = await bcrypt.hash(password, 10);

    await conn.beginTransaction();
    await conn.execute(
      `INSERT INTO Utente (IDUtente, nome, cognome, email, password, saldoCreditoBonus)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [IDUtente, nome, cognome, email, hash],
    );
    await conn.execute(
      `INSERT INTO Documento (IDDocumento, tipo, scadenza, statoValidazione, IDUtente)
       VALUES (?, 'cartaIdentita', ?, 'valido', ?)`,
      [codiceCartaIdentita, esito.scadenza, IDUtente],
    );
    await conn.commit();

    const payload: TokenPayload = { id: IDUtente, ruolo: 'utente', identificatore: email };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    return {
      token,
      ruolo: 'utente',
      attore: {
        IDUtente, nome, cognome, email,
        saldoCreditoBonus: 0,
        minutiResidui: null,
        IDPianoTariffario: null,
      } as Omit<Utente, 'password'>,
    };
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Registrazione di un nuovo Operatore. Ritorna 'MATRICOLA_ESISTENTE' se la
 * matricola è già in uso.
 */
export async function registraOperatore(
  matricola: string,
  password: string,
): Promise<LoginResult | 'MATRICOLA_ESISTENTE'> {
  const conn = await pool.getConnection();
  try {
    const [esist] = await conn.execute<RowDataPacket[]>(
      'SELECT IDOperatore FROM Operatore WHERE matricola = ?',
      [matricola],
    );
    if (esist.length > 0) return 'MATRICOLA_ESISTENTE';

    const IDOperatore = uuidv4();
    const hash        = await bcrypt.hash(password, 10);
    await conn.execute(
      'INSERT INTO Operatore (IDOperatore, matricola, password) VALUES (?, ?, ?)',
      [IDOperatore, matricola, hash],
    );

    const payload: TokenPayload = { id: IDOperatore, ruolo: 'operatore', identificatore: matricola };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    return { token, ruolo: 'operatore', attore: { IDOperatore, matricola } as Omit<Operatore, 'password'> };
  } finally {
    conn.release();
  }
}

/**
 * Registrazione di una nuova AP. Ritorna 'DIPARTIMENTO_ESISTENTE' se il
 * dipartimento è già registrato (dipartimento è UNIQUE).
 */
export async function registraAP(
  dipartimento: string,
  password: string,
): Promise<LoginResult | 'DIPARTIMENTO_ESISTENTE'> {
  const conn = await pool.getConnection();
  try {
    const [esist] = await conn.execute<RowDataPacket[]>(
      'SELECT IDAP FROM AP WHERE dipartimento = ?',
      [dipartimento],
    );
    if (esist.length > 0) return 'DIPARTIMENTO_ESISTENTE';

    const IDAP = uuidv4();
    const hash = await bcrypt.hash(password, 10);
    await conn.execute(
      'INSERT INTO AP (IDAP, dipartimento, password) VALUES (?, ?, ?)',
      [IDAP, dipartimento, hash],
    );

    const payload: TokenPayload = { id: IDAP, ruolo: 'ap', identificatore: dipartimento };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    return { token, ruolo: 'ap', attore: { IDAP, dipartimento } as Omit<AP, 'password'> };
  } finally {
    conn.release();
  }
}

/**
 * Verifica la validità di un JWT per le richieste protette.
 * Restituisce il payload decodificato o null se il token è invalido/scaduto.
 */
export function verificaToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}
