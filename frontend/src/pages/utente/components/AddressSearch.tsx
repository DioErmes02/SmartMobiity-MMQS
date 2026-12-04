/**
 * Geocoder con Nominatim (OpenStreetMap) – open source, no API key.
 * Rispetta il rate-limit di Nominatim con debounce da 500ms.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useI18n } from '../../../i18n';
import type { Destinazione } from '../../../types/percorso';

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface Props {
  onSelect:   (d: Destinazione) => void;
  onClear?:   () => void;
  disabled?:  boolean;
  placeholder?: string;
  value?:     string;   // testo da mostrare se la destinazione è impostata dall'esterno (es. click su mappa)
}

export function AddressSearch({ onSelect, onClear, disabled, placeholder, value }: Props) {
  const { t }       = useI18n();
  const [query,     setQuery]     = useState(value ?? '');
  const [risultati, setRisultati] = useState<NominatimResult[]>([]);
  const [loading,   setLoading]   = useState(false);
  const [aperto,    setAperto]    = useState(false);
  const [selezionato, setSelezionato] = useState<string | null>(value ?? null);

  // Sincronizza il testo quando la destinazione viene impostata/azzerata dall'esterno
  useEffect(() => {
    if (value !== undefined) {
      setQuery(value);
      setSelezionato(value || null);
    }
  }, [value]);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapRef  = useRef<HTMLDivElement>(null);

  // Chiudi dropdown cliccando fuori
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setAperto(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const cerca = (testo: string) => {
    setQuery(testo);
    setSelezionato(null);

    if (timerRef.current) clearTimeout(timerRef.current);
    if (!testo.trim() || testo.length < 3) { setRisultati([]); setAperto(false); return; }

    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q:           testo,
          format:      'json',
          limit:       '5',
          countrycodes: 'it',
          addressdetails: '0',
        });
        const res   = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
          headers: { 'Accept-Language': 'it' },
        });
        const data: NominatimResult[] = await res.json();
        setRisultati(data);
        setAperto(data.length > 0);
      } catch {
        setRisultati([]);
      } finally {
        setLoading(false);
      }
    }, 500);
  };

  const scegli = (r: NominatimResult) => {
    const nome = r.display_name.split(',').slice(0, 2).join(',').trim();
    setQuery(nome);
    setSelezionato(nome);
    setAperto(false);
    setRisultati([]);
    onSelect({ lat: parseFloat(r.lat), lon: parseFloat(r.lon), nome });
  };

  const pulisci = () => {
    setQuery('');
    setSelezionato(null);
    setRisultati([]);
    setAperto(false);
    onClear?.();
  };

  return (
    <div ref={wrapRef} className="relative w-full">
      <div className={`flex items-center bg-white border rounded-xl shadow-sm transition-all
                       ${disabled ? 'opacity-60 cursor-not-allowed' : 'border-slate-300 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20'}`}>
        {/* Icona destinazione */}
        <span className="pl-3 text-slate-400 shrink-0">
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd"
              d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
              clipRule="evenodd"
            />
          </svg>
        </span>

        <input
          type="text"
          value={query}
          onChange={e => cerca(e.target.value)}
          disabled={disabled}
          placeholder={placeholder ?? t.percorso.inserisciDestinazione}
          className="flex-1 px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 bg-transparent outline-none"
        />

        {/* Loading spinner o clear */}
        {loading && (
          <svg className="w-4 h-4 text-brand-500 animate-spin mr-3 shrink-0" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )}
        {selezionato && !loading && (
          <button onClick={pulisci} className="mr-3 text-slate-400 hover:text-slate-600 shrink-0">
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Dropdown suggerimenti Nominatim */}
      {aperto && risultati.length > 0 && (
        <ul className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl
                       shadow-lg overflow-hidden z-50">
          {risultati.map(r => {
            const parti = r.display_name.split(',');
            const titolo = parti.slice(0, 2).join(',').trim();
            const sub    = parti.slice(2, 4).join(',').trim();
            return (
              <li key={r.place_id}>
                <button
                  onClick={() => scegli(r)}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0"
                >
                  <p className="text-sm font-medium text-slate-800 truncate">{titolo}</p>
                  {sub && <p className="text-xs text-slate-400 truncate">{sub}</p>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
