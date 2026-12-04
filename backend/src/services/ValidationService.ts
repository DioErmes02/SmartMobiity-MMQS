// ============================================================
//  BLACK-BOX: VALIDATION SERVICE (contestoSmartMobility.md §1.4.1.4)
//  Servizio esterno per la verifica di validità dei documenti
//  (patente e cartaIdentita). Dato il codice del documento
//  (= IDDocumento), restituisce l'esito di validità e la data di
//  scadenza rilevata automaticamente.
//
//  Mock locale: simula la risposta del servizio esterno.
//  Regola del mock (deterministica, per consentire i test):
//   - formato non valido (meno di 6 caratteri alfanumerici) → non valido;
//   - codice che termina con '0' → documento scaduto (non valido);
//   - altrimenti → valido, scadenza = oggi + 10 anni.
// ============================================================

export type TipoDocumento = 'patente' | 'cartaIdentita';

export interface EsitoValidazione {
  valido:   boolean;
  scadenza: string | null;   // 'YYYY-MM-DD' se determinabile
}

export async function verificaDocumento(
  codice: string,
  _tipo: TipoDocumento,
): Promise<EsitoValidazione> {
  // Simula la latenza di rete del servizio esterno
  await new Promise(r => setTimeout(r, 150));

  const code = codice.trim().toUpperCase();

  // Formato non plausibile → non valido
  if (!/^[A-Z0-9]{6,20}$/.test(code)) {
    return { valido: false, scadenza: null };
  }

  // Codice che termina con '0' → simula documento scaduto
  if (code.endsWith('0')) {
    const scaduta = new Date();
    scaduta.setFullYear(scaduta.getFullYear() - 1);
    return { valido: false, scadenza: scaduta.toISOString().slice(0, 10) };
  }

  // Documento valido: scadenza rilevata (oggi + 10 anni)
  const scadenza = new Date();
  scadenza.setFullYear(scadenza.getFullYear() + 10);
  return { valido: true, scadenza: scadenza.toISOString().slice(0, 10) };
}
