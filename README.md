# Planning des soutenances

Application web pour organiser des soutenances : on saisit les élèves, leurs projets et leurs encadrants, on indique les journées et les salles disponibles, et l'application **divise le temps** et construit le planning automatiquement.

👉 **Utiliser l'application : https://hghannoum2002.github.io/planning-soutenance/**

---

## Fonctionnalités

**1. Élèves**
- Ajouter, modifier, supprimer un élève (nom, projet, encadrant)
- Importer une liste collée depuis Excel ou un fichier CSV (`Nom ; Projet ; Encadrant`)
- Recherche et données d'exemple pour tester

**2. Paramètres**
- Une ou plusieurs journées, avec heure de début et de fin
- Plusieurs salles / jurys en parallèle
- Durée **automatique** (le temps disponible est partagé entre les élèves) ou **fixe**
- Pause entre deux soutenances et pause déjeuner
- Vérification des **jours fériés** via l'API publique [calendrier.api.gouv.fr](https://calendrier.api.gouv.fr/jours-feries/) et alerte si une date tombe un week-end

**3. Planning**
- Génération en un clic
- Un encadrant n'est **jamais placé dans deux salles en même temps**
- Une couleur par encadrant
- Cliquer sur deux cases pour **échanger** deux soutenances (les conflits s'affichent en rouge)
- Export **Excel (CSV)** et impression / PDF

**4. Par encadrant**
- Pour chaque encadrant, la liste de ses élèves avec le jour, l'heure et la salle

Les données sont enregistrées dans le navigateur. Les boutons **Sauvegarder / Restaurer** permettent d'exporter et de recharger un fichier JSON.

## Comment le temps est divisé

1. Chaque journée est découpée en créneaux de *D* minutes par salle, en sautant la pause déjeuner et en ajoutant la pause entre deux passages.
2. Les élèves sont placés créneau par créneau. À chaque horaire, on évite qu'un encadrant soit déjà occupé dans une autre salle, et on sert d'abord les encadrants qui ont le plus d'élèves restants (pour ne pas les bloquer en fin de journée).
3. En mode automatique, on teste les durées de 90 min à 10 min (par pas de 5) et on garde **la plus longue qui permet de faire passer tout le monde**.

Le code se trouve dans [`src/lib/scheduler.ts`](src/lib/scheduler.ts).

## Technologies

- React 19 + TypeScript
- Vite
- CSS sans framework
- API REST externe : jours fériés français (`fetch`)
- Couche `api/storage.ts` asynchrone (localStorage), prête à être remplacée par un vrai backend
- Déploiement sur GitHub Pages avec `gh-pages`

## Structure

```
src/
├── api/
│   ├── holidays.ts     # appel à l'API des jours fériés
│   └── storage.ts      # lecture / écriture des données
├── components/
│   ├── StudentsPanel.tsx
│   ├── SettingsPanel.tsx
│   ├── PlanningPanel.tsx
│   └── SupervisorsPanel.tsx
├── lib/
│   ├── scheduler.ts    # découpage du temps et affectation
│   ├── csv.ts          # import / export CSV
│   ├── time.ts         # fonctions sur les heures et les dates
│   └── sample.ts       # données d'exemple
├── App.tsx
└── App.css
```

## Lancer en local

```bash
git clone https://github.com/hghannoum2002/planning-soutenance.git
cd planning-soutenance
npm install
npm run dev
```

## Déployer

```bash
npm run deploy
```

Le build est publié sur la branche `gh-pages`.

## Idées pour la suite

- Ajouter les membres du jury en plus de l'encadrant
- Indisponibilités des encadrants (ex. pas le matin)
- Glisser-déposer pour déplacer une soutenance
- Backend avec base de données pour partager le planning entre plusieurs personnes
