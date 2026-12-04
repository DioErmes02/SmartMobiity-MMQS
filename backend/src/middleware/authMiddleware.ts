import { Request, Response, NextFunction } from 'express';
import { verificaToken } from '../controllo/GestioneAccesso';
import { TokenPayload } from '../modello/types';

declare global {
  namespace Express {
    interface Request {
      attore?: TokenPayload;
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ messaggio: 'Token di autenticazione mancante.' });
    return;
  }
  const token   = header.slice(7);
  const payload = verificaToken(token);
  if (!payload) {
    res.status(401).json({ messaggio: 'Token non valido o scaduto.' });
    return;
  }
  req.attore = payload;
  next();
}
