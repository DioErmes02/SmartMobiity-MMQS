import { Router, Request, Response } from 'express';
import { login, registraUtente, registraOperatore, registraAP } from '../controllo/GestioneAccesso';

export const accessoRouter = Router();

/**
 * POST /api/accesso/registrati
 * Registrazione di un nuovo attore (auto-login al successo). Campi per ruolo:
 *   utente    → nome, cognome, email, password
 *   operatore → matricola, password
 *   ap        → dipartimento, password
 */
accessoRouter.post('/registrati', async (req: Request, res: Response): Promise<void> => {
  const b = req.body as {
    ruolo?: string; nome?: string; cognome?: string; email?: string;
    cartaIdentita?: string; matricola?: string; dipartimento?: string; password?: string;
  };
  const ruolo = b.ruolo;

  if (!b.password) { res.status(400).json({ messaggio: 'Password obbligatoria.' }); return; }
  if (b.password.length < 6) { res.status(400).json({ codice: 'PASSWORD_DEBOLE' }); return; }

  try {
    if (ruolo === 'utente') {
      if (!b.nome?.trim() || !b.cognome?.trim() || !b.email?.trim() || !b.cartaIdentita?.trim()) {
        res.status(400).json({ messaggio: 'Nome, cognome, email e carta d\'identità sono obbligatori.' }); return;
      }
      const esito = await registraUtente(
        b.nome.trim(), b.cognome.trim(), b.email.trim(), b.password, b.cartaIdentita.trim(),
      );
      if (esito === 'EMAIL_ESISTENTE')      { res.status(409).json({ codice: 'EMAIL_ESISTENTE' }); return; }
      if (esito === 'DOCUMENTO_ESISTENTE')  { res.status(409).json({ codice: 'DOCUMENTO_ESISTENTE' }); return; }
      if (esito === 'DOCUMENTO_NON_VALIDO') { res.status(422).json({ codice: 'DOCUMENTO_NON_VALIDO' }); return; }
      res.status(201).json(esito);
      return;
    }
    if (ruolo === 'operatore') {
      if (!b.matricola?.trim()) { res.status(400).json({ messaggio: 'Matricola obbligatoria.' }); return; }
      const esito = await registraOperatore(b.matricola.trim(), b.password);
      if (esito === 'MATRICOLA_ESISTENTE') { res.status(409).json({ codice: 'MATRICOLA_ESISTENTE' }); return; }
      res.status(201).json(esito);
      return;
    }
    if (ruolo === 'ap') {
      if (!b.dipartimento?.trim()) { res.status(400).json({ messaggio: 'Dipartimento obbligatorio.' }); return; }
      const esito = await registraAP(b.dipartimento.trim(), b.password);
      if (esito === 'DIPARTIMENTO_ESISTENTE') { res.status(409).json({ codice: 'DIPARTIMENTO_ESISTENTE' }); return; }
      res.status(201).json(esito);
      return;
    }
    res.status(400).json({ messaggio: 'Ruolo non valido.' });
  } catch (err) {
    console.error('[GestioneAccesso] Errore durante la registrazione:', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

/**
 * POST /api/accesso/login
 * UC-1 Accedi: verifica credenziali e restituisce JWT + ruolo.
 */
accessoRouter.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { identificatore, password } = req.body as { identificatore?: string; password?: string };

  if (!identificatore || !password) {
    res.status(400).json({ messaggio: 'Identificatore e password sono obbligatori.' });
    return;
  }

  try {
    const risultato = await login(identificatore.trim(), password);

    if (!risultato) {
      // Step 4.1 – credenziali non valide
      res.status(401).json({ messaggio: 'Credenziali non valide.' });
      return;
    }

    res.status(200).json(risultato);

  } catch (err) {
    console.error('[GestioneAccesso] Errore durante il login:', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});
