/**
 * CONTROLLO – GestioneCorseAttive
 * UC-8  EffettuaCorsa
 * UC-9  MettiInPausa (estensione di UC-8)
 *
 * Non-functional:
 *   IIN-1  UUID come chiavi primarie
 *   IIN-4  ST_Contains per verifica zona designata al rilascio (step 16.1)
 *   AI-2   Conferma avvio corsa (step 8) e riepilogo costo (step 17)
 */

import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/connessioneMySQL';
import { v4 as uuidv4 } from 'uuid';
import { inviaNotificheDisponibilita } from './GestioneAvvisi';
import { elaboraTransazione }          from './GestionePagamenti';

// ── Tariffe al minuto ─────────────────────────────────────────
const TARIFFA_PER_MIN: Record<string, number> = {
  auto:    0.30,
  scooter: 0.22,
  bici:    0.14,
};
const SOSTA_FACTOR    = 0.5;   // 50% della tariffa durante la pausa
const BONUS_ZONA      = 0.50;  // € erogati se rilascio in zona designata

// ── Tipi ─────────────────────────────────────────────────────

export interface CorsaAttiva {
  IDCorsa:     string;
  statoCorsa:  'attiva' | 'inPausa';
  inizioCorsa: string;
  inizioSosta: string | null;
  IDMezzo:     string;
  tipologia:   string;
  modello:     string;
  targa:       string;
}

export interface RiepilogoCorsaResult {
  IDCorsa:              string;
  durataTotaleMin:      number;
  durataAttivaMin:      number;
  durataSostaMin:       number;
  costoBrutto:          number;
  minutiPianoUsati:     number;
  creditoBonusUsato:    number;
  costoNetto:           number;
  bonusZonaGuadagnato:  number;  // credito maturato per rilascio in zona designata
  pagamentoEffettuato:  boolean;
  IDTransazione:        string | null;   // UC-11: riferimento transazione (step 4)
  metodoPagamento:      string | null;   // UC-11: display metodo (step 4)
  messaggio:            string;          // AI-2
}

// ── Recupera corsa attiva/in-pausa dell'utente ────────────────

export async function getCorsaAttiva(userId: string): Promise<CorsaAttiva | null> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT c.IDCorsa, c.statoCorsa,
            DATE_FORMAT(c.inizioCorsa, '%Y-%m-%dT%H:%i:%s.000Z') AS inizioCorsa,
            DATE_FORMAT(c.inizioSosta,'%Y-%m-%dT%H:%i:%s.000Z') AS inizioSosta,
            m.IDMezzo, m.tipologia, m.modello, m.targa
       FROM Corsa c
       JOIN Mezzo m ON m.IDMezzo = c.IDMezzo
      WHERE c.IDUtente   = ?
        AND c.statoCorsa IN ('attiva','inPausa')
      LIMIT 1`,
    [userId],
  );
  if (!rows.length) return null;
  const r = rows[0];
  return {
    IDCorsa:     r.IDCorsa,
    statoCorsa:  r.statoCorsa,
    inizioCorsa: r.inizioCorsa,
    inizioSosta: r.inizioSosta ?? null,
    IDMezzo:     r.IDMezzo,
    tipologia:   r.tipologia,
    modello:     r.modello,
    targa:       r.targa,
  };
}

// ── UC-8 step 1-8: avvia corsa ────────────────────────────────

export async function avviaCorsa(
  userId:           string,
  IDMezzo:          string,
  urlDocumentazione: string,
): Promise<{ IDCorsa: string; inizioCorsa: string; messaggio: string }> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Verifica che il mezzo sia prenotato dall'utente o disponibile
    const [mezziRows] = await conn.execute<RowDataPacket[]>(
      `SELECT IDMezzo, stato, tipologia FROM Mezzo WHERE IDMezzo = ? AND stato IN ('prenotato','disponibile') FOR UPDATE`,
      [IDMezzo],
    );
    if (!mezziRows.length) throw new Error('MEZZO_NON_DISPONIBILE');
    const mezzo = mezziRows[0];

    // AI-1: patente obbligatoria per auto e scooter, anche in caso di avvio diretto
    // da mezzo disponibile (la pre-condizione di EffettuaCorsa ammette la selezione
    // di un mezzo disponibile senza prenotazione, percorso che bypassa il controllo
    // svolto in PrenotaMezzo).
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
      if (!patenti.length) throw new Error('PATENTE_RICHIESTA');
    }

    // Se prenotato: completare la prenotazione dell'utente
    if (mezzo.stato === 'prenotato') {
      const [prenRows] = await conn.execute<RowDataPacket[]>(
        `SELECT IDPrenotazione FROM Prenotazione
          WHERE IDMezzo = ? AND IDUtente = ? AND stato = 'attiva' LIMIT 1`,
        [IDMezzo, userId],
      );
      if (prenRows.length) {
        await conn.execute(
          `UPDATE Prenotazione SET stato = 'completata' WHERE IDPrenotazione = ?`,
          [prenRows[0].IDPrenotazione],
        );
      } else {
        throw new Error('MEZZO_NON_DISPONIBILE');
      }
    }

    // step 5: registra corsa
    const IDCorsa    = uuidv4();
    const inizioCorsa = new Date();
    await conn.execute(
      `INSERT INTO Corsa (IDCorsa, statoCorsa, inizioCorsa, costo, IDUtente, IDMezzo)
       VALUES (?, 'attiva', ?, 0.00, ?, ?)`,
      [IDCorsa, inizioCorsa, userId, IDMezzo],
    );

    // step 4: documentazione multimediale
    const IDDoc = uuidv4();
    await conn.execute(
      `INSERT INTO DocumentazioneMultimediale (IDDocumentazioneMultimediale, URLRisorsa, IDCorsa)
       VALUES (?, ?, ?)`,
      [IDDoc, urlDocumentazione, IDCorsa],
    );

    // step 6: mezzo → inUso
    await conn.execute(
      `UPDATE Mezzo SET stato = 'inUso' WHERE IDMezzo = ?`,
      [IDMezzo],
    );

    await conn.commit();

    return {
      IDCorsa,
      inizioCorsa: inizioCorsa.toISOString(),
      messaggio: 'Corsa avviata. Buon viaggio!',  // AI-2
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// ── UC-9 step 1-5: metti in pausa ─────────────────────────────

export async function mettiInPausa(userId: string, IDCorsa: string): Promise<void> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT IDCorsa FROM Corsa WHERE IDCorsa = ? AND IDUtente = ? AND statoCorsa = 'attiva'`,
    [IDCorsa, userId],
  );
  if (!rows.length) throw new Error('CORSA_NON_TROVATA');

  await pool.execute(
    `UPDATE Corsa SET statoCorsa = 'inPausa', inizioSosta = NOW() WHERE IDCorsa = ?`,
    [IDCorsa],
  );
}

// ── UC-9 step 6-9: riprendi corsa ─────────────────────────────

export async function riprendiCorsa(userId: string, IDCorsa: string): Promise<void> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT IDCorsa FROM Corsa WHERE IDCorsa = ? AND IDUtente = ? AND statoCorsa = 'inPausa'`,
    [IDCorsa, userId],
  );
  if (!rows.length) throw new Error('CORSA_NON_TROVATA');

  await pool.execute(
    `UPDATE Corsa SET statoCorsa = 'attiva', fineSosta = NOW() WHERE IDCorsa = ?`,
    [IDCorsa],
  );
}

// ── UC-8 step 10-18: termina corsa ────────────────────────────

export async function terminaCorsa(
  userId: string,
  IDCorsa: string,
  posizione?: { lat: number; lon: number },   // IIN-4: posizione di rilascio (MAP & GPS SERVICE)
): Promise<RiepilogoCorsaResult> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Carica corsa + mezzo + utente
    const [corsaRows] = await conn.execute<RowDataPacket[]>(
      `SELECT c.IDCorsa, c.statoCorsa, c.inizioCorsa, c.inizioSosta, c.fineSosta,
              c.IDMezzo, m.tipologia,
              u.minutiResidui, u.saldoCreditoBonus, u.IDPianoTariffario, c.IDUtente
         FROM Corsa c
         JOIN Mezzo m  ON m.IDMezzo  = c.IDMezzo
         JOIN Utente u ON u.IDUtente = c.IDUtente
        WHERE c.IDCorsa  = ? AND c.IDUtente = ?
          AND c.statoCorsa IN ('attiva','inPausa')
        LIMIT 1`,
      [IDCorsa, userId],
    );
    if (!corsaRows.length) throw new Error('CORSA_NON_TROVATA');
    const c = corsaRows[0];

    // Metodo di pagamento valido preferito (predefinito) per l'addebito
    const [mdpRows] = await conn.execute<RowDataPacket[]>(
      `SELECT IDMetodoDiPagamento FROM MetodoDiPagamento
        WHERE IDUtente = ? AND scadenza > CURDATE()
        ORDER BY predefinito DESC LIMIT 1`,
      [userId],
    );
    c.IDMetodoDiPagamento = mdpRows[0]?.IDMetodoDiPagamento ?? null;

    const fineCorsa   = new Date();
    const inizioCorsa = new Date(c.inizioCorsa);
    const tipologia   = c.tipologia as string;
    const tariffa     = TARIFFA_PER_MIN[tipologia] ?? 0.20;

    // Calcolo durata totale e sosta
    let durataSostaMs = 0;
    const inizioSostaRaw = c.inizioSosta ? new Date(c.inizioSosta) : null;
    const fineSostaRaw   = c.fineSosta   ? new Date(c.fineSosta)   : null;

    if (inizioSostaRaw) {
      const fine = fineSostaRaw ?? fineCorsa; // pausa non chiusa → chiudi ora
      durataSostaMs = Math.max(0, fine.getTime() - inizioSostaRaw.getTime());
    }

    const durataTotaleMs  = fineCorsa.getTime() - inizioCorsa.getTime();
    const durataSostaMin  = Math.round(durataSostaMs / 60_000 * 100) / 100;
    const durataAttivaMin = Math.max(0, Math.round((durataTotaleMs - durataSostaMs) / 60_000 * 100) / 100);
    const durataTotaleMin = durataAttivaMin + durataSostaMin;

    const costoBrutto = Math.round((
      durataAttivaMin * tariffa +
      durataSostaMin  * tariffa * SOSTA_FACTOR
    ) * 100) / 100;

    // UC-8 step 13: prima si sottrae il CREDITO BONUS (13.1), poi i MINUTI del
    // piano tariffario (13.2) sul residuo.
    const saldoBonus        = Number(c.saldoCreditoBonus ?? 0);
    const creditoBonusUsato = Math.min(saldoBonus, costoBrutto);
    const costoDopoBonus    = Math.max(0, Math.round((costoBrutto - creditoBonusUsato) * 100) / 100);

    // Piano tariffario: copre i minuti attivi residui, ma solo fino a coprire il
    // costo rimasto dopo il bonus (consuma solo i minuti effettivamente necessari).
    const minutiResidui      = Number(c.minutiResidui ?? 0);
    const minutiCopribili    = Math.min(durataAttivaMin, minutiResidui);
    const costoCopertoMinuti = Math.min(costoDopoBonus, Math.round(minutiCopribili * tariffa * 100) / 100);
    const minutiPianoUsati   = tariffa > 0 ? costoCopertoMinuti / tariffa : 0;
    const costoNetto         = Math.max(0, Math.round((costoDopoBonus - costoCopertoMinuti) * 100) / 100);

    // step 11-12: aggiorna corsa e mezzo
    await conn.execute(
      `UPDATE Corsa
          SET statoCorsa = 'terminata',
              fineCorsa  = ?,
              fineSosta  = CASE WHEN statoCorsa = 'inPausa' THEN ? ELSE fineSosta END,
              costo      = ?
        WHERE IDCorsa = ?`,
      [fineCorsa, fineCorsa, costoNetto, IDCorsa],
    );
    // step 12: blocca il mezzo per fine corsa, aggiornandone stato e posizione
    // di rilascio (IIN-4) — così la verifica zona usa il punto reale di rilascio.
    if (posizione && Number.isFinite(posizione.lat) && Number.isFinite(posizione.lon)) {
      await conn.execute(
        `UPDATE Mezzo SET stato = 'disponibile', posizione = ST_GeomFromText(?) WHERE IDMezzo = ?`,
        [`POINT(${posizione.lon} ${posizione.lat})`, c.IDMezzo],
      );
    } else {
      await conn.execute(
        `UPDATE Mezzo SET stato = 'disponibile' WHERE IDMezzo = ?`,
        [c.IDMezzo],
      );
    }

    // step 14-15: aggiorna minutiResidui e creditoBonus
    if (minutiPianoUsati > 0 || creditoBonusUsato > 0) {
      await conn.execute(
        `UPDATE Utente
            SET minutiResidui    = GREATEST(0, minutiResidui    - ?),
                saldoCreditoBonus = GREATEST(0, saldoCreditoBonus - ?)
          WHERE IDUtente = ?`,
        [Math.floor(minutiPianoUsati), creditoBonusUsato, userId],
      );
    }

    // step 16.1: IIN-4 – zona designata → bonus
    const [zonaRows] = await conn.execute<RowDataPacket[]>(
      `SELECT z.IDZona, z.nome
         FROM Zona z
         JOIN Mezzo m ON m.IDMezzo = ?
        WHERE z.tipo = 'designata'
          AND ST_Contains(z.coordinate, m.posizione)
        LIMIT 1`,
      [c.IDMezzo],
    );
    let bonusZonaGuadagnato = 0;
    if (zonaRows.length) {
      bonusZonaGuadagnato = BONUS_ZONA;
      const IDCreditoBonus = uuidv4();
      await conn.execute(
        `INSERT INTO CreditoBonus (IDCreditoBonus, dataErogazione, importo, motivazione, IDUtente, IDCorsa)
         VALUES (?, NOW(), ?, ?, ?, ?)`,
        [IDCreditoBonus, BONUS_ZONA, `Rilascio in zona designata: ${zonaRows[0].nome}`, userId, IDCorsa],
      );
      await conn.execute(
        `UPDATE Utente SET saldoCreditoBonus = saldoCreditoBonus + ? WHERE IDUtente = ?`,
        [BONUS_ZONA, userId],
      );
    }

    // step 18.1: UC-11 EffettuaPagamento — gateway mock
    let pagamentoEffettuato = false;
    let IDTransazione: string | null = null;
    let metodoPagamento: string | null = null;

    if (costoNetto > 0 && c.IDMetodoDiPagamento) {
      const esito = await elaboraTransazione(costoNetto, c.IDMetodoDiPagamento);
      IDTransazione   = esito.IDTransazione;
      metodoPagamento = esito.metodoPagamento;
      await conn.execute(
        `INSERT INTO Pagamento (IDPagamento, importo, dataPagamento, stato, IDMetodoDiPagamento, IDCorsa)
         VALUES (?, ?, NOW(), 'elaborato', ?, ?)`,
        [IDTransazione, costoNetto, c.IDMetodoDiPagamento, IDCorsa],
      );
      pagamentoEffettuato = true;
    }

    await conn.commit();

    // AI-2: notifiche avvisi disponibilità zona
    inviaNotificheDisponibilita(c.IDMezzo).catch(() => {});

    return {
      IDCorsa,
      durataTotaleMin,
      durataAttivaMin,
      durataSostaMin,
      costoBrutto,
      minutiPianoUsati: Math.round(minutiPianoUsati),
      creditoBonusUsato,
      costoNetto,
      bonusZonaGuadagnato,
      pagamentoEffettuato,
      IDTransazione,
      metodoPagamento,
      messaggio: 'Corsa terminata con successo!',  // AI-2
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
