import { useMemo, useState } from 'react';
import type { Student } from '../types';
import { parseStudents } from '../lib/csv';
import { sampleStudents } from '../lib/sample';
import { uid } from '../lib/time';

interface Props {
  students: Student[];
  onChange: (students: Student[]) => void;
}

const emptyForm = { name: '', project: '', supervisor: '' };

export default function StudentsPanel({ students, onChange }: Props) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [message, setMessage] = useState('');

  const supervisors = useMemo(
    () => [...new Set(students.map((s) => s.supervisor.trim()).filter(Boolean))].sort(),
    [students],
  );

  const filtered = students.filter((s) =>
    `${s.name} ${s.project} ${s.supervisor}`.toLowerCase().includes(search.toLowerCase()),
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    const clean = { name: form.name.trim(), project: form.project.trim(), supervisor: form.supervisor.trim() };
    if (editingId) {
      onChange(students.map((s) => (s.id === editingId ? { ...s, ...clean } : s)));
      setMessage(`${clean.name} a été modifié.`);
    } else {
      onChange([...students, { id: uid('st'), ...clean }]);
      setMessage(`${clean.name} a été ajouté.`);
    }
    setForm(emptyForm);
    setEditingId(null);
  }

  function edit(s: Student) {
    setEditingId(s.id);
    setForm({ name: s.name, project: s.project, supervisor: s.supervisor });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function remove(s: Student) {
    if (!confirm(`Supprimer ${s.name} ?`)) return;
    onChange(students.filter((x) => x.id !== s.id));
    if (editingId === s.id) {
      setEditingId(null);
      setForm(emptyForm);
    }
  }

  function runImport(text: string) {
    const parsed = parseStudents(text);
    if (parsed.length === 0) {
      setMessage('Aucun élève trouvé. Format attendu : Nom ; Projet ; Encadrant');
      return;
    }
    onChange([...students, ...parsed]);
    setImportText('');
    setShowImport(false);
    setMessage(`${parsed.length} élève(s) importé(s).`);
  }

  function importFile(file: File) {
    file.text().then(runImport);
  }

  function clearAll() {
    if (confirm('Supprimer tous les élèves ?')) onChange([]);
  }

  return (
    <div className="panel-grid">
      <section className="card">
        <h2>{editingId ? "Modifier l'élève" : 'Ajouter un élève'}</h2>
        <form className="form" onSubmit={submit}>
          <label>
            Nom de l'élève
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex. Yasmine Benali"
              required
            />
          </label>
          <label>
            Projet
            <input
              value={form.project}
              onChange={(e) => setForm({ ...form, project: e.target.value })}
              placeholder="Ex. Application de covoiturage"
            />
          </label>
          <label>
            Encadrant
            <input
              list="supervisors"
              value={form.supervisor}
              onChange={(e) => setForm({ ...form, supervisor: e.target.value })}
              placeholder="Ex. M. Durand"
            />
            <datalist id="supervisors">
              {supervisors.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>
          <div className="row">
            <button className="btn primary" type="submit">
              {editingId ? 'Enregistrer' : 'Ajouter'}
            </button>
            {editingId && (
              <button
                className="btn"
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Annuler
              </button>
            )}
          </div>
        </form>

        {message && <p className="notice">{message}</p>}

        <div className="divider" />

        <h3>Importer une liste</h3>
        <p className="hint">
          Copiez les colonnes depuis Excel ou importez un fichier CSV : <code>Nom ; Projet ; Encadrant</code>
        </p>
        <div className="row wrap">
          <button className="btn" type="button" onClick={() => setShowImport(!showImport)}>
            Coller une liste
          </button>
          <label className="btn file">
            Fichier CSV
            <input
              type="file"
              accept=".csv,.txt"
              onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])}
            />
          </label>
          <button className="btn ghost" type="button" onClick={() => onChange([...students, ...sampleStudents()])}>
            Données d'exemple
          </button>
        </div>
        {showImport && (
          <div className="import-box">
            <textarea
              rows={6}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={'Nom;Projet;Encadrant\nLucas Martin;Vision industrielle;Mme Haddad'}
            />
            <button className="btn primary" type="button" onClick={() => runImport(importText)}>
              Importer
            </button>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>
            Élèves <span className="count">{students.length}</span>
          </h2>
          <input
            className="search"
            type="search"
            placeholder="Rechercher…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {students.length === 0 ? (
          <div className="empty">
            <p>Aucun élève pour l'instant.</p>
            <p className="hint">Ajoutez-les avec le formulaire ou importez une liste.</p>
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Élève</th>
                    <th>Projet</th>
                    <th>Encadrant</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id} className={editingId === s.id ? 'is-editing' : ''}>
                      <td className="strong">{s.name}</td>
                      <td>{s.project || <span className="muted">—</span>}</td>
                      <td>{s.supervisor ? <span className="tag">{s.supervisor}</span> : <span className="muted">—</span>}</td>
                      <td className="actions">
                        <button className="icon-btn" onClick={() => edit(s)} title="Modifier">
                          ✎
                        </button>
                        <button className="icon-btn danger" onClick={() => remove(s)} title="Supprimer">
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="row space">
              <span className="hint">
                {supervisors.length} encadrant(s) · {students.filter((s) => !s.supervisor).length} élève(s) sans encadrant
              </span>
              <button className="btn ghost danger" onClick={clearAll}>
                Tout supprimer
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
