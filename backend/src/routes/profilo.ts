/**
 * Routes – GestioneProfilo (solo Utente, autenticato)
 * GET    /api/profilo                         → documenti + metodi di pagamento
 * PUT    /api/profilo/documento               → inserisci/aggiorna carta o patente
 * POST   /api/profilo/metodo-pagamento        → aggiungi metodo
 * PUT    /api/profilo/metodo-pagamento/:id/predefinito → imposta predefinito
 * DELETE /api/profilo/metodo-pagamento/:id    → rimuovi metodo
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  getProfilo, aggiornaDocumento, aggiungiMetodoPagamento,
  impostaPredefinito, rimuoviMetodoPagamento,
} from '../controllo/GestioneProfilo';

export const profiloRouter = Router();
profiloRouter.use(authMiddleware);

function soloUtente(req: Request, res: Response): string | null {
  if (req.attore?.ruolo !== 'utente' || !req.attore?.id) {
    res.status(403).json({ messaggio: 'Accesso riservato agli utenti.' });
    return null;
  }
  return req.attore.id;
}

profiloRouter.get('/', async (req: Request, res: Response): Promise<void> => {
  const userId = soloUtente(req, res); if (!userId) return;
  try {
    res.json(await getProfilo(userId));
  } catch (err) {
    console.error('[profilo GET]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

profiloRouter.put('/documento', async (req: Request, res: Response): Promise<void> => {
  const userId = soloUtente(req, res); if (!userId) return;
  const { tipo, codice } = req.body as { tipo?: string; codice?: string };
  if ((tipo !== 'patente' && tipo !== 'cartaIdentita') || !codice?.trim()) {
    res.status(400).json({ messaggio: 'Tipo e codice obbligatori.' }); return;
  }
  try {
    const esito = await aggiornaDocumento(userId, tipo, codice.trim());
    if (esito === 'NON_VALIDO')          { res.status(422).json({ codice: 'DOCUMENTO_NON_VALIDO' }); return; }
    if (esito === 'DOCUMENTO_ESISTENTE') { res.status(409).json({ codice: 'DOCUMENTO_ESISTENTE' }); return; }
    res.json({ ok: true });
  } catch (err) {
    console.error('[profilo/documento]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

profiloRouter.post('/metodo-pagamento', async (req: Request, res: Response): Promise<void> => {
  const userId = soloUtente(req, res); if (!userId) return;
  const { numeroCarta, scadenza } = req.body as { numeroCarta?: string; scadenza?: string };
  if (!numeroCarta?.trim() || !scadenza?.trim()) {
    res.status(400).json({ messaggio: 'Numero carta e scadenza obbligatori.' }); return;
  }
  try {
    const esito = await aggiungiMetodoPagamento(userId, numeroCarta.trim(), scadenza.trim());
    if (esito === 'NON_VALIDO') { res.status(422).json({ codice: 'METODO_NON_VALIDO' }); return; }
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('[profilo/metodo-pagamento]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

profiloRouter.put('/metodo-pagamento/:id/predefinito', async (req: Request, res: Response): Promise<void> => {
  const userId = soloUtente(req, res); if (!userId) return;
  try {
    await impostaPredefinito(userId, req.params.id);
    res.json({ ok: true });
  } catch (err) {
    console.error('[profilo/predefinito]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

profiloRouter.delete('/metodo-pagamento/:id', async (req: Request, res: Response): Promise<void> => {
  const userId = soloUtente(req, res); if (!userId) return;
  try {
    await rimuoviMetodoPagamento(userId, req.params.id);
    res.status(204).send();
  } catch (err) {
    console.error('[profilo/metodo-pagamento delete]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});
