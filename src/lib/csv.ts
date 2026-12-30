import type { Planning, Student } from '../types';
import { formatTime, uid } from './time';

/**
 * Lit une liste d'élèves collée depuis Excel ou un fichier CSV.
 * Format attendu par ligne : Nom ; Projet ; Encadrant
 * (séparateur ; , ou tabulation). Une ligne d'en-tête est ignorée.
 */
export function parseStudents(text: string): Student[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];

  const sep = ['\t', ';', ','].find((s) => lines[0].includes(s)) ?? ';';
  const rows = lines.map((l) => l.split(sep).map((c) => c.trim().replace(/^"|"$/g, '')));

  const first = rows[0].join(' ').toLowerCase();
  if (/(nom|élève|eleve|name)/.test(first) && /(projet|project|encadr)/.test(first)) rows.shift();

  return rows
    .filter((r) => r[0])
    .map((r) => ({ id: uid('st'), name: r[0], project: r[1] ?? '', supervisor: r[2] ?? '' }));
}

function cell(value: string): string {
  return /[";\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function planningToCsv(planning: Planning, students: Student[]): string {
  const byId = new Map(students.map((s) => [s.id, s]));
  const header = ['Date', 'Début', 'Fin', 'Salle', 'Élève', 'Projet', 'Encadrant'];
  const lines = [header.join(';')];

  for (const slot of planning.slots) {
    const st = byId.get(planning.assignments[slot.id]);
    if (!st) continue;
    lines.push(
      [slot.date, formatTime(slot.start), formatTime(slot.end), slot.room, st.name, st.project, st.supervisor]
        .map(cell)
        .join(';'),
    );
  }
  // BOM pour qu'Excel lise bien les accents
  return '﻿' + lines.join('\n');
}

export function download(filename: string, content: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
