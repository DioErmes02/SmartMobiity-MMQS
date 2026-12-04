import { Router, Request, Response } from 'express';
import { getMezziDisponibili, getMezzoById } from '../controllo/GestioneMezzi';
import { authMiddleware } from '../middleware/authMiddleware';

export const mezziRouter = Router();

// Tutte le rotte mezzi richiedono autenticazione
mezziRouter.use(authMiddleware);

/**
 * GET /api/mezzi?lat=&lon=&raggio=&tipologia=
 * UC-2: restituisce i mezzi disponibili entro il raggio configurato.
 */
mezziRouter.get('/', async (req: Request, res: Response): Promise<void> => {
  const lat       = parseFloat(req.query.lat as string);
  const lon       = parseFloat(req.query.lon as string);
  const tutti     = req.query.tutti === 'true';   // mostra tutti i disponibili, senza filtro raggio
  const raggio    = parseFloat(req.query.raggio as string) || 1.0;
  const tipologia = (req.query.tipologia as string) || undefined;

  if (isNaN(lat) || isNaN(lon)) {
    res.status(400).json({ messaggio: 'Parametri lat e lon obbligatori.' });
    return;
  }

  if (!tutti && (raggio <= 0 || raggio > 20)) {
    res.status(400).json({ messaggio: 'Il raggio deve essere compreso tra 0 e 20 km.' });
    return;
  }

  try {
    const mezzi = await getMezziDisponibili(lat, lon, tutti ? null : raggio, tipologia);
    res.status(200).json({ mezzi, totale: mezzi.length });
  } catch (err) {
    console.error('[GestioneMezzi] Errore getMezziDisponibili:', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

/**
 * GET /api/mezzi/:id
 * UC-3: restituisce le caratteristiche complete di un mezzo specifico.
 */
mezziRouter.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const mezzo = await getMezzoById(req.params.id);
    if (!mezzo) {
      res.status(404).json({ messaggio: 'Mezzo non trovato.' });
      return;
    }
    res.status(200).json(mezzo);
  } catch (err) {
    console.error('[GestioneMezzi] Errore getMezzoById:', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});
