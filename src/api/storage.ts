import type { AppData, Planning, Settings, Student } from '../types';

/**
 * API de stockage.
 * GitHub Pages ne permet pas d'avoir un serveur, donc les données sont
 * gardées dans le navigateur (localStorage). Toutes les fonctions sont
 * asynchrones : on pourrait remplacer ce fichier par des appels fetch()
 * vers un vrai backend sans toucher au reste de l'application.
 */

const KEY = 'planning-soutenance:v1';

export const defaultSettings: Settings = {
  title: 'Soutenances de projets',
  days: [{ id: 'day-1', date: nextMonday(), start: '08:30', end: '17:30' }],
  rooms: ['Salle A'],
  autoDuration: true,
  duration: 30,
  gap: 5,
  lunchEnabled: true,
  lunchStart: '12:30',
  lunchEnd: '13:30',
};

const emptyData: AppData = { students: [], settings: defaultSettings, planning: null };

function nextMonday(): string {
  const d = new Date();
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  return d.toISOString().slice(0, 10);
}

function read(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(emptyData);
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      students: parsed.students ?? [],
      settings: { ...defaultSettings, ...parsed.settings },
      planning: parsed.planning ?? null,
    };
  } catch {
    return structuredClone(emptyData);
  }
}

function write(data: AppData): void {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export const api = {
  async load(): Promise<AppData> {
    return read();
  },

  async saveStudents(students: Student[]): Promise<void> {
    write({ ...read(), students });
  },

  async saveSettings(settings: Settings): Promise<void> {
    write({ ...read(), settings });
  },

  async savePlanning(planning: Planning | null): Promise<void> {
    write({ ...read(), planning });
  },

  async exportJson(): Promise<string> {
    return JSON.stringify(read(), null, 2);
  },

  async importJson(text: string): Promise<AppData> {
    const parsed = JSON.parse(text) as Partial<AppData>;
    if (!Array.isArray(parsed.students)) throw new Error('Fichier invalide : liste des élèves manquante.');
    const data: AppData = {
      students: parsed.students,
      settings: { ...defaultSettings, ...parsed.settings },
      planning: parsed.planning ?? null,
    };
    write(data);
    return data;
  },

  async reset(): Promise<AppData> {
    localStorage.removeItem(KEY);
    return read();
  },
};
