import { Router, Request, Response } from 'express';
import { calcolaPercorsi } from '../controllo/GestionePercorsi';
import { authMiddleware } from '../middleware/authMiddleware';

export const percorsiRouter = Router();

percorsiRouter.use(authMiddleware);

/**
 * POST /api/percorsi/calcola
 * UC-5 + UC-6: calcola percorsi e stima costo per un mezzo e una destinazione.
 *
 * Body: {
 *   partenzaLat, partenzaLon,
 *   destinazioneLat, destinazioneLon,
 *   IDMezzo
 * }
 */
percorsiRouter.post('/calcola', async (req: Request, res: Response): Promise<void> => {
  const {
    partenzaLat, partenzaLon,
    destinazioneLat, destinazioneLon,
    IDMezzo,
  } = req.body as {
    partenzaLat:     number;
    partenzaLon:     number;
    destinazioneLat: number;
    destinazioneLon: number;
    IDMezzo:         string;
  };

  if (
    isNaN(partenzaLat) || isNaN(partenzaLon) ||
    isNaN(destinazioneLat) || isNaN(destinazioneLon) ||
    !IDMezzo
  ) {
    res.status(400).json({ messaggio: 'Parametri mancanti o non validi.' });
    return;
  }

  try {
    const risultato = await calcolaPercorsi(
      req.attore!.id,
      { lat: partenzaLat, lon: partenzaLon },
      { lat: destinazioneLat, lon: destinazioneLon },
      IDMezzo,
    );
    res.status(200).json(risultato);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Errore interno.';
    console.error('[GestionePercorsi] Errore:', msg);
    res.status(500).json({ messaggio: msg });
  }
});
