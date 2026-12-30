import { useEffect, useRef, useState } from 'react';
import type { Planning, Settings, Student } from './types';
import { api, defaultSettings } from './api/storage';
import { cleanPlanning } from './lib/scheduler';
import { download } from './lib/csv';
import StudentsPanel from './components/StudentsPanel';
import SettingsPanel from './components/SettingsPanel';
import PlanningPanel from './components/PlanningPanel';
import SupervisorsPanel from './components/SupervisorsPanel';
import './App.css';

type Tab = 'students' | 'settings' | 'planning' | 'supervisors';

const tabs: { id: Tab; label: string; step: string }[] = [
  { id: 'students', label: 'Élèves', step: '1' },
  { id: 'settings', label: 'Paramètres', step: '2' },
  { id: 'planning', label: 'Planning', step: '3' },
  { id: 'supervisors', label: 'Par encadrant', step: '4' },
];

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('students');
  const [students, setStudents] = useState<Student[]>([]);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [planning, setPlanning] = useState<Planning | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.load().then((data) => {
      setStudents(data.students);
      setSettings(data.settings);
      setPlanning(data.planning);
      if (data.students.length > 0) setTab(data.planning ? 'planning' : 'settings');
      setLoaded(true);
    });
  }, []);

  function updateStudents(next: Student[]) {
    setStudents(next);
    api.saveStudents(next);
    if (planning) {
      const cleaned = cleanPlanning(planning, next);
      // les nouveaux élèves ne sont pas "non placés" tant qu'on n'a pas regénéré
      cleaned.unplaced = cleaned.unplaced.filter((id) => planning.unplaced.includes(id));
      setPlanning(cleaned);
      api.savePlanning(cleaned);
    }
  }

  function updateSettings(next: Settings) {
    setSettings(next);
    api.saveSettings(next);
  }

  function updatePlanning(next: Planning | null) {
    setPlanning(next);
    api.savePlanning(next);
  }

  async function exportBackup() {
    download('sauvegarde-soutenances.json', await api.exportJson(), 'application/json');
  }

  async function importBackup(file: File) {
    try {
      const data = await api.importJson(await file.text());
      setStudents(data.students);
      setSettings(data.settings);
      setPlanning(data.planning);
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Fichier invalide');
    }
  }

  async function resetAll() {
    if (!confirm('Tout effacer (élèves, paramètres et planning) ?')) return;
    const data = await api.reset();
    setStudents(data.students);
    setSettings(data.settings);
    setPlanning(null);
    setTab('students');
  }

  const supervisorsCount = new Set(students.map((s) => s.supervisor.trim()).filter(Boolean)).size;

  return (
    <div className="app">
      <header className="header no-print">
        <div className="container header-inner">
          <div className="brand">
            <span className="logo">📅</span>
            <div>
              <strong>Planning des soutenances</strong>
              <small>Élèves · projets · encadrants · créneaux</small>
            </div>
          </div>
          <div className="row header-actions">
            <button className="btn ghost small" onClick={exportBackup}>
              Sauvegarder
            </button>
            <button className="btn ghost small" onClick={() => fileInput.current?.click()}>
              Restaurer
            </button>
            <button className="btn ghost small danger" onClick={resetAll}>
              Réinitialiser
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".json"
              hidden
              onChange={(e) => {
                if (e.target.files?.[0]) importBackup(e.target.files[0]);
                e.target.value = '';
              }}
            />
          </div>
        </div>
        <nav className="container tabs">
          {tabs.map((t) => (
            <button key={t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
              <span className="step">{t.step}</span>
              {t.label}
              {t.id === 'students' && students.length > 0 && <span className="pill">{students.length}</span>}
              {t.id === 'supervisors' && supervisorsCount > 0 && <span className="pill">{supervisorsCount}</span>}
            </button>
          ))}
        </nav>
      </header>

      <main className="container main">
        {!loaded ? (
          <p className="hint">Chargement…</p>
        ) : (
          <>
            {tab === 'students' && <StudentsPanel students={students} onChange={updateStudents} />}
            {tab === 'settings' && <SettingsPanel settings={settings} students={students} onChange={updateSettings} />}
            {tab === 'planning' && (
              <PlanningPanel students={students} settings={settings} planning={planning} onChange={updatePlanning} goTo={setTab} />
            )}
            {tab === 'supervisors' && <SupervisorsPanel students={students} planning={planning} />}

            {tab !== 'planning' && tab !== 'supervisors' && students.length > 0 && (
              <div className="next no-print">
                <button className="btn primary" onClick={() => setTab(tab === 'students' ? 'settings' : 'planning')}>
                  Étape suivante : {tab === 'students' ? 'Paramètres' : 'Planning'} →
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="footer no-print">
        <div className="container">Les données restent dans votre navigateur. Pensez à « Sauvegarder » pour garder une copie.</div>
      </footer>
    </div>
  );
}
