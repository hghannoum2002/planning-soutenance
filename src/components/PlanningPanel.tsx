import { useMemo, useState } from 'react';
import type { Planning, Settings, Slot, Student } from '../types';
import { findConflicts, generatePlanning, swapSlots } from '../lib/scheduler';
import { download, planningToCsv } from '../lib/csv';
import { formatDate, formatTime } from '../lib/time';

interface Props {
  students: Student[];
  settings: Settings;
  planning: Planning | null;
  onChange: (planning: Planning | null) => void;
  goTo: (tab: 'students' | 'settings') => void;
}

/** Une couleur par encadrant, pour repérer ses élèves d'un coup d'œil. */
const PALETTE = ['#e0f2fe', '#dcfce7', '#fef9c3', '#ede9fe', '#ffedd5', '#cffafe', '#f3e8ff', '#ecfccb', '#e0e7ff', '#fae8ff'];

export default function PlanningPanel({ students, settings, planning, onChange, goTo }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const byId = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  const colors = useMemo(() => {
    const names = [...new Set(students.map((s) => s.supervisor.trim().toLowerCase()).filter(Boolean))].sort();
    return new Map(names.map((n, i) => [n, PALETTE[i % PALETTE.length]]));
  }, [students]);
  const conflicts = useMemo(() => (planning ? findConflicts(planning, students) : new Set<string>()), [planning, students]);

  const days = useMemo(() => {
    if (!planning) return [];
    const map = new Map<string, Map<number, Slot[]>>();
    for (const slot of planning.slots) {
      if (!map.has(slot.date)) map.set(slot.date, new Map());
      const times = map.get(slot.date)!;
      if (!times.has(slot.start)) times.set(slot.start, []);
      times.get(slot.start)!.push(slot);
    }
    return [...map.entries()].map(([date, times]) => ({ date, rows: [...times.entries()] }));
  }, [planning]);

  const rooms = planning ? [...new Set(planning.slots.map((s) => s.room))] : settings.rooms;

  function generate() {
    if (planning && !confirm('Regénérer le planning ? Les échanges faits à la main seront perdus.')) return;
    onChange(generatePlanning(students, settings));
    setSelected(null);
  }

  function clickSlot(id: string) {
    if (!planning) return;
    if (!selected) {
      if (planning.assignments[id]) setSelected(id);
      return;
    }
    if (selected === id) {
      setSelected(null);
      return;
    }
    onChange(swapSlots(planning, selected, id));
    setSelected(null);
  }

  function placeUnplaced(studentId: string) {
    if (!planning) return;
    const free = planning.slots.find((s) => !planning.assignments[s.id]);
    if (!free) {
      alert('Aucun créneau libre. Ajoutez du temps dans les paramètres puis regénérez.');
      return;
    }
    onChange({
      ...planning,
      assignments: { ...planning.assignments, [free.id]: studentId },
      unplaced: planning.unplaced.filter((id) => id !== studentId),
    });
  }

  if (students.length === 0) {
    return (
      <section className="card empty big">
        <h2>Pas encore d'élèves</h2>
        <p className="hint">Commencez par ajouter les élèves, leurs projets et leurs encadrants.</p>
        <button className="btn primary" onClick={() => goTo('students')}>
          Ajouter des élèves
        </button>
      </section>
    );
  }

  const placedCount = planning ? Object.keys(planning.assignments).length : 0;
  const newStudents = planning ? students.filter((s) => !Object.values(planning.assignments).includes(s.id) && !planning.unplaced.includes(s.id)) : [];

  return (
    <div className="stack">
      <section className="card toolbar no-print">
        <div>
          <h2>{settings.title}</h2>
          <p className="hint">
            {planning
              ? `${placedCount}/${students.length} élèves placés · soutenances de ${planning.duration} min · ${rooms.length} salle(s)`
              : 'Le planning sera calculé à partir des élèves et des paramètres.'}
          </p>
        </div>
        <div className="row wrap">
          <button className="btn" onClick={() => goTo('settings')}>
            Paramètres
          </button>
          {planning && (
            <>
              <button className="btn" onClick={() => download('planning-soutenances.csv', planningToCsv(planning, students))}>
                Export Excel (CSV)
              </button>
              <button className="btn" onClick={() => window.print()}>
                Imprimer / PDF
              </button>
            </>
          )}
          <button className="btn primary" onClick={generate}>
            {planning ? 'Regénérer' : 'Générer le planning'}
          </button>
        </div>
      </section>

      {planning && (
        <>
          {conflicts.size > 0 && (
            <p className="badge error block no-print">
              ⚠ Un encadrant est prévu dans deux salles en même temps (cases en rouge). Échangez des créneaux pour corriger.
            </p>
          )}
          {planning.unplaced.length > 0 && (
            <div className="card warn-card no-print">
              <strong>{planning.unplaced.length} élève(s) n'ont pas de créneau.</strong>
              <p className="hint">Ajoutez un jour, une salle ou réduisez la durée, puis regénérez — ou placez-les dans un créneau libre :</p>
              <div className="row wrap">
                {planning.unplaced.map((id) => {
                  const s = byId.get(id);
                  return s ? (
                    <button key={id} className="btn small" onClick={() => placeUnplaced(id)}>
                      + {s.name}
                    </button>
                  ) : null;
                })}
              </div>
            </div>
          )}
          {newStudents.length > 0 && (
            <p className="badge warn block no-print">
              {newStudents.length} élève(s) ajouté(s) depuis la dernière génération. Cliquez sur « Regénérer » pour les inclure.
            </p>
          )}
          <p className="hint no-print">💡 Cliquez sur une soutenance puis sur une autre case pour les échanger.</p>

          <h1 className="print-only">{settings.title}</h1>

          {days.map(({ date, rows }) => (
            <section className="card day-card" key={date}>
              <h3 className="day-title">{formatDate(date)}</h3>
              <div className="table-scroll">
                <table className="planning" style={{ minWidth: 140 + rooms.length * 220 }}>
                  <thead>
                    <tr>
                      <th className="time-col">Horaire</th>
                      {rooms.map((r) => (
                        <th key={r}>{r}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(([start, slots]) => (
                      <tr key={start}>
                        <td className="time-col">
                          <b>{formatTime(start)}</b>
                          <span>{formatTime(slots[0].end)}</span>
                        </td>
                        {rooms.map((room) => {
                          const slot = slots.find((s) => s.room === room);
                          if (!slot) return <td key={room} className="na" />;
                          const st = byId.get(planning.assignments[slot.id]);
                          const cls = ['slot', st ? 'filled' : 'free', selected === slot.id ? 'selected' : '', conflicts.has(slot.id) ? 'conflict' : '', selected && selected !== slot.id ? 'target' : '']
                            .filter(Boolean)
                            .join(' ');
                          return (
                            <td key={room}>
                              <button
                                className={cls}
                                onClick={() => clickSlot(slot.id)}
                                style={st?.supervisor && !conflicts.has(slot.id) ? { background: colors.get(st.supervisor.trim().toLowerCase()) } : undefined}
                              >
                                {st ? (
                                  <>
                                    <span className="slot-name">{st.name}</span>
                                    {st.project && <span className="slot-project">{st.project}</span>}
                                    {st.supervisor && <span className="slot-sup">👤 {st.supervisor}</span>}
                                    {conflicts.has(slot.id) && <span className="slot-alert">⚠ Encadrant déjà pris à cette heure</span>}
                                  </>
                                ) : (
                                  <span className="slot-free">Libre</span>
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
