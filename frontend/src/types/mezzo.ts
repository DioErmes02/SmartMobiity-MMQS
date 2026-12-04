export type TipologiaMezzo = 'auto' | 'bici' | 'scooter';
export type StatoMezzo = 'disponibile' | 'prenotato' | 'inUso' | 'inAnomalia' | 'nonDisponibile';

export interface MezzoUI {
  IDMezzo:         string;
  tipologia:       TipologiaMezzo;
  stato:           StatoMezzo;
  modello:         string;
  targa:           string;
  autonomia:       number;
  livelloBatteria: number;
  lat:             number;
  lon:             number;
  distanzaKm?:     number;
}

export interface FiltriFetching {
  lat:        number;
  lon:        number;
  raggioKm:   number;
  tipologia?: TipologiaMezzo;
}
