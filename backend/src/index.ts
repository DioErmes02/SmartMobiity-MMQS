import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { accessoRouter }       from './routes/accesso';
import { mezziRouter }         from './routes/mezzi';
import { percorsiRouter }      from './routes/percorsi';
import { corseRouter }         from './routes/corse';
import { pianiRouter }         from './routes/pianiTariffari';
import { segnalazioniRouter }  from './routes/segnalazioni';
import { sistemiSwApRouter }   from './routes/interfacciaSistemiSwAp';
import zoneRouter              from './routes/zone';
import avvisiRouter            from './routes/avvisi';
import densitaRouter           from './routes/densita';
import flottaRouter            from './routes/flotta';
import documentazioneRouter    from './routes/documentazione';
import { profiloRouter }       from './routes/profilo';
import { cancellaPrenotazioniScadute } from './controllo/GestioneCorse';
import { gestisciCorseMalfunzionamento } from './controllo/GestioneRimborsi';

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

// Routes
app.use('/api/accesso',      accessoRouter);
app.use('/api/mezzi',        mezziRouter);
app.use('/api/percorsi',     percorsiRouter);
app.use('/api/corse',        corseRouter);
app.use('/api/piani',        pianiRouter);
app.use('/api/segnalazioni', segnalazioniRouter);
app.use('/api/report',       sistemiSwApRouter);
app.use('/api/zone',         zoneRouter);
app.use('/api/avvisi',       avvisiRouter);
app.use('/api/densita',      densitaRouter);
app.use('/api/flotta',         flottaRouter);
app.use('/api/documentazione', documentazioneRouter);
app.use('/api/profilo',        profiloRouter);

// Post-condition UC-7: annulla automaticamente le prenotazioni scadute ogni minuto
setInterval(async () => {
  try {
    const n = await cancellaPrenotazioniScadute();
    if (n > 0) console.log(`[cleanup] ${n} prenotazione/i scaduta/e annullata/e.`);
  } catch (err) {
    console.error('[cleanup] Errore pulizia prenotazioni:', err);
  }
}, 60_000);

app.listen(PORT, async () => {
  console.log(`✅ Server Smart Mobility avviato su http://localhost:${PORT}`);

  // AI-3: al riavvio, identifica e rimborsa le corse bloccate da malfunzionamento
  try {
    const n = await gestisciCorseMalfunzionamento();
    if (n > 0) console.log(`[AI-3] Rimborso completato: ${n} corsa/e chiuse con costo 0.`);
    else       console.log(`[AI-3] Nessuna corsa bloccata da malfunzionamento rilevata.`);
  } catch (err) {
    console.error('[AI-3] Errore durante la gestione corse malfunzionamento:', err);
  }
});
