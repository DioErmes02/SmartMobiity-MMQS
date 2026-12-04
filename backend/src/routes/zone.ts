/**
 * Routes – Zone
 * UC-23 DefinisciZone
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { getZone, creaZona, verificaSovrapposizione, latLonToWkt } from '../controllo/GestioneZone';

const router = Router();

// Operatore e AP vedono zone del proprio tipo
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const { tipo } = req.query as { tipo?: string };
  const t = tipo === 'critica' || tipo === 'designata' ? tipo : undefined;
  const zone = await getZone(t);
  res.json({ zone });
});

// UC-23 – crea zona (Operatore → designata, AP → critica)
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const ruolo = req.attore?.ruolo;
  if (ruolo !== 'operatore' && ruolo !== 'ap') {
    res.status(403).json({ errore: 'Accesso negato' });
    return;
  }

  const { nome, coordinate } = req.body as {
    nome:       string;
    coordinate: [number, number][];  // array [[lat,lon],...]
  };

  if (!nome || !coordinate || coordinate.length < 3) {
    res.status(400).json({ errore: 'Nome e almeno 3 vertici sono obbligatori.' });
    return;
  }

  const tipo   = ruolo === 'ap' ? 'critica' : 'designata';
  const attrId = req.attore!.id;

  let wkt: string;
  try {
    wkt = latLonToWkt(coordinate);
  } catch {
    res.status(400).json({ errore: 'Coordinate non valide.' });
    return;
  }

  // IIN-4: verifica sovrapposizione
  const sovrapposta = await verificaSovrapposizione(wkt);
  if (sovrapposta) {
    res.status(409).json({ errore: 'ZONA_SOVRAPPOSTA' });
    return;
  }

  const IDZona = await creaZona(nome, wkt, tipo, attrId);
  res.status(201).json({ IDZona, messaggio: `Zona "${nome}" registrata con successo.` });
});

export default router;
