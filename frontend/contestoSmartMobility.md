## **1.1**    **Introduzione**

Il sistema "Smart Mobility" è una piattaforma integrata progettata per la gestione digitale e il supporto all’erogazione di servizi di mobilità sostenibile condivisa, specificatamente Car sharing, Bike sharing e Scooter sharing. 

L’obiettivo primario è facilitare l'accesso tempestivo ai mezzi per gli utenti, supportare gli operatori del servizio nell’ottimizzazione della distribuzione della flotta attraverso la visualizzazione di dati sulla densità territoriale dei mezzi e nel monitoraggio delle manutenzioni, delle segnalazioni e delle anomalie, e fornire dati strategici all'Amministrazione Pubblica. 

Il software coprirà l'intero ciclo di vita del noleggio (dalla ricerca al pagamento) e l'analisi telemetrica di base per verificare lo stato e l'autonomia dei mezzi. 

## **1.2**    **Contesto di business**

Il comune di Zootropolis ha la stringente necessità di far fronte ai problemi di inquinamento e congestione del traffico urbano introducendo un sistema di mobilità sostenibile. 

Il sistema deve funzionare in un contesto urbano complesso e mira a creare un "Ecosistema in Equilibrio" tra tutti gli attori coinvolti, fornendo loro gli strumenti informativi necessari per ridurre le attuali inefficienze, come lo squilibrio tra domanda e offerta e i tempi di attesa elevati.

In questo contesto, è essenziale garantire un'elevata affidabilità e trasparenza per consolidare la fiducia degli utenti (prevenendo frodi ed errori) e promuovere l'integrazione del nuovo servizio di sharing con i "punti di interesse strategico" della città, favorendo, attraverso la disponibilità e l’accessibilità del servizio, una progressiva riduzione dell’uso del veicolo privato.

## **1.3**    **Stakeholder**

Il sistema deve funzionare in un contesto urbano con 3 attori principali.

### **1.3.1**    **Utenti**

Cittadini e visitatori che fruiscono fisicamente dei mezzi in sharing per i propri spostamenti all'interno del contesto urbano. 

Affinché la loro esperienza d'uso risulti ottimale, essi hanno la necessità primaria di:

* Trovare rapidamente un mezzo disponibile  
* Prenotare e sbloccare facilmente il mezzo  
* Pagare in modo sicuro e veloce  
* Avere fiducia nel sistema (no frodi, no errori)  
* Ricevere suggerimenti intelligenti (zone, mezzi)  
* Avere un sistema di supporto cliente efficiente e reattivo in caso di problemi

### **1.3.2**    **Operatori del Servizio**

Entità che possiede, gestisce e monitora la flotta dei mezzi, occupandosi della loro manutenzione ed erogando il servizio clienti.

Le esigenze sono volte a:

* Massimizzare utilizzo flotta  
* Ridurre furti e vandalismo  
* Ottimizzare redistribuzione mezzi  
* Ridurre costi operativi  
* Monitorare anomalie  
* Incentivare comportamenti virtuosi da parte dell’utenza

### **1.3.3**    **Amministrazione Pubblica**

Ente governativo locale che agisce in veste di "organo di controllo". 

Essa è fortemente interessata a:

* Ridurre traffico e inquinamento  
* Monitorare utilizzo mobilità  
* Garantire sicurezza urbana  
* Avere dati per decisioni strategiche

## **1.4**    **Diagramma delle Componenti**

### **1.4.1**    **Specifica delle componenti**

#### **1.4.1.1**    **Componente: VISTA**

È il punto di accesso al sistema per tutti gli attori coinvolti: Utenti, Operatori e Amministrazione Pubblica.   
Si occupa della presentazione delle informazioni e della raccolta degli input provenienti dagli attori del sistema.   
Gestisce la visualizzazione dinamica dello stato del servizio, delle informazioni sui mezzi e dei dati necessari alle diverse tipologie di utenza.   
Inoltre, riceve dal MODELLO gli aggiornamenti sullo stato persistente del sistema, garantendo la coerenza tra interfaccia e dati correnti.

#### **1.4.1.2**    **Componente: CONTROLLO**

Coordina il flusso operativo del sistema, fungendo da intermediario tra VISTA, MODELLO e BLACK-BOX.  
Applica le regole di dominio e governa i processi applicativi principali, tra cui la gestione del noleggio dei mezzi, il controllo della mobilità urbana, la gestione delle segnalazioni e il coordinamento dei flussi di pagamento e validazione.   
Elabora le richieste provenienti dalla VISTA e orchestra le operazioni necessarie attraverso il MODELLO e le BLACK-BOX.  
Inoltre, interroga il MODELLO per ottenere lo stato aggiornato del sistema e utilizza le informazioni rese disponibili dalla VISTA per costruire e coordinare le operazioni applicative richieste dagli attori.

#### **1.4.1.3**    **Componente: MODELLO**

Rappresenta il nucleo informativo persistente dell’intero ecosistema di Zootropolis.   
Gestisce la memorizzazione, l’integrità e l’aggiornamento delle informazioni di dominio, come quelle relative agli utenti, ai mezzi, alle corse, alle segnalazioni, ai pagamenti e così via.   
Fornisce i dati necessari al CONTROLLO e inoltre, fornisce alla VISTA gli aggiornamenti di stato, assicurando la sincronizzazione del sistema.

#### **1.4.1.4**    **Componenti esterne: BLACK-BOX**

Il sistema interagisce con una serie di servizi esterni necessari al corretto funzionamento dell’ecosistema applicativo:

* **MAP & GPS SERVICE (Servizio di geolocalizzazione)**  
  Fornisce servizi di mappatura, coordinate geografiche e verifica geografica per supportare la gestione della mobilità.  
* **VALIDATION SERVICE (Servizio di validazione documenti)**  
  Consente la verifica automatizzata dell’identità degli utenti e dell’idoneità alla guida.  
* **GATEWAY DI PAGAMENTO (Servizio di pagamento)**  
  Gestisce in modo sicuro le transazioni economiche utilizzando i metodi di pagamento.  
* **SISTEMI SW AP (Sistemi software dell'Amministrazione Pubblica)**  
  Ricevono dati aggregati sulla mobilità urbana per supportare decisioni strategiche.  
* **DBMS MYSQL (Servizio di salvataggio dati)**  
  Garantisce la persistenza, l'integrità e la disponibilità dei dati del sistema.

### **1.4.2**    **Specifica delle interfacce**

#### **1.4.2.1**    **Interfacce fornite dalla VISTA**

* **VISUALIZZA:** Richiesta dal CONTROLLO. Permette di coordinare la presentazione delle informazioni e la raccolta degli input verso i diversi attori del sistema. I metodi sono organizzati per tipologia di attore (Utente, Operatore, AP) e coprono tutte le operazioni di visualizzazione, selezione e inserimento dati.

#### **1.4.2.2**    **Interfacce fornite dal CONTROLLO**

* **ACCESSO:** Richiesta dalla VISTA. Gestisce il ciclo di vita delle sessioni autenticate: dal login iniziale al mantenimento della sessione attiva fino alla disconnessione. Garantisce l’instradamento univoco degli attori verso le rispettive aree funzionali del sistema.  
* **CONTROLLO MOBILITÀ:** Richiesta dalla VISTA. Gestisce le operazioni legate al monitoraggio della mobilità urbana, alla configurazione territoriale e della flotta, alla gestione delle segnalazioni, al calcolo dei percorsi e del loro costo stimato, all’attivazione del blocco forzato di un mezzo. Espone tre tipologie di funzionalità: informative, che restituiscono dati sullo stato del sistema senza modificarlo (ottieni/calcola/verifica); operative, che producono un effetto attivo sul sistema o verso gli attori (attiva/invia); di configurazione, che aggiornano preferenze e parametri che condizionano il comportamento futuro del sistema (preferenza).  
* **NOLEGGIO MEZZI:** Richiesta dalla VISTA. Gestisce l’intero ciclo di vita del noleggio: dalla prenotazione al termine della corsa, inclusi la gestione tariffaria, la richiesta di validazione dei documenti, l’invio di documentazione multimediale, la verifica del rilascio del mezzo, il calcolo del costo finale, l’erogazione dell’eventuale credito bonus e la richiesta del pagamento.  
* **API AP:** Richiesta dai SISTEMI SW AP. Permette di esportare report sulla mobilità urbana verso i sistemi del Comune di Zootropolis, garantendo la piena interoperabilità istituzionale.

#### **1.4.2.3**    **Interfacce fornite dal MODELLO**

* **RICHIESTA DATI:** Richiesta dal CONTROLLO. Espone funzionalità di sola lettura per interrogare lo stato dell’ecosistema senza alterarlo. Consente di recuperare le informazioni necessarie all’elaborazione delle operazioni applicative.  
* **AGGIORNAMENTO DATI:** Richiesta dalla VISTA. Permette di ricevere lo stato del sistema aggiornato, consentendo di sincronizzare la rappresentazione mostrata agli attori con il reale stato applicativo.

#### **1.4.2.4**    **Interfacce fornite dalle BLACK-BOX**

* **PAGAMENTO:** Interfaccia fornita dal GATEWAY DI PAGAMENTO e richiesta dal CONTROLLO. Permette di gestire le operazioni di verifica e finalizzazione delle transazioni economiche in modo sicuro.  
* **MAPPAGGIO:** Interfaccia fornita da MAP & GPS SERVICE e richiesta dal CONTROLLO. Supporta il calcolo delle distanze e le elaborazioni geografiche necessarie alla gestione della mobilità.  
* **VALIDAZIONE:** Interfaccia fornita da VALIDATION SERVICE e richiesta dal CONTROLLO. Permette di validare i documenti d’identità e la patente di guida degli utenti per garantire la sicurezza del servizio.  
* **SALVATAGGIO DATI:** Interfaccia fornita da DBMS MYSQL e richiesta dal MODELLO. Permette di eseguire query SQL (lettura/scrittura).

## **1.5   Diagramma delle Classi**

### **1.5.1**    **Specifiche delle Classi**

#### **1.5.1.1**    **Classi della VISTA**

* **VistaUtenti**: Vista dedicata agli Utenti del servizio di Smart Mobility. Espone pannelli per il profilo, la mappa interattiva, il noleggio e le segnalazioni. Offre funzionalità per la visualizzazione dei mezzi con la possibilità di impostare filtri, dei piani tariffari, delle zone designate, del percorso e della stima del costo, la consultazione delle caratteristiche di un mezzo, l'avvio e la gestione della corsa (pausa, ripresa, fine) e l'invio di segnalazioni al servizio clienti.  
* **VistaOperatori**: Vista dedicata agli Operatori del Servizio. Espone il pannello per il profilo, una dashboard della flotta, una mappa telemetrica, una tabella degli alert, pannelli di configurazione e di gestione dei media. Permette di monitorare lo stato dei mezzi filtrabili per stato d’interesse, soglia di autonomia e manutenzione periodica, visualizzare i mezzi in anomalia, controllare la densità della flotta per zona, esaminare la documentazione multimediale allegata dagli utenti prima delle corse, consultare le segnalazioni e definire le zone designate.  
* **VistaAP**: Vista dedicata all'Amministrazione Pubblica. Espone il pannello per il profilo, un cruscotto strategico con grafici, una mappa delle zone e un selettore per applicare i filtri. Consente di visualizzare la CO₂ risparmiata, il numero di corse filtrabili per tipologia e arco temporale, i punti di interesse strategico, i transiti per tratta stradale filtrabili per soglia e arco temporale, e di definire le zone critiche.

#### **1.5.1.2**    **Classi del CONTROLLO**

* **GestioneAccesso**: Gestisce il ciclo di vita delle sessioni autenticate nel sistema. Si occupa della verifica delle credenziali in fase di login, della validazione del token di sessione per ogni operazione richiesta e della disconnessione degli attori. Garantisce che ogni attore (Utente, Operatore, AP) acceda esclusivamente alle funzionalità corrispondenti al proprio ruolo.  
* **GestioneServizioClienti**: Gestisce il flusso delle segnalazioni inviate dagli Utenti al servizio clienti. Si occupa della registrazione di nuove segnalazioni, del recupero dell'elenco delle segnalazioni e del calcolo dei tempi medi di risoluzione per consentire all'Operatore di monitorare l'efficienza del servizio.  
* **GestioneAP**: Gestisce la produzione e l'esportazione dei report destinati all'Amministrazione Pubblica. Calcola e fornisce i dati su CO₂ risparmiata, numero di corse, punti di interesse strategico e transiti per tratta stradale. Espone inoltre le funzionalità di esportazione verso i Sistemi Software dell'AP tramite l'interfaccia API AP.  
* **GestioneMezzi**: Gestisce il monitoraggio e il controllo operativo della flotta attiva. Fornisce funzionalità per il recupero dello stato di tutti i mezzi, l'identificazione dei mezzi in stato di anomalia e l'attivazione del blocco forzato di un mezzo, l'individuazione dei mezzi che necessitano di manutenzione di ricarica o periodica e l'accesso alla documentazione multimediale. Gestisce inoltre l'invio di notifiche di disponibilità agli Utenti interessati a una zona designata.  
* **GestioneCorse**: Gestisce l'intero ciclo di vita del noleggio di un mezzo. Coordina la prenotazione del mezzo e l'avvio del timer di conto alla rovescia, la richiesta di validazione dei documenti, l'acquisizione della documentazione multimediale pre-corsa, l'avvio e l'applicazione della tariffa, la gestione della pausa e della relativa tariffa di sosta, la ripresa, la terminazione con verifica del rilascio in una zona designata e il calcolo del costo totale comprensivo di eventuali crediti bonus e minuti residui dal piano tariffario.  
* **GestionePercorsi**: Calcola i percorsi disponibili tra una posizione di partenza e una destinazione, interfacciandosi con il servizio esterno MAP & GPS SERVICE. Produce percorsi di tipo standard e ottimizzato e calcola la stima del costo associata al percorso in base alla tipologia di mezzo selezionato.  
* **GestioneZone**: Gestisce la creazione e la consultazione delle zone del sistema. Verifica l'assenza di sovrapposizioni prima di registrare una nuova zona (designata o critica), fornisce l'elenco delle zone designate e registra le preferenze degli Utenti che desiderano ricevere avvisi di disponibilità per una zona designata di interesse.  
* **GestioneCreditiBonus**: Gestisce l'erogazione del credito bonus agli Utenti al termine di una corsa terminata con rilascio del mezzo in una zona designata.  
* **GestionePianiTariffari**: Gestisce la consultazione dei piani tariffari disponibili nel sistema. Fornisce l'elenco dei piani tariffari disponibili, con le rispettive descrizioni, costi e minuti inclusi, per consentire all'Utente di valutarne l'acquisto.  
* **GestionePagamenti**: Gestisce l'elaborazione delle transazioni economiche, interfacciandosi con il GATEWAY DI PAGAMENTO esterno. Riceve la richiesta di pagamento con l'importo dovuto (per l’acquisto di un piano tariffario o per il pagamento di una corsa) e il metodo di pagamento registrato dall'Utente, avvia la transazione e restituisce l'esito.

#### **1.5.1.3**    **Classi del MODELLO**

* **Utente**: Rappresenta un cittadino o visitatore registrato nel sistema. Mantiene le informazioni anagrafiche, le credenziali di accesso in forma cifrata, il saldo aggiornato dei crediti bonus accumulati, i minuti residui derivanti da un eventuale acquisto di un piano tariffario e il riferimento al piano tariffario associato.  
* **Segnalazione**: Rappresenta un ticket di assistenza aperto da un Utente. Mantiene la categoria di appartenenza (problemaTecnico, mezzo, reclamo, noleggioEPagamento, altro), il testo descrittivo, lo stato di lavorazione (aperta, inLavorazione, chiusa), il tempo effettivo di risoluzione e i riferimenti all'Utente segnalante e all'eventuale Mezzo coinvolto.  
* **Manutenzione**: Rappresenta un intervento programmato sulla flotta, di tipo periodico (ispezione e revisione preventiva) o di ricarica (ripristino dell'autonomia). Mantiene le date pianificata ed effettiva dell'intervento, lo stato di esecuzione (nonCompletata, inEsecuzione, completata) e il riferimento al Mezzo sottoposto all'intervento.  
* **Operatore**: Rappresenta un membro del personale del servizio di sharing. Mantiene la matricola aziendale e le credenziali di accesso in forma cifrata. Può essere associato alle anomalie che monitora, alle manutenzioni che supervisiona, alle segnalazioni che gestisce e alle zone designate che definisce.  
* **AP**: Rappresenta un ente dell'Amministrazione Pubblica abilitato ad accedere al sistema. Mantiene il nome del dipartimento di appartenenza e le credenziali di accesso cifrate. Può essere associato ai report consultati e alle zone critiche che definisce.  
* **ReportAP**: Rappresenta un report generato dal sistema per l'Amministrazione Pubblica. Mantiene il timestamp di generazione, il periodo di riferimento e i dati relativi a CO₂ risparmiata, numero di corse, punti di interesse strategico e transiti per tratta stradale. Può essere consultato dall’AP ed essere esportato verso i Sistemi Software dell’AP tramite l'interfaccia API AP.  
* **Mezzo**: Rappresenta un veicolo della flotta (auto, bicicletta o scooter). Mantiene la tipologia, lo stato operativo corrente (disponibile, prenotato, inUso, inAnomalia, nonDisponibile), il modello, la targa, l'autonomia, il livello della batteria e la posizione geografica.  
* **Corsa**: Rappresenta una sessione di noleggio di un mezzo da parte di un Utente. Mantiene lo stato della corsa (attiva, inPausa, terminata), i timestamp di inizio e fine corsa, i timestamp di inizio e fine dell’eventuale sosta, la destinazione impostata, il costo maturato a fine corsa e i riferimenti all'Utente e al Mezzo coinvolti.  
* **Percorso**: Rappresenta un tragitto calcolato dal sistema. Mantiene la tipologia (standard o ottimizzato) e il tracciato GPS.  
* **Zona**: Rappresenta un'area geografica delimitata nel territorio urbano. Mantiene le coordinate del perimetro e la tipologia: designata (definita dall'Operatore, incentiva il rilascio del mezzo tramite credito bonus) o critica (definita dall'AP, interdice l'accesso e il transito dei mezzi). Mantiene il riferimento all'attore che l'ha definita e registra le preferenze degli Utenti interessati.  
* **PianoTariffario**: Rappresenta un pacchetto di minuti acquistabile dall'Utente per usufruire di tariffe agevolate. Mantiene la descrizione, il costo di acquisto e il numero di minuti inclusi. Può essere associato a più Utenti e a più Pagamenti.  
* **Pagamento**: Rappresenta una transazione economica elaborata dal sistema. Mantiene l'importo, il timestamp del pagamento, lo stato della transazione (elaborato, fallito, rimborsato) e i riferimenti al metodo di pagamento utilizzato. Può essere collegato a una Corsa o a un PianoTariffario.  
* **MetodoDiPagamento**: Rappresenta uno strumento di pagamento registrato da un Utente. Mantiene la data di scadenza e il token del circuito bancario, senza esporre i dati sensibili in chiaro. È associato all'Utente proprietario e ai Pagamenti effettuati tramite esso.  
* **Documento**: Rappresenta un documento (patente di guida o carta d'identità) caricato dall'Utente nel sistema. Mantiene il tipo di documento, la data di scadenza, lo stato di validazione (inValidazione, valido, nonValido) restituito dal VALIDATION SERVICE esterno e il riferimento all'Utente proprietario.  
* **DocumentazioneMultimediale**: Rappresenta il set di file digitali caricati dall'Utente per attestare lo stato fisico del mezzo prima dell'inizio di una corsa. Mantiene l'URL della risorsa e il riferimento alla Corsa a cui la documentazione è associata.  
* **CreditoBonus**: Rappresenta una singola erogazione di credito bonus a un Utente, conseguente al rilascio del mezzo in una zona designata al termine di una corsa. Mantiene l'importo erogato, il timestamp di erogazione, la motivazione e i riferimenti all'Utente beneficiario e alla Corsa che ha generato il bonus.  
* **Anomalia**: Rappresenta un evento critico rilevato automaticamente dai sensori di un mezzo o dal sistema (es. spostamento anomalo a noleggio chiuso, ribaltamento, presunto furto). Mantiene la descrizione dell'anomalia, il suo stato (aperta, inLavorazione, chiusa), il timestamp del rilevamento e il riferimento al Mezzo coinvolto.

