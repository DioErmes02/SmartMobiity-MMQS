import { useState, useEffect } from 'react';

/** Returns remaining seconds until `scadenza` (ISO string), updating every second. */
export function useCountdown(scadenza: string | null): number {
  // Valore iniziale calcolato subito dalla scadenza reale: evita che al primo
  // render il countdown valga 0 (cosa che farebbe scattare onScaduta all'istante).
  const [remaining, setRemaining] = useState(() => {
    if (!scadenza) return 0;
    return Math.max(0, Math.floor((new Date(scadenza).getTime() - Date.now()) / 1000));
  });

  useEffect(() => {
    if (!scadenza) { setRemaining(0); return; }
    const update = () => {
      const diff = new Date(scadenza).getTime() - Date.now();
      setRemaining(Math.max(0, Math.floor(diff / 1000)));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [scadenza]);

  return remaining;
}

export function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
