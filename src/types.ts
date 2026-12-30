export interface Student {
  id: string;
  name: string;
  project: string;
  supervisor: string;
}

export interface Day {
  id: string;
  date: string; // AAAA-MM-JJ
  start: string; // HH:MM
  end: string; // HH:MM
}

export interface Settings {
  title: string;
  days: Day[];
  rooms: string[];
  autoDuration: boolean;
  duration: number; // minutes
  gap: number; // pause entre deux soutenances (minutes)
  lunchEnabled: boolean;
  lunchStart: string;
  lunchEnd: string;
}

export interface Slot {
  id: string;
  date: string;
  room: string;
  roomIndex: number;
  start: number; // minutes depuis minuit
  end: number;
}

export interface Planning {
  duration: number;
  slots: Slot[];
  /** slotId -> studentId */
  assignments: Record<string, string>;
  unplaced: string[];
  generatedAt: string;
}

export interface AppData {
  students: Student[];
  settings: Settings;
  planning: Planning | null;
}

export interface Holiday {
  date: string;
  name: string;
}
