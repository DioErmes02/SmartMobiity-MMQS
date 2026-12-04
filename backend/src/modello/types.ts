// ============================================================
//  Smart Mobility – Tipi di dominio (mappatura schema DB)
// ============================================================

export type Ruolo = 'utente' | 'operatore' | 'ap';

export interface Utente {
  IDUtente:          string;
  nome:              string;
  cognome:           string;
  email:             string;
  password:          string;
  saldoCreditoBonus: number;
  minutiResidui:     number | null;
  IDPianoTariffario: string | null;
}

export interface Operatore {
  IDOperatore: string;
  matricola:   string;
  password:    string;
}

export interface AP {
  IDAP:         string;
  dipartimento: string;
  password:     string;
}

export interface Mezzo {
  IDMezzo:        string;
  tipologia:      'auto' | 'bici' | 'scooter';
  stato:          'disponibile' | 'prenotato' | 'inUso' | 'inAnomalia' | 'nonDisponibile';
  modello:        string;
  targa:          string;
  autonomia:      number;
  livelloBatteria: number;
  posizione:      Buffer;
}

export interface Zona {
  IDZona:      string;
  nome:        string;
  coordinate:  Buffer;
  tipo:        'critica' | 'designata';
  IDAP:        string | null;
  IDOperatore: string | null;
}

export interface Corsa {
  IDCorsa:     string;
  statoCorsa:  'attiva' | 'inPausa' | 'terminata';
  inizioCorsa: Date;
  fineCorsa:   Date | null;
  inizioSosta: Date | null;
  fineSosta:   Date | null;
  destinazione: Buffer | null;
  costo:       number;
  IDUtente:    string;
  IDMezzo:     string;
}

export interface Segnalazione {
  IDSegnalazione:   string;
  categoria:        'problemaTecnico' | 'mezzo' | 'reclamo' | 'noleggioEPagamento' | 'altro';
  descrizione:      string;
  stato:            'aperta' | 'inLavorazione' | 'chiusa';
  tempoRisoluzione: string | null;
  IDUtente:         string;
  IDMezzo:          string | null;
}

export interface Anomalia {
  IDAnomalia:  string;
  descrizione: string;
  stato:       'aperta' | 'inLavorazione' | 'chiusa';
  rilevamento: Date;
  IDMezzo:     string;
}

export interface Manutenzione {
  IDManutenzione:  string;
  tipo:            'periodica' | 'ricarica';
  dataPianificata: Date;
  dataEffettiva:   Date | null;
  stato:           'nonCompletata' | 'inEsecuzione' | 'completata';
  IDMezzo:         string;
}

export interface PianoTariffario {
  IDPianoTariffario: string;
  descrizione:       string;
  costo:             number;
  minutiInclusi:     number;
}

export interface Pagamento {
  IDPagamento:         string;
  importo:             number;
  dataPagamento:       Date;
  stato:               'elaborato' | 'fallito' | 'rimborsato';
  IDMetodoDiPagamento: string;
  IDCorsa:             string | null;
  IDPianoTariffario:   string | null;
}

export interface MetodoDiPagamento {
  IDMetodoDiPagamento:  string;
  scadenza:             Date;
  tokenCircuitoBancario: string;
  IDUtente:             string;
}

export interface Documento {
  IDDocumento:      string;
  tipo:             'patente' | 'cartaIdentita';
  scadenza:         Date;
  statoValidazione: 'inValidazione' | 'valido' | 'nonValido';
  IDUtente:         string;
}

export interface CreditoBonus {
  IDCreditoBonus: string;
  dataErogazione: Date;
  importo:        number;
  motivazione:    string;
  IDUtente:       string;
  IDCorsa:        string;
}

export interface ReportAP {
  IDReportAP:               string;
  dataGenerazione:          Date;
  periodoInizio:            Date | null;
  periodoFine:              Date | null;
  co2Risparmiata:           object | null;
  numeroCorse:              object | null;
  puntiInteresseStrategico: object | null;
  transitiTratteStradali:   object | null;
}

export type TokenPayload = {
  id:             string;
  ruolo:          Ruolo;
  identificatore: string;
};
