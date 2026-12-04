export interface StimaCosto {
  tariffaPerMinuto:   number;
  minutiStimati:      number;
  costoBase:          number;
  minutiUsatiDaPiano: number;
  scontoMinuti:       number;
  scontoBonus:        number;
  costoFinale:        number;
}

export interface PercorsoUI {
  tipo:        'standard' | 'ottimizzato';
  durata:      number;   // secondi
  distanza:    number;   // metri
  geometria:   {
    type: 'LineString';
    coordinates: [number, number][];  // [lon, lat]
  };
  zoneEvitate: number;
  stimaCosto:  StimaCosto;
}

export interface RisultatoPercorsi {
  standard:    PercorsoUI;
  ottimizzato: PercorsoUI;
}

export interface Destinazione {
  lat:  number;
  lon:  number;
  nome: string;
}
