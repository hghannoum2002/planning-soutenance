import { useEffect, useMemo, useState } from 'react';
import type { Day, Settings, Student } from '../types';
import { findHolidays } from '../api/holidays';
import { buildSlots, findBestDuration } from '../lib/scheduler';
import { formatDate, formatDuration, isWeekend, toMinutes, uid } from '../lib/time';

interface Props {
  settings: Settings;
  students: Student[];
  onChange: (settings: Settings) => void;
}

export default function SettingsPanel({ settings, students, onChange }: Props) {
  const [holidays, setHolidays] = useState<Record<string, string>>({});
  const [apiStatus, setApiStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [newRoom, setNewRoom] = useState('');

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value });

  const datesKey = settings.days.map((d) => d.date).join(',');
  useEffect(() => {
    const dates = datesKey.split(',').filter(Boolean);
    if (dates.length === 0) return;
    let active = true;
    setApiStatus('loading');
    findHolidays(dates)
      .then((h) => {
        if (!active) return;
        setHolidays(h);
        setApiStatus('ok');
      })
      .catch(() => active && setApiStatus('error'));
    return () => {
      active = false;
    };
  }, [datesKey]);

  function updateDay(id: string, patch: Partial<Day>) {
    set('days', settings.days.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  function addDay() {
    const last = settings.days[settings.days.length - 1];
    let date = '';
    if (last?.date) {
      const d = new Date(`${last.date}T12:00:00`);
      do d.setDate(d.getDate() + 1);
      while (d.getDay() === 0 || d.getDay() === 6);
      date = d.toISOString().slice(0, 10);
    }
    set('days', [...settings.days, { id: uid('day'), date, start: last?.start ?? '08:30', end: last?.end ?? '17:30' }]);
  }

  function addRoom(e: React.FormEvent) {
    e.preventDefault();
    const name = newRoom.trim() || `Salle ${String.fromCharCode(65 + settings.rooms.length)}`;
    set('rooms', [...settings.rooms, name]);
    setNewRoom('');
  }

  const summary = useMemo(() => {
    const duration = settings.autoDuration ? findBestDuration(students, settings) : settings.duration;
    const slots = buildSlots(settings, duration ?? 10).length;
    const minutes = settings.days.reduce((acc, d) => {
      let m = Math.max(0, toMinutes(d.end) - toMinutes(d.start));
      if (settings.lunchEnabled) {
        const overlap = Math.min(toMinutes(d.end), toMinutes(settings.lunchEnd)) - Math.max(toMinutes(d.start), toMinutes(settings.lunchStart));
        m -= Math.max(0, overlap);
      }
      return acc + m;
    }, 0);
    return { duration, slots, minutes };
  }, [students, settings]);

  const invalidDays = settings.days.filter((d) => !d.date || toMinutes(d.end) <= toMinutes(d.start));

  return (
    <div className="panel-grid even">
      <div className="stack">
        <section className="card">
          <h2>Général</h2>
          <label className="form">
            Titre du planning
            <input value={settings.title} onChange={(e) => set('title', e.target.value)} />
          </label>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Journées de soutenance</h2>
            <button className="btn" onClick={addDay}>
              + Ajouter un jour
            </button>
          </div>

          <div className="days">
            {settings.days.map((day) => (
              <div className="day-row" key={day.id}>
                <div className="day-fields">
                  <label>
                    Date
                    <input type="date" value={day.date} onChange={(e) => updateDay(day.id, { date: e.target.value })} />
                  </label>
                  <label>
                    Début
                    <input type="time" value={day.start} onChange={(e) => updateDay(day.id, { start: e.target.value })} />
                  </label>
                  <label>
                    Fin
                    <input type="time" value={day.end} onChange={(e) => updateDay(day.id, { end: e.target.value })} />
                  </label>
                  <button
                    className="icon-btn danger"
                    title="Supprimer ce jour"
                    disabled={settings.days.length === 1}
                    onClick={() => set('days', settings.days.filter((d) => d.id !== day.id))}
                  >
                    ✕
                  </button>
                </div>
                <div className="day-info">
                  {day.date && <span>{formatDate(day.date)}</span>}
                  {holidays[day.date] && <span className="badge warn">Jour férié : {holidays[day.date]}</span>}
                  {isWeekend(day.date) && <span className="badge warn">Week-end</span>}
                  {toMinutes(day.end) <= toMinutes(day.start) && <span className="badge error">L'heure de fin doit être après le début</span>}
                </div>
              </div>
            ))}
          </div>
          <p className="hint api-line">
            {apiStatus === 'loading' && 'Vérification des jours fériés…'}
            {apiStatus === 'ok' && '✓ Jours fériés vérifiés avec l’API calendrier.api.gouv.fr'}
            {apiStatus === 'error' && 'Impossible de joindre l’API des jours fériés (hors ligne ?).'}
          </p>
        </section>

        <section className="card">
          <h2>Salles / jurys en parallèle</h2>
          <p className="hint">Chaque salle accueille une soutenance à la fois. Un encadrant n'est jamais placé dans deux salles en même temps.</p>
          <div className="rooms">
            {settings.rooms.map((room, i) => (
              <div className="room" key={i}>
                <input
                  value={room}
                  onChange={(e) => set('rooms', settings.rooms.map((r, j) => (j === i ? e.target.value : r)))}
                />
                <button
                  className="icon-btn danger"
                  disabled={settings.rooms.length === 1}
                  onClick={() => set('rooms', settings.rooms.filter((_, j) => j !== i))}
                  title="Supprimer la salle"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <form className="row" onSubmit={addRoom}>
            <input value={newRoom} onChange={(e) => setNewRoom(e.target.value)} placeholder="Nom de la salle" />
            <button className="btn" type="submit">
              + Ajouter
            </button>
          </form>
        </section>
      </div>

      <div className="stack">
        <section className="card">
          <h2>Durée des soutenances</h2>
          <div className="segmented">
            <button className={settings.autoDuration ? 'active' : ''} onClick={() => set('autoDuration', true)}>
              Automatique
            </button>
            <button className={!settings.autoDuration ? 'active' : ''} onClick={() => set('autoDuration', false)}>
              Fixe
            </button>
          </div>
          {settings.autoDuration ? (
            <p className="hint">Le temps disponible est divisé entre les élèves : on prend la durée la plus longue (par pas de 5 min) qui permet de faire passer tout le monde.</p>
          ) : (
            <label className="form">
              Durée d'une soutenance (minutes)
              <input
                type="number"
                min={5}
                max={180}
                step={5}
                value={settings.duration}
                onChange={(e) => set('duration', Math.max(5, Number(e.target.value)))}
              />
            </label>
          )}
          <label className="form">
            Pause entre deux soutenances (minutes)
            <input type="number" min={0} max={60} value={settings.gap} onChange={(e) => set('gap', Math.max(0, Number(e.target.value)))} />
          </label>
        </section>

        <section className="card">
          <h2>Pause déjeuner</h2>
          <label className="check">
            <input type="checkbox" checked={settings.lunchEnabled} onChange={(e) => set('lunchEnabled', e.target.checked)} />
            Bloquer une pause déjeuner
          </label>
          {settings.lunchEnabled && (
            <div className="row">
              <label className="form grow">
                De
                <input type="time" value={settings.lunchStart} onChange={(e) => set('lunchStart', e.target.value)} />
              </label>
              <label className="form grow">
                À
                <input type="time" value={settings.lunchEnd} onChange={(e) => set('lunchEnd', e.target.value)} />
              </label>
            </div>
          )}
        </section>

        <section className="card summary">
          <h2>Résumé</h2>
          <dl>
            <div>
              <dt>Élèves</dt>
              <dd>{students.length}</dd>
            </div>
            <div>
              <dt>Temps disponible</dt>
              <dd>{formatDuration(summary.minutes * settings.rooms.length)}</dd>
            </div>
            <div>
              <dt>Durée par soutenance</dt>
              <dd>{summary.duration ? `${summary.duration} min` : 'Trop d’élèves'}</dd>
            </div>
            <div>
              <dt>Créneaux disponibles</dt>
              <dd>{summary.slots}</dd>
            </div>
          </dl>
          {summary.duration === null && students.length > 0 && (
            <p className="badge error block">
              Même avec 10 min, tout le monde ne rentre pas. Ajoutez un jour ou une salle.
            </p>
          )}
          {invalidDays.length > 0 && <p className="badge warn block">Certaines journées n'ont pas de date ou des horaires invalides.</p>}
        </section>
      </div>
    </div>
  );
}
