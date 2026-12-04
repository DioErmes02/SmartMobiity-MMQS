## **1.1**    **Item funzionali**

Contiene l’elenco e la specifica di tutti i requisiti funzionali espressi attraverso lo schema delle user stories:

***COME*** \<ruolo\>  
***VOGLIO*** \<fare qualcosa\>  
***COSÌ*** **DA** \< poter ottenere valore per il business \>

### **1.1.1**    **IF-UT.1**

*Come* utente,   
*voglio* visualizzare i mezzi disponibili all’interno di un raggio di ricerca da me configurabile,   
*così* da individuare quello più vicino per iniziare una corsa.

### **1.1.2**    **IF-UT.2**

*Come* utente,  
*voglio* visualizzare le caratteristiche del mezzo,   
*così* da effettuare una scelta.

### **1.1.3**    **IF-UT.3**

*Come* utente,  
*voglio* sapere se un mezzo diventa disponibile in una zona designata di mio interesse,  
*così* da prenotarlo.

### **1.1.4**    **IF-UT.4**

*Come* utente,  
*voglio* filtrare i mezzi in base alla tipologia,  
*così* da visualizzare solo quelli appartenenti ad essa.

### **1.1.5**    **IF-UT.5**

*Come* utente,   
*voglio* prenotare un mezzo,   
*così* da trovarlo disponibile quando arrivo.

### **1.1.6**    **IF-UT.6**

*Come* utente,  
*voglio* sbloccare un mezzo,  
*così* da avviare la mia corsa.

### **1.1.7**    **IF-UT.7**

*Come* utente,  
*voglio* mettere in pausa la mia corsa attiva,  
*così* da mantenere la disponibilità del mezzo durante una sosta.

### **1.1.8**    **IF-UT.8**

*Come* utente,  
*voglio* terminare la corsa attiva,  
*così* da svincolare il mezzo.

### **1.1.9**    **IF-UT.9**

*Come* utente,  
*voglio* registrare un metodo di pagamento,  
*così* da permettere l'addebito automatico al termine di ogni corsa.

### **1.1.10**    **IF-UT.10**

*Come* utente,   
*voglio* conoscere in anticipo una stima del costo in base al percorso,   
*così* da valutare l’utilizzo del mezzo.

### **1.1.11**    **IF-UT.11**

*Come* utente,  
*voglio* visualizzare il riepilogo del costo a fine corsa,   
*così* da sapere quanto ho speso.

### **1.1.12**    **IF-UT.12**

*Come* utente,  
*voglio* acquistare dei piani tariffari,  
*così* da ridurre il costo delle singole corse.

### **1.1.13**    **IF-UT.13**

*Come* utente,  
*voglio* allegare una documentazione multimediale del mezzo prima di effettuare la corsa,  
*così* da non essere ritenuto responsabile di danni preesistenti.

### **1.1.14**    **IF-UT.14**

*Come* utente,   
*voglio* inserire la mia destinazione,  
*così* da visualizzare il percorso ottimizzato.

### **1.1.15**    **IF-UT.15**

*Come* utente,   
*voglio* contattare il servizio clienti,  
*così* da inviare una segnalazione.

### **1.1.16**    **IF-OP.1**

*Come* operatore,  
*voglio* visualizzare i mezzi con autonomia residua inferiore a una soglia da me configurabile,   
*così* da pianificare gli interventi di ricarica.

### **1.1.17**    **IF-OP.2**

*Come* operatore,  
*voglio* visionare la documentazione multimediale relativa allo stato iniziale del mezzo,  
*così* da identificare la presenza di danni fisici preesistenti.

### **1.1.18**    **IF-OP.3**

*Come* operatore,   
*voglio* attivare il blocco forzato di un mezzo,  
*così* da metterlo in sicurezza in caso di anomalie.

### **1.1.19**    **IF-OP.4**

*Come* operatore,  
*voglio* visualizzare le zone con densità di mezzi inferiore a una soglia da me configurabile,  
*così* da migliorare il riposizionamento della flotta.

### **1.1.20**    **IF-OP.5**

*Come* operatore,  
*voglio* visualizzare i mezzi che richiedono interventi per manutenzione periodica,  
*così* da pianificare gli interventi della flotta.

### **1.1.21**    **IF-OP.6**

*Come* operatore,  
*voglio* visualizzare i tempi medi di risoluzione delle segnalazioni,   
*così* da monitorare l'efficienza del servizio clienti.

### **1.1.22**    **IF-OP.7**

*Come* operatore,  
*voglio* visualizzare le segnalazioni,   
*così* da attivare le procedure di intervento.

### **1.1.23**    **IF-AP.1**

*Come* amministrazione pubblica,  
*voglio* visualizzare i dati stimati dei chilogrammi di CO2 risparmiati rispetto all'uso di veicoli privati,  
*così* da mostrare i benefici della mobilità sostenibile.

### **1.1.24**    **IF-AP.2**

*Come* amministrazione pubblica,   
*voglio* visualizzare il numero totale di corse aggregate per tipologia di mezzo in un arco temporale configurabile,  
*così* da comprendere i pattern di mobilità urbana.

### **1.1.25**    **IF-AP.3**

*Come* amministrazione pubblica,   
*voglio* definire le zone critiche,   
*così* da interdire l'accesso ai mezzi al loro interno.

### **1.1.26**    **IF-AP.4**

*Come* amministrazione pubblica,   
*voglio* visualizzare i punti di interesse strategico,   
*così* da suggerire il posizionamento delle flotte di mezzi.

### **1.1.27**    **IF-AP.5**

*Come* amministrazione pubblica,  
*voglio* visualizzare le tratte stradali che superano una soglia di transiti in un arco temporale da me configurabile,  
*così* da pianificare interventi di potenziamento urbanistico.  
 

## **1.2**    **Item non funzionali**

Contiene l’elenco e la specifica di tutti gli eventuali requisiti non funzionali.

### **1.2.1**    **Item Informativi**

Contiene l’elenco e la specifica di tutti gli eventuali requisiti non funzionali di tipo informativo. 

#### **1.2.1.1**    **IIN-1 (Identificazione univoca)**

A ogni attore (Utente, Operatore, AP) che utilizza il sistema deve essere assegnato un identificatore univoco.

#### **1.2.1.2**    **IIN-2 (Protezione dei dati sensibili)**

Il sistema deve garantire la protezione dei dati sensibili: le password devono essere memorizzate mediante funzioni di hash, mentre i token dei circuiti bancari devono essere cifrati durante la memorizzazione persistente.

#### **1.2.1.3**    **IIN-3 (Aggiornamento dei mezzi)**

Quando l'Utente visualizza i mezzi disponibili, il sistema deve mostrare la posizione e l'autonomia aggiornate di ciascun mezzo.

#### **1.2.1.4**    **IIN-4 (Tracciamento della posizione del mezzo)**

Il sistema utilizza la posizione del mezzo, tramite MAP & GPS SERVICE, per determinare se il mezzo si trova all'interno di una zona designata o critica.  
 

### **1.2.2**    **Item di interfaccia**

Contiene gli eventuali requisiti di interfaccia espressi tramite disegni (Sketch) e mockup.

 

### **1.2.3**    **Item Qualitativi**

Contiene l’elenco e la specifica di tutti gli eventuali requisiti non funzionali di tipo qualitativo. 

#### **1.2.3.1**    **IQ-1 (Efficienza del flusso di prenotazione)**

Per un Utente con metodo di pagamento e documenti già validi, il percorso che va dalla selezione del mezzo alla visualizzazione della conferma di prenotazione non deve richiedere più di 3 interazioni (tap) sullo schermo.

#### **1.2.3.2**    **IQ-2 (Supporto multilingua)**

Il sistema deve essere disponibile in due lingue: Italiano e Inglese, selezionabili dall'attore nel proprio profilo.

#### **1.2.3.3**    **IQ-3 (Erogazione di incentivi geofenced)**

Il sistema deve consentire l’erogazione di credito bonus per il rilascio di mezzi validati all'interno di una zona designata.

#### **1.2.3.4**    **IQ-4 (Interoperabilità con l’AP)**

Il sistema deve fornire un’interfaccia che consenta ai Sistemi Software dell'AP di esportare i report.

### **1.2.4**    **Altri Item**

#### **1.2.4.1**    **AI-1 (Inibizione dell’avvio della corsa senza patente valida)**

Per i mezzi di tipologia auto o scooter, il sistema deve impedire l’avvio della corsa se l'Utente non possiede, tra i propri documenti, una patente di guida valida.

#### **1.2.4.2**    **AI-2 (Conferma di ricezione della segnalazione)**

Alla creazione di una segnalazione, il sistema deve inviare all'Utente una notifica di conferma di ricezione.

#### **1.2.4.3**    **AI-3 (Rimborso per malfunzionamento del sistema)**

Al riavvio del sistema a seguito di un malfunzionamento, il sistema deve identificare le corse rimaste in stato attivo e avviare il rimborso.