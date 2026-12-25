# Plan : EPIC-40 Auditer un projet existant

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche
<!-- 2 à 5 lignes : comment la vision se découpe et dans quel ordre on la réalise, et pourquoi. -->

Le premier lot livre un audit minimal mais complet : on peut mener un vrai audit (sans parallélisme, grille courte), pas seulement déclarer un type de chantier vide. Les lots suivants l'enrichissent un par un : parallélisme et questions, grilles complètes, suites, propositions et installation, mesures et re-audit. La présentation d'ensemble sur le site vient en dernier, avec l'audit d'atelier lui-même en exemple. Rien ne démarre avant la fin d'EPIC-14 ; chaque lot met à jour le site dans sa PR.

## Lots
<!-- Un lot = un chantier enfant à ouvrir (/atelier:new, avec rel_parent: EPIC-40), livrable seul. -->

| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|---|
| 1 | | Audit minimal : type `AUDIT` (template de spec, champ `scope:`, signature qui fige grille, commit audité et copie de la grille composée), garde propre à l'audit, fichiers `findings/<N>.md`, agent `audit-verifier` et revue adaptée (tranche vide, fraîcheur), `close-check` (verdicts, concordance, branche de l'audit), rapport généré par `atelier` (tableau, stats, sections par point), grille `general` réduite (une dizaine de points) | FEAT | fin d'EPIC-14 | AC-1, AC-2, AC-3, AC-5, AC-8 |
| 2 | | Parallélisme et questions : agent `auditor` (une instance par groupe de points, réglages de modèle et d'effort), commandes autorisées lancées une seule fois par la session principale, identifiants `Qn`, réponses intégrées dans la tranche et revérifiées | FEAT | lot 1 | AC-5 (complément) |
| 3 | | Grilles complètes : grille `general` entière (anglais pivot), composition de grilles, grilles de projet (`C1000` et plus), refus des doublons d'identifiants | FEAT | lot 1 | AC-3 (toute grille) |
| 4 | | Suites d'audit : `Fx` par piste, conformes compris, ordre par priorité | FEAT | lot 1, FEAT des suites | AC-4 |
| 5 | | Propositions et installation : `proposals/`, décisions au statut « constatée », tranche « Installation » (cibles limitées, commit par chemins), chargement du CLAUDE.md du compagnon, proposition d'audit par `/atelier:init` | FEAT | lot 1, EPIC-14 lot 3 | AC-7 |
| 6 | | Mesures et re-audit : `baseline.json` au commit audité, comparaison avec le dernier audit `done` de même `scope:` | FEAT | lot 1 | AC-6 |
| 7 | | Présenter l'audit : page guide « Auditer un projet », catalogue des grilles, Nomenclature (`C`, `Q`), Référence > Templates, audit d'atelier par la grille `general` publié en exemple, README | TEC | lots 1 à 6 | AC-9 |

## Risques et points d'attention
<!-- - risque : parade -->

- Le lot 1 est gros (garde, revue, clôture, générateur de rapport) : le découper finement en tranches ; relire la garde ligne à ligne, c'est elle qui protège le code du client.
- La valeur de l'EPIC tient à la qualité de la grille `general` : elle a son propre lot (3) pour une revue de contenu, au lieu d'être noyée dans du code.
- Le lot 4 dépend du FEAT des suites, pas encore ouvert : s'il tarde, l'audit fonctionne sans identifiants `Fx` ; ajouter `rel_depends_on` à l'EPIC par amendement dès que le FEAT a son identifiant.
- Le lot 5 dépend du compagnon (EPIC-14 lot 3) : sans lui, l'installation n'est possible que dans un projet qui a adopté atelier.
- Les lots 2, 3 et 6 sont indépendants entre eux : les enchaîner plutôt que les mener de front s'ils touchent les mêmes modules (revue, clôture).
