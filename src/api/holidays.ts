import type { Holiday } from '../types';

/**
 * Jours fériés français via l'API publique du gouvernement :
 * https://calendrier.api.gouv.fr/jours-feries/
 * Réponse : { "2027-01-01": "1er janvier", ... }
 */
const BASE = 'https://calendrier.api.gouv.fr/jours-feries';
const cache = new Map<string, Promise<Holiday[]>>();

export function fetchHolidays(year: number, zone = 'metropole'): Promise<Holiday[]> {
  const key = `${zone}-${year}`;
  if (!cache.has(key)) {
    const request = fetch(`${BASE}/${zone}/${year}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Erreur API (${res.status})`);
        return res.json() as Promise<Record<string, string>>;
      })
      .then((data) => Object.entries(data).map(([date, name]) => ({ date, name })))
      .catch((err) => {
        cache.delete(key);
        throw err;
      });
    cache.set(key, request);
  }
  return cache.get(key)!;
}

export async function findHolidays(dates: string[]): Promise<Record<string, string>> {
  const years = [...new Set(dates.filter(Boolean).map((d) => Number(d.slice(0, 4))))];
  const lists = await Promise.all(years.map((y) => fetchHolidays(y)));
  const all = new Map(lists.flat().map((h) => [h.date, h.name]));
  const result: Record<string, string> = {};
  for (const d of dates) {
    const name = all.get(d);
    if (name) result[d] = name;
  }
  return result;
}
