import { useMemo } from 'react';
import type { Planning, Student } from '../types';
import { formatDate, formatTime } from '../lib/time';

interface Props {
  students: Student[];
  planning: Planning | null;
}

export default function SupervisorsPanel({ students, planning }: Props) {
  const groups = useMemo(() => {
    const slotOf = new Map<string, Planning['slots'][number]>();
    if (planning) {
      for (const slot of planning.slots) {
        const sid = planning.assignments[slot.id];
        if (sid) slotOf.set(sid, slot);
      }
    }

    const map = new Map<string, { student: Student; slot?: Planning['slots'][number] }[]>();
    for (const s of students) {
      const key = s.supervisor.trim() || 'Sans encadrant';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push({ student: s, slot: slotOf.get(s.id) });
    }

    return [...map.entries()]
      .map(([name, items]) => ({
        name,
        items: items.sort((a, b) => {
          if (!a.slot) return 1;
          if (!b.slot) return -1;
          return a.slot.date.localeCompare(b.slot.date) || a.slot.start - b.slot.start;
        }),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [students, planning]);

  if (students.length === 0) {
    return (
      <section className="card empty big">
        <h2>Aucun encadrant</h2>
        <p className="hint">Les encadrants apparaissent ici dès que des élèves sont ajoutés.</p>
      </section>
    );
  }

  return (
    <div className="sup-grid">
      {groups.map((g) => (
        <section className="card" key={g.name}>
          <div className="card-head">
            <h2>{g.name}</h2>
            <span className="count">{g.items.length}</span>
          </div>
          <ul className="sup-list">
            {g.items.map(({ student, slot }) => (
              <li key={student.id}>
                <div>
                  <b>{student.name}</b>
                  {student.project && <span className="muted"> · {student.project}</span>}
                </div>
                {slot ? (
                  <span className="when">
                    {formatDate(slot.date).split(' ').slice(0, 3).join(' ')} · {formatTime(slot.start)}–{formatTime(slot.end)} · {slot.room}
                  </span>
                ) : (
                  <span className="when muted">{planning ? 'Non placé' : 'Planning pas encore généré'}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
