import type { Student } from '../types';
import { uid } from './time';

const rows: [string, string, string][] = [
  ['Yasmine Benali', 'Application de covoiturage étudiant', 'M. Durand'],
  ['Lucas Martin', 'Détection de défauts par vision', 'Mme Haddad'],
  ['Sara Khoury', 'Tableau de bord énergie', 'M. Durand'],
  ['Hugo Bernard', 'Chatbot pour la scolarité', 'Mme Lefèvre'],
  ['Nour El Amine', 'Optimisation de tournées', 'Mme Haddad'],
  ['Emma Petit', 'Site e-commerce multilingue', 'M. Moreau'],
  ['Adam Roux', 'Station météo connectée', 'Mme Lefèvre'],
  ['Lina Saleh', 'Prédiction de la demande', 'M. Durand'],
  ['Théo Garnier', 'Jeu éducatif de mathématiques', 'M. Moreau'],
  ['Maya Fontaine', 'Planification de production', 'Mme Haddad'],
  ['Rayan Chevalier', 'Application de gestion de stages', 'Mme Lefèvre'],
  ['Chloé Laurent', 'Analyse de sentiments', 'M. Moreau'],
];

export function sampleStudents(): Student[] {
  return rows.map(([name, project, supervisor]) => ({ id: uid('st'), name, project, supervisor }));
}
