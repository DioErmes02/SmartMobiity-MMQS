###  **Struttura fisica del Database**

#### **Tabella: Utente**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDUtente | VARCHAR(36) | PK | Identificatore univoco |
| nome | VARCHAR(50) | NOT NULL | Nome dell’utente |
| cognome | VARCHAR(50) | NOT NULL | Cognome dell’utente |
| email | VARCHAR(50) | NOT NULL, UNIQUE | Indirizzo email |
| password | VARCHAR(255) | NOT NULL | Hash della password |
| saldoCreditoBonus | DOUBLE | NULLABLE, DEFAULT 0.00 | Saldo crediti bonus maturati |
| minutiResidui | INTEGER | NULLABLE | Minuti residui del piano |
| IDPianoTariffario | VARCHAR(36) | NULLABLE, FK \-\> PianoTariffario | Piano tariffario associato |

#### **Tabella: Documento**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDDocumento | VARCHAR(36) | PK | Identificatore univoco |
| tipo | ENUM | NOT NULL | Tipo di documento (‘patente’, ‘cartaIdentita’) |
| scadenza | DATE | NOT NULL | Data di scadenza |
| statoValidazione | ENUM | NOT NULL | Stato della validazione (‘inValidazione’, ‘valido’, ‘nonValido’) |
| IDUtente | VARCHAR(36) | NOT NULL, FK \-\> Utente | Utente proprietario |

#### **Tabella: MetodoDiPagamento**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDMetodoDiPagamento | VARCHAR(36) | PK | Identificatore univoco |
| scadenza | DATE | NOT NULL | Data di scadenza |
| tokenCircuitoBancario | VARCHAR(255) | NOT NULL | Token del circuito bancario |
| IDUtente | VARCHAR(36) | NOT NULL, FK \-\> Utente | Utente proprietario |

#### **Tabella: PianoTariffario**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDPianoTariffario | VARCHAR(36) | PK | Identificatore univoco |
| descrizione | VARCHAR(255) | NOT NULL | Descrizione del piano tariffario |
| costo | DOUBLE | NOT NULL | Costo base del piano tariffario |
| minutiInclusi | INTEGER | NOT NULL | Minuti inclusi nel piano tariffario |

#### **Tabella: CreditoBonus**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDCreditoBonus | VARCHAR(36) | PK | Identificatore univoco |
| dataErogazione | DATETIME | NOT NULL | Timestamp dell’erogazione del credito bonus |
| importo | DOUBLE | NOT NULL | Importo del credito bonus |
| motivazione | TEXT | NOT NULL | Motivazione dell’erogazione |
| IDUtente | VARCHAR(36) | NOT NULL, FK \-\> Utente | Utente beneficiario |
| IDCorsa | VARCHAR(36) | NOT NULL, FK \-\> Corsa | Corsa che ha erogato il credito bonus |

#### **Tabella: Corsa**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDCorsa | VARCHAR(36) | PK | Identificatore univoco |
| statoCorsa | ENUM | NOT NULL | Stato della corsa (‘attiva’, ‘inPausa’, ‘terminata’) |
| inizioCorsa | DATETIME | NOT NULL | Timestamp di inizio corsa |
| fineCorsa | DATETIME | NOT NULL | Timestamp di fine corsa |
| inizioSosta | DATETIME | NULLABLE | Timestamp di inizio sosta |
| fineSosta | DATETIME | NULLABLE | Timestamp di fine sosta |
| destinazione | POINT | NOT NULL | Destinazione impostata |
| costo | DOUBLE | NOT NULL, DEFAULT 0.00 | Costo maturato a fine corsa |
| IDUtente | VARCHAR(36) | NOT NULL, FK \-\> Utente | Utente che ha effettuato la corsa |
| IDMezzo | VARCHAR(36) | NOT NULL, FK \-\> Mezzo | Mezzo impiegato |

#### **Tabella: Pagamento**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDPagamento | VARCHAR(36) | PK | Identificatore univoco |
| importo | DOUBLE | NOT NULL | Importo del pagamento |
| dataPagamento | DATETIME | NOT NULL | Timestamp del pagamento |
| stato | ENUM | NOT NULL | Stato del pagamento (‘elaborato’, ‘fallito’, ‘rimborsato’) |
| IDMetodoDiPagamento | VARCHAR(36) | NOT NULL, FK \-\> MetodoDi Pagamento | Metodo di pagamento utilizzato |
| IDCorsa | VARCHAR(36) | NULLABLE, FK \-\> Corsa | Corsa pagata |
| IDPianoTariffario | VARCHAR(36) | NULLABLE, FK \-\> PianoTariffario | Piano tariffario pagato |

#### **Tabella: DocumentazioneMultimediale**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDDocumentazione Multimediale | VARCHAR(36) | PK | Identificatore univoco |
| URLRisorsa | VARCHAR(255) | NOT NULL | URL della risorsa |
| IDCorsa | VARCHAR(36) | NOT NULL, FK \-\> Corsa | Corsa di riferimento |

#### **Tabella: Percorso**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDPercorso | VARCHAR(36) | PK | Identificatore univoco |
| tipo | ENUM | NOT NULL | Tipo di percorso (‘standard’, ‘ottimizzato’) |
| tracciatoGPS | LINESTRING | NOT NULL | Tracciato GPS del percorso |

#### **Tabella: Mezzo**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDMezzo | VARCHAR(36) | PK | Identificatore univoco |
| tipologia | ENUM | NOT NULL | Tipologia di mezzo (‘auto’, ‘bici’, ‘scooter’) |
| stato | ENUM | NOT NULL | Stato del mezzo (‘disponibile’, ‘prenotato’, ‘inUso’, ‘inAnomalia’, ‘nonDisponibile’) |
| modello | VARCHAR(50) | NOT NULL | Modello del mezzo |
| targa | VARCHAR(20) | NOT NULL, UNIQUE | Targa del mezzo immatricolato |
| autonomia | DOUBLE | NOT NULL | Autonomia residua (km) |
| livelloBatteria | INTEGER | NOT NULL | Livello della batteria (%) |
| posizione | POINT | NOT NULL | Posizione geografica del mezzo |

#### **Tabella: Anomalia**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDAnomalia | VARCHAR(36) | PK | Identificatore univoco |
| descrizione | TEXT | NOT NULL | Descrizione dell’anomalia |
| stato | ENUM | NOT NULL, DEFAULT ‘aperta’ | Stato dell’anomalia (‘aperta’, ‘inLavorazione’, ‘chiusa’) |
| rilevamento | DATETIME | NOT NULL | Timestamp del rilevamento automatico |
| IDMezzo | VARCHAR(36) | NOT NULL, FK \-\> Mezzo | Mezzo coinvolto |

#### **Tabella: Manutenzione**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDManutenzione | VARCHAR(36) | PK | Identificatore univoco |
| tipo | ENUM | NOT NULL | Tipo di manutenzione (‘periodica’, ‘ricarica’) |
| dataPianificata | DATE | NOT NULL | Data pianificata della manutenzione |
| dataEffettiva | DATE | NULLABLE | Data effettiva della manutenzione |
| stato | ENUM | NOT NULL, DEFAULT ‘nonCompletata’ | Stato della manutenzione (‘nonCompletata’, ‘inEsecuzione’, ‘completata’) |
| IDMezzo | VARCHAR(36) | NOT NULL, FK \-\> Mezzo | Mezzo sottoposto alla manutenzione |

#### **Tabella: Segnalazione**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDSegnalazione | VARCHAR(36) | PK | Identificatore univoco |
| categoria | ENUM | NOT NULL | Categoria della segnalazione (‘problemaTecnico’, ‘mezzo’, ‘reclamo’, ‘noleggioEPagamento’, ‘altro') |
| descrizione | TEXT | NOT NULL | Testo della segnalazione |
| stato | ENUM | NOT NULL, DEFAULT ‘aperta’ | Stato della segnalazione (‘aperta’, ‘inLavorazione’, ‘chiusa’) |
| tempoRisoluzione | TIME | NULLABLE | Tempo effettivo di risoluzione |
| IDUtente | VARCHAR(36) | NOT NULL, FK \-\> Utente | Utente segnalante |
| IDMezzo | VARCHAR(36) | NULLABLE, FK \-\> Mezzo | Mezzo coinvolto |

#### **Tabella: Operatore**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDOperatore | VARCHAR(36) | PK | Identificatore univoco |
| matricola | VARCHAR(20) | NOT NULL, UNIQUE | Matricola aziendale |
| password | VARCHAR(255) | NOT NULL | Hash della password |

#### **Tabella: Zona**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDZona | VARCHAR(36) | PK | Identificatore univoco |
| nome | VARCHAR(100) | NOT NULL | Nome della zona |
| coordinate | POLYGON | NOT NULL | Perimetro geografico della zona |
| tipo | ENUM | NOT NULL | Tipo di zona (‘critica’, ‘designata’) |
| IDAP | VARCHAR(36) | NULLABLE, FK \-\> AP | Ente responsabile della definizione della zona critica |
| IDOperatore | VARCHAR(36) | NULLABLE, FK \-\> Operatore | Operatore responsabile della definizione della zona designata |

#### **Tabella: AP**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDAP | VARCHAR(36) | PK | Identificatore univoco |
| dipartimento | VARCHAR(100), UNIQUE | NOT NULL | Nome del dipartimento |
| password | VARCHAR(255) | NOT NULL | Hash della password |

#### **Tabella: ReportAP**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDReportAP | VARCHAR(36) | PK | Identificatore univoco |
| dataGenerazione | DATETIME | NOT NULL | Timestamp di generazione del report |
| periodoInizio | DATE | NULLABLE | Inizio del periodo analizzato |
| periodoFine | DATE | NULLABLE | Fine del periodo analizzato |
| co2Risparmiata | JSON | NULLABLE | Dati CO2risparmiata |
| numeroCorse | JSON | NULLABLE | Dati sul conteggio delle corse |
| puntiInteresse Strategico | JSON | NULLABLE | Dati sui punti di interesse strategico |
| transitiTratte Stradali | JSON | NULLABLE | Dati sui transiti per tratta stradale |

#### **Tabella associativa: UtenteInteressatoAZona**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDUtente | VARCHAR(36) | PK, FK \-\> Utente | Utente interessato |
| IDZona | VARCHAR(36) | PK, FK \-\> Zona | Zona designata di interesse |

#### **Tabella associativa: PercorsoFormaCorsa**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDPercorso | VARCHAR(36) | PK, FK \-\> Percorso | Riferimento al percorso |
| IDCorsa | VARCHAR(36) | PK, FK \-\> Corsa | Riferimento alla corsa |

#### **Tabella associativa: OperatoreMonitoraAnomalia**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDOperatore | VARCHAR(36) | PK, FK \-\> Operatore | Operatore assegnato |
| IDAnomalia | VARCHAR(36) | PK, FK \-\> Anomalia | Anomalia monitorata |

#### **Tabella associativa: OperatoreRevisionaManutenzione**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDOperatore | VARCHAR(36) | PK, FK \-\> Operatore | Operatore assegnato |
| IDManutenzione | VARCHAR(36) | PK, FK \-\> Manutenzione | Intervento supervizionato |

#### **Tabella associativa: OperatoreControllaSegnalazione**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDOperatore | VARCHAR(36) | PK, FK \-\> Operatore | Operatore assegnato |
| IDSegnalazione | VARCHAR(36) | PK, FK \-\> Segnalazione | Segnalazione gestita |

#### **Tabella associativa: APConsultaReportAP**

| Attributo | Tipo | Vincoli | Descrizione |
| :---- | :---- | :---- | :---- |
| IDAP | VARCHAR(36) | PK, FK \-\> AP | Ente che ha consultato il report |
| IDReportAP | VARCHAR(36) | PK, FK \-\> ReportAP | Report consultato |

   
