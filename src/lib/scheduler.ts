import type { Planning, Settings, Slot, Student } from '../types';
import { toMinutes } from './time';

/** Découpe chaque journée (et chaque salle) en créneaux de `duration` minutes. */
export function buildSlots(settings: Settings, duration: number): Slot[] {
  const slots: Slot[] = [];
  const lunchStart = toMinutes(settings.lunchStart);
  const lunchEnd = toMinutes(settings.lunchEnd);

  for (const day of settings.days) {
    const dayStart = toMinutes(day.start);
    const dayEnd = toMinutes(day.end);

    settings.rooms.forEach((room, roomIndex) => {
      let t = dayStart;
      while (t + duration <= dayEnd) {
        const end = t + duration;
        const hitsLunch = settings.lunchEnabled && t < lunchEnd && end > lunchStart;
        if (hitsLunch) {
          t = Math.max(t + 1, lunchEnd);
          continue;
        }
        slots.push({ id: `${day.id}|${roomIndex}|${t}`, date: day.date, room, roomIndex, start: t, end });
        t = end + settings.gap;
      }
    });
  }

  return slots.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start || a.roomIndex - b.roomIndex);
}

/** Créneaux qui se déroulent en même temps (même jour, même heure). */
function groupByTime(slots: Slot[]): Slot[][] {
  const groups = new Map<string, Slot[]>();
  for (const s of slots) {
    const key = `${s.date}|${s.start}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(s);
  }
  return [...groups.values()];
}

const norm = (s: string) => s.trim().toLowerCase();

/**
 * Affectation gloutonne :
 * - un encadrant ne peut pas être dans deux salles en même temps ;
 * - on sert en priorité les encadrants qui ont le plus d'élèves restants,
 *   pour éviter de les bloquer à la fin de la journée.
 */
function assign(students: Student[], slots: Slot[]) {
  const remaining = [...students];
  const assignments: Record<string, string> = {};

  for (const group of groupByTime(slots)) {
    const busy = new Set<string>();
    for (const slot of group) {
      if (remaining.length === 0) break;

      const load = new Map<string, number>();
      for (const s of remaining) {
        const k = norm(s.supervisor);
        load.set(k, (load.get(k) ?? 0) + 1);
      }

      let bestIndex = -1;
      let bestLoad = -1;
      remaining.forEach((s, i) => {
        const sup = norm(s.supervisor);
        if (sup && busy.has(sup)) return;
        const l = sup ? load.get(sup)! : 0;
        if (l > bestLoad) {
          bestLoad = l;
          bestIndex = i;
        }
      });

      if (bestIndex === -1) continue; // créneau laissé libre
      const [student] = remaining.splice(bestIndex, 1);
      assignments[slot.id] = student.id;
      if (norm(student.supervisor)) busy.add(norm(student.supervisor));
    }
  }

  return { assignments, unplaced: remaining.map((s) => s.id) };
}

export const DURATION_MIN = 10;
export const DURATION_MAX = 90;

/** Cherche la durée la plus longue (par pas de 5 min) qui permet de placer tout le monde. */
export function findBestDuration(students: Student[], settings: Settings): number | null {
  for (let d = DURATION_MAX; d >= DURATION_MIN; d -= 5) {
    const { unplaced } = assign(students, buildSlots(settings, d));
    if (unplaced.length === 0) return d;
  }
  return null;
}

export function generatePlanning(students: Student[], settings: Settings): Planning {
  let duration = settings.duration;
  if (settings.autoDuration) duration = findBestDuration(students, settings) ?? DURATION_MIN;

  const slots = buildSlots(settings, duration);
  const { assignments, unplaced } = assign(students, slots);
  return { duration, slots, assignments, unplaced, generatedAt: new Date().toISOString() };
}

/** Renvoie les ids des créneaux où un encadrant est attendu à deux endroits en même temps. */
export function findConflicts(planning: Planning, students: Student[]): Set<string> {
  const byId = new Map(students.map((s) => [s.id, s]));
  const conflicts = new Set<string>();

  for (const group of groupByTime(planning.slots)) {
    const seen = new Map<string, string>();
    for (const slot of group) {
      const student = byId.get(planning.assignments[slot.id]);
      const sup = student ? norm(student.supervisor) : '';
      if (!sup) continue;
      if (seen.has(sup)) {
        conflicts.add(slot.id);
        conflicts.add(seen.get(sup)!);
      } else {
        seen.set(sup, slot.id);
      }
    }
  }
  return conflicts;
}

/** Échange le contenu de deux créneaux (l'un des deux peut être vide). */
export function swapSlots(planning: Planning, a: string, b: string): Planning {
  const assignments = { ...planning.assignments };
  const sa = assignments[a];
  const sb = assignments[b];
  delete assignments[a];
  delete assignments[b];
  if (sb) assignments[a] = sb;
  if (sa) assignments[b] = sa;
  return { ...planning, assignments };
}

/** Garde le planning cohérent si des élèves ont été supprimés depuis la génération. */
export function cleanPlanning(planning: Planning, students: Student[]): Planning {
  const ids = new Set(students.map((s) => s.id));
  const assignments: Record<string, string> = {};
  for (const [slot, sid] of Object.entries(planning.assignments)) if (ids.has(sid)) assignments[slot] = sid;
  const placed = new Set(Object.values(assignments));
  const unplaced = students.filter((s) => !placed.has(s.id)).map((s) => s.id);
  return { ...planning, assignments, unplaced };
}
