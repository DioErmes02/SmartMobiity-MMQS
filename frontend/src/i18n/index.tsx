import React, { createContext, useContext, useState } from 'react';
import { it, type Traduzioni } from './it';
import { en } from './en';

export type Lingua = 'it' | 'en';

const dizionario: Record<Lingua, Traduzioni> = { it, en };

interface I18nContextType {
  lingua:     Lingua;
  t:          Traduzioni;
  setLingua:  (l: Lingua) => void;
}

const I18nContext = createContext<I18nContextType>({
  lingua:    'it',
  t:         it,
  setLingua: () => {},
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const saved  = (localStorage.getItem('sm_lingua') as Lingua) || 'it';
  const [lingua, setLinguaState] = useState<Lingua>(saved);

  const setLingua = (l: Lingua) => {
    localStorage.setItem('sm_lingua', l);
    setLinguaState(l);
    document.documentElement.lang = l;
  };

  return (
    <I18nContext.Provider value={{ lingua, t: dizionario[lingua], setLingua }}>
      {children}
    </I18nContext.Provider>
  );
}

export const useI18n = () => useContext(I18nContext);
