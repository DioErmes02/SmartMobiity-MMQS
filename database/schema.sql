-- ============================================================
--  Smart Mobility Zootropolis – Schema completo del database
-- ============================================================

CREATE DATABASE IF NOT EXISTS smart_mobility CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_mobility;

-- ----------------------------------------------------------
-- Entità senza dipendenze
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS PianoTariffario (
  IDPianoTariffario  VARCHAR(36)  NOT NULL,
  descrizione        VARCHAR(255) NOT NULL,
  costo              DOUBLE       NOT NULL,
  minutiInclusi      INTEGER      NOT NULL,
  PRIMARY KEY (IDPianoTariffario)
);

CREATE TABLE IF NOT EXISTS Operatore (
  IDOperatore  VARCHAR(36)  NOT NULL,
  matricola    VARCHAR(20)  NOT NULL,
  password     VARCHAR(255) NOT NULL,
  PRIMARY KEY (IDOperatore),
  UNIQUE KEY uq_matricola (matricola)
);

CREATE TABLE IF NOT EXISTS AP (
  IDAP         VARCHAR(36)  NOT NULL,
  dipartimento VARCHAR(100) NOT NULL,
  password     VARCHAR(255) NOT NULL,
  PRIMARY KEY (IDAP),
  UNIQUE KEY uq_dipartimento (dipartimento)
);

-- ----------------------------------------------------------
-- Utente
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Utente (
  IDUtente          VARCHAR(36)  NOT NULL,
  nome              VARCHAR(50)  NOT NULL,
  cognome           VARCHAR(50)  NOT NULL,
  email             VARCHAR(50)  NOT NULL,
  password          VARCHAR(255) NOT NULL,
  saldoCreditoBonus DOUBLE       DEFAULT 0.00,
  minutiResidui     INTEGER,
  IDPianoTariffario VARCHAR(36),
  PRIMARY KEY (IDUtente),
  UNIQUE KEY uq_email (email),
  CONSTRAINT fk_utente_piano FOREIGN KEY (IDPianoTariffario) REFERENCES PianoTariffario(IDPianoTariffario)
);

-- ----------------------------------------------------------
-- Documenti e metodi di pagamento (dipendono da Utente)
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Documento (
  IDDocumento       VARCHAR(36)  NOT NULL,
  tipo              ENUM('patente','cartaIdentita') NOT NULL,
  scadenza          DATE         NOT NULL,
  statoValidazione  ENUM('inValidazione','valido','nonValido') NOT NULL,
  IDUtente          VARCHAR(36)  NOT NULL,
  PRIMARY KEY (IDDocumento),
  CONSTRAINT fk_doc_utente FOREIGN KEY (IDUtente) REFERENCES Utente(IDUtente) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS MetodoDiPagamento (
  IDMetodoDiPagamento  VARCHAR(36)  NOT NULL,
  scadenza             DATE         NOT NULL,
  tokenCircuitoBancario VARCHAR(255) NOT NULL,
  predefinito          TINYINT(1)   NOT NULL DEFAULT 0,
  IDUtente             VARCHAR(36)  NOT NULL,
  PRIMARY KEY (IDMetodoDiPagamento),
  CONSTRAINT fk_mdp_utente FOREIGN KEY (IDUtente) REFERENCES Utente(IDUtente) ON DELETE CASCADE
);

-- ----------------------------------------------------------
-- Mezzo
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Mezzo (
  IDMezzo        VARCHAR(36) NOT NULL,
  tipologia      ENUM('auto','bici','scooter') NOT NULL,
  stato          ENUM('disponibile','prenotato','inUso','inAnomalia','nonDisponibile') NOT NULL,
  modello        VARCHAR(50) NOT NULL,
  targa          VARCHAR(20) NOT NULL,
  autonomia      DOUBLE      NOT NULL,
  livelloBatteria INTEGER    NOT NULL,
  posizione      POINT       NOT NULL,
  PRIMARY KEY (IDMezzo),
  UNIQUE KEY uq_targa (targa),
  SPATIAL INDEX idx_posizione (posizione)
);

-- ----------------------------------------------------------
-- Zone (dipendono da AP e Operatore)
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Zona (
  IDZona      VARCHAR(36)  NOT NULL,
  nome        VARCHAR(100) NOT NULL,
  coordinate  POLYGON      NOT NULL,
  tipo        ENUM('critica','designata') NOT NULL,
  IDAP        VARCHAR(36),
  IDOperatore VARCHAR(36),
  PRIMARY KEY (IDZona),
  SPATIAL INDEX idx_coordinate (coordinate),
  CONSTRAINT fk_zona_ap         FOREIGN KEY (IDAP)        REFERENCES AP(IDAP),
  CONSTRAINT fk_zona_operatore  FOREIGN KEY (IDOperatore) REFERENCES Operatore(IDOperatore)
);

-- ----------------------------------------------------------
-- Corsa (dipende da Utente e Mezzo)
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Corsa (
  IDCorsa     VARCHAR(36)  NOT NULL,
  statoCorsa  ENUM('attiva','inPausa','terminata') NOT NULL,
  inizioCorsa DATETIME     NOT NULL,
  fineCorsa   DATETIME,
  inizioSosta DATETIME,
  fineSosta   DATETIME,
  destinazione POINT,
  costo       DOUBLE       NOT NULL DEFAULT 0.00,
  IDUtente    VARCHAR(36)  NOT NULL,
  IDMezzo     VARCHAR(36)  NOT NULL,
  PRIMARY KEY (IDCorsa),
  CONSTRAINT fk_corsa_utente FOREIGN KEY (IDUtente) REFERENCES Utente(IDUtente),
  CONSTRAINT fk_corsa_mezzo  FOREIGN KEY (IDMezzo)  REFERENCES Mezzo(IDMezzo)
);

-- ----------------------------------------------------------
-- Prenotazione (UC-7 PrenotaMezzo)
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Prenotazione (
  IDPrenotazione   VARCHAR(36)  NOT NULL,
  dataPrenotazione DATETIME     NOT NULL,
  scadenza         DATETIME     NOT NULL,
  stato            ENUM('attiva','annullata','completata') NOT NULL DEFAULT 'attiva',
  IDUtente         VARCHAR(36)  NOT NULL,
  IDMezzo          VARCHAR(36)  NOT NULL,
  PRIMARY KEY (IDPrenotazione),
  CONSTRAINT fk_pren_utente FOREIGN KEY (IDUtente) REFERENCES Utente(IDUtente),
  CONSTRAINT fk_pren_mezzo  FOREIGN KEY (IDMezzo)  REFERENCES Mezzo(IDMezzo)
);

-- ----------------------------------------------------------
-- Pagamento
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Pagamento (
  IDPagamento          VARCHAR(36) NOT NULL,
  importo              DOUBLE      NOT NULL,
  dataPagamento        DATETIME    NOT NULL,
  stato                ENUM('elaborato','fallito','rimborsato') NOT NULL,
  IDMetodoDiPagamento  VARCHAR(36) NOT NULL,
  IDCorsa              VARCHAR(36),
  IDPianoTariffario    VARCHAR(36),
  PRIMARY KEY (IDPagamento),
  CONSTRAINT fk_pag_mdp   FOREIGN KEY (IDMetodoDiPagamento) REFERENCES MetodoDiPagamento(IDMetodoDiPagamento),
  CONSTRAINT fk_pag_corsa FOREIGN KEY (IDCorsa)             REFERENCES Corsa(IDCorsa),
  CONSTRAINT fk_pag_piano FOREIGN KEY (IDPianoTariffario)   REFERENCES PianoTariffario(IDPianoTariffario)
);

-- ----------------------------------------------------------
-- CreditoBonus
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS CreditoBonus (
  IDCreditoBonus  VARCHAR(36)  NOT NULL,
  dataErogazione  DATETIME     NOT NULL,
  importo         DOUBLE       NOT NULL,
  motivazione     TEXT         NOT NULL,
  IDUtente        VARCHAR(36)  NOT NULL,
  IDCorsa         VARCHAR(36)  NOT NULL,
  PRIMARY KEY (IDCreditoBonus),
  CONSTRAINT fk_cb_utente FOREIGN KEY (IDUtente) REFERENCES Utente(IDUtente),
  CONSTRAINT fk_cb_corsa  FOREIGN KEY (IDCorsa)  REFERENCES Corsa(IDCorsa)
);

-- ----------------------------------------------------------
-- DocumentazioneMultimediale
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS DocumentazioneMultimediale (
  IDDocumentazioneMultimediale  VARCHAR(36)  NOT NULL,
  URLRisorsa                    VARCHAR(255) NOT NULL,
  IDCorsa                       VARCHAR(36)  NOT NULL,
  PRIMARY KEY (IDDocumentazioneMultimediale),
  CONSTRAINT fk_dm_corsa FOREIGN KEY (IDCorsa) REFERENCES Corsa(IDCorsa)
);

-- ----------------------------------------------------------
-- Percorso
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Percorso (
  IDPercorso   VARCHAR(36) NOT NULL,
  tipo         ENUM('standard','ottimizzato') NOT NULL,
  tracciatoGPS LINESTRING  NOT NULL,
  PRIMARY KEY (IDPercorso),
  SPATIAL INDEX idx_tracciato (tracciatoGPS)
);

-- ----------------------------------------------------------
-- Anomalia
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Anomalia (
  IDAnomalia   VARCHAR(36)  NOT NULL,
  descrizione  TEXT         NOT NULL,
  stato        ENUM('aperta','inLavorazione','chiusa') NOT NULL DEFAULT 'aperta',
  rilevamento  DATETIME     NOT NULL,
  IDMezzo      VARCHAR(36)  NOT NULL,
  PRIMARY KEY (IDAnomalia),
  CONSTRAINT fk_anomalia_mezzo FOREIGN KEY (IDMezzo) REFERENCES Mezzo(IDMezzo)
);

-- ----------------------------------------------------------
-- Manutenzione
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Manutenzione (
  IDManutenzione  VARCHAR(36) NOT NULL,
  tipo            ENUM('periodica','ricarica') NOT NULL,
  dataPianificata DATE        NOT NULL,
  dataEffettiva   DATE,
  stato           ENUM('nonCompletata','inEsecuzione','completata') NOT NULL DEFAULT 'nonCompletata',
  IDMezzo         VARCHAR(36) NOT NULL,
  PRIMARY KEY (IDManutenzione),
  CONSTRAINT fk_man_mezzo FOREIGN KEY (IDMezzo) REFERENCES Mezzo(IDMezzo)
);

-- ----------------------------------------------------------
-- Segnalazione
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Segnalazione (
  IDSegnalazione   VARCHAR(36)  NOT NULL,
  categoria        ENUM('problemaTecnico','mezzo','reclamo','noleggioEPagamento','altro') NOT NULL,
  descrizione      TEXT         NOT NULL,
  stato            ENUM('aperta','inLavorazione','chiusa') NOT NULL DEFAULT 'aperta',
  tempoRisoluzione TIME,
  IDUtente         VARCHAR(36)  NOT NULL,
  IDMezzo          VARCHAR(36),
  PRIMARY KEY (IDSegnalazione),
  CONSTRAINT fk_seg_utente FOREIGN KEY (IDUtente) REFERENCES Utente(IDUtente),
  CONSTRAINT fk_seg_mezzo  FOREIGN KEY (IDMezzo)  REFERENCES Mezzo(IDMezzo)
);

-- ----------------------------------------------------------
-- PuntoInteresseStrategico (UC-21)
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS PuntoInteresseStrategico (
  IDPunto   VARCHAR(36)  NOT NULL,
  nome      VARCHAR(100) NOT NULL,
  tipo      ENUM('stazione','metro','università','piazza','ospedale','altro') NOT NULL,
  posizione POINT        NOT NULL,
  PRIMARY KEY (IDPunto),
  SPATIAL INDEX idx_pis_pos (posizione)
);

-- ----------------------------------------------------------
-- TrattaStradalePredefinita (UC-22)
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS TrattaStradalePredefinita (
  IDTratta  VARCHAR(36)  NOT NULL,
  nome      VARCHAR(100) NOT NULL,
  tracciato LINESTRING   NOT NULL,
  startLat  DOUBLE       NOT NULL,
  startLon  DOUBLE       NOT NULL,
  endLat    DOUBLE       NOT NULL,
  endLon    DOUBLE       NOT NULL,
  PRIMARY KEY (IDTratta),
  SPATIAL INDEX idx_tratta (tracciato)
);

-- ----------------------------------------------------------
-- ReportAP
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS ReportAP (
  IDReportAP               VARCHAR(36) NOT NULL,
  dataGenerazione          DATETIME    NOT NULL,
  periodoInizio            DATE,
  periodoFine              DATE,
  co2Risparmiata           JSON,
  numeroCorse              JSON,
  puntiInteresseStrategico JSON,
  transitiTratteStradali   JSON,
  PRIMARY KEY (IDReportAP)
);

-- ----------------------------------------------------------
-- Notifica (UC-4 ImpostaAvvisoDisponibilita – AI-2)
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS Notifica (
  IDNotifica  VARCHAR(36)  NOT NULL,
  messaggio   TEXT         NOT NULL,
  letta       TINYINT(1)   NOT NULL DEFAULT 0,
  creata      DATETIME     NOT NULL,
  IDUtente    VARCHAR(36)  NOT NULL,
  IDZona      VARCHAR(36),
  PRIMARY KEY (IDNotifica),
  CONSTRAINT fk_notif_utente FOREIGN KEY (IDUtente) REFERENCES Utente(IDUtente) ON DELETE CASCADE,
  CONSTRAINT fk_notif_zona   FOREIGN KEY (IDZona)   REFERENCES Zona(IDZona)     ON DELETE SET NULL
);

-- ----------------------------------------------------------
-- Tabelle associative
-- ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS UtenteInteressatoAZona (
  IDUtente VARCHAR(36) NOT NULL,
  IDZona   VARCHAR(36) NOT NULL,
  PRIMARY KEY (IDUtente, IDZona),
  CONSTRAINT fk_uiz_utente FOREIGN KEY (IDUtente) REFERENCES Utente(IDUtente) ON DELETE CASCADE,
  CONSTRAINT fk_uiz_zona   FOREIGN KEY (IDZona)   REFERENCES Zona(IDZona)   ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS PercorsoFormaCorsa (
  IDPercorso VARCHAR(36) NOT NULL,
  IDCorsa    VARCHAR(36) NOT NULL,
  PRIMARY KEY (IDPercorso, IDCorsa),
  CONSTRAINT fk_pfc_percorso FOREIGN KEY (IDPercorso) REFERENCES Percorso(IDPercorso),
  CONSTRAINT fk_pfc_corsa    FOREIGN KEY (IDCorsa)    REFERENCES Corsa(IDCorsa)
);

CREATE TABLE IF NOT EXISTS OperatoreMonitoraAnomalia (
  IDOperatore VARCHAR(36) NOT NULL,
  IDAnomalia  VARCHAR(36) NOT NULL,
  PRIMARY KEY (IDOperatore, IDAnomalia),
  CONSTRAINT fk_oma_op  FOREIGN KEY (IDOperatore) REFERENCES Operatore(IDOperatore),
  CONSTRAINT fk_oma_an  FOREIGN KEY (IDAnomalia)  REFERENCES Anomalia(IDAnomalia)
);

CREATE TABLE IF NOT EXISTS OperatoreRevisionaManutenzione (
  IDOperatore    VARCHAR(36) NOT NULL,
  IDManutenzione VARCHAR(36) NOT NULL,
  PRIMARY KEY (IDOperatore, IDManutenzione),
  CONSTRAINT fk_orm_op  FOREIGN KEY (IDOperatore)    REFERENCES Operatore(IDOperatore),
  CONSTRAINT fk_orm_man FOREIGN KEY (IDManutenzione) REFERENCES Manutenzione(IDManutenzione)
);

CREATE TABLE IF NOT EXISTS OperatoreControllaSegnalazione (
  IDOperatore    VARCHAR(36) NOT NULL,
  IDSegnalazione VARCHAR(36) NOT NULL,
  PRIMARY KEY (IDOperatore, IDSegnalazione),
  CONSTRAINT fk_ocs_op  FOREIGN KEY (IDOperatore)    REFERENCES Operatore(IDOperatore),
  CONSTRAINT fk_ocs_seg FOREIGN KEY (IDSegnalazione) REFERENCES Segnalazione(IDSegnalazione)
);

CREATE TABLE IF NOT EXISTS APConsultaReportAP (
  IDAP       VARCHAR(36) NOT NULL,
  IDReportAP VARCHAR(36) NOT NULL,
  PRIMARY KEY (IDAP, IDReportAP),
  CONSTRAINT fk_acr_ap     FOREIGN KEY (IDAP)       REFERENCES AP(IDAP),
  CONSTRAINT fk_acr_report FOREIGN KEY (IDReportAP) REFERENCES ReportAP(IDReportAP)
);
