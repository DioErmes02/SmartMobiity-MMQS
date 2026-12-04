---
name: project-smartmobility
description: Contesto architetturale e di dominio del progetto Smart Mobility per Zootropolis
metadata: 
  node_type: memory
  type: project
  originSessionId: ddb3de65-327e-4a00-9918-0219c95e3429
---

# Smart Mobility – Zootropolis

Piattaforma integrata per Car sharing, Bike sharing e Scooter sharing nel Comune di Zootropolis. Web application con interfaccia moderna e minimalista.

## Architettura (MVC)
- **VISTA**: UI per 3 attori — VistaUtenti, VistaOperatori, VistaAP
- **CONTROLLO**: logica di dominio — GestioneAccesso, GestioneCorse, GestioneMezzi, GestioneZone, GestionePercorsi, GestionePagamenti, GestionePianiTariffari, GestioneCreditiBonus, GestioneServizioClienti, GestioneAP
- **MODELLO**: persistenza dei dati
- **BLACK-BOX esterne**: MAP & GPS SERVICE, VALIDATION SERVICE, GATEWAY DI PAGAMENTO, SISTEMI SW AP, DBMS MYSQL

## Attori
1. **Utente** – cittadino/visitatore che noleggia mezzi
2. **Operatore** – gestisce flotta, anomalie, manutenzioni, segnalazioni
3. **AP** – Amministrazione Pubblica, analisi strategica

## Mezzi
Tipologie: `auto`, `bici`, `scooter`
Stati: `disponibile`, `prenotato`, `inUso`, `inAnomalia`, `nonDisponibile`

## Entità principali DB
Utente, Documento, MetodoDiPagamento, PianoTariffario, CreditoBonus, Corsa, Pagamento, DocumentazioneMultimediale, Percorso, Mezzo, Anomalia, Manutenzione, Segnalazione, Operatore, Zona, AP, ReportAP + tabelle associative

## Requisiti funzionali chiave
- IF-UT.1–15: ricerca mezzi, prenotazione, sblocco, pausa, fine corsa, pagamento, piani tariffari, percorsi, segnalazioni
- IF-OP.1–7: monitoraggio flotta, anomalie, manutenzioni, segnalazioni, densità zone
- IF-AP.1–5: CO2 risparmiata, corse per tipologia, zone critiche, punti interesse, tratte stradali

## Vincoli non funzionali importanti
- IIN-2: password hash, token bancari cifrati
- AI-1: patente valida obbligatoria per auto/scooter
- AI-3: rimborso automatico corse rimaste attive dopo malfunzionamento
- IQ-1: max 3 tap per prenotare un mezzo con documenti già validi
- IQ-2: multilingua IT/EN

**Why:** Progetto accademico/professionale di sistema completo di Smart Mobility.
**How to apply:** Ogni implementazione deve rispettare l'architettura MVC, il DB schema e i requisiti funzionali documentati.
