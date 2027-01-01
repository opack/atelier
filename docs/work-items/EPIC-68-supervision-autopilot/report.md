# Bilan : EPIC-68 Supervision ajustable et autopilot

## 1. Résumé
L'utilisateur choisit sa place dans le cycle, tranche par tranche : `full`, `light` ou `minimal`. `/atelier:autopilot` enchaîne les étapes jusqu'au prochain moment qui lui revient. La signature, les amendements, l'acceptation d'un ADR, la validation de la revue du chantier et la clôture restent humains à tous les niveaux.
Cinq enfants livrés, un abandonné avant tout code (FEAT-132, remplacé par FEAT-147).
Un critère n'a pas la preuve demandée : aucun bilan ne consigne l'essai d'une étape lancée à la main après un arrêt de l'autopilot (AC-6).

## 2. Livré vs spécifié
Prévu (`plan.md`) confronté au réalisé :

| Lot prévu | Réalisé | Statut |
|---|---|---|
| 1. Niveau de supervision, relecteur de tests | FEAT-74 | done (2026-12-08) |
| 2. `light` complet | FEAT-77 | done (2026-12-10) |
| 3. Autopilot | FEAT-79 | done (2026-12-14) |
| 4. `minimal`, dossier de décisions | FEAT-82 | done (2026-12-24) |
| 5. Conduite portée par le plan (ajouté en cours de route) | FEAT-132, remplacé par FEAT-147 | abandoned, done (2026-12-31) |

| Critère | Statut | Vérification |
|---|---|---|
| AC-1 : niveau souhaité, niveau en vigueur, erreur sans repli | atteint, sauf un argument inconnu de `/atelier:plan`, ignoré avec un avertissement (`FEAT-147/F1`) | FEAT-147 AC-4, AC-5 et AC-7 |
| AC-2 : la garde protège le niveau et la configuration | atteint | FEAT-147 AC-16, FEAT-74 AC-7 |
| AC-3 : revue de tranche `light` sans question | atteint | chantier réel : FEAT-82, tranches 3 à 10 validées par l'IA (AC-18 et `review.md`) |
| AC-4 : arrêt sur un amendement ou une assertion figée | atteint | FEAT-77 AC-7 (`light`) ; FEAT-82 AC-6 et AC-12 (`minimal`) |
| AC-5 : l'autopilot enchaîne et pose les décisions | atteint | chantier réel : FEAT-82, du plan à la validation de la revue du chantier (AC-17) |
| AC-6 : une étape lancée à la main n'enchaîne pas | **livré, essai réel non consigné** | règle : ADR 0043 et 0048, « Fin d'étape » des quatre skills (FEAT-79 AC-9), vérifiée par relecture |
| AC-7 : dossier de décisions avant la validation | atteint | FEAT-82 AC-4 et AC-13, FEAT-147 AC-12 ; présenté à l'utilisateur sur FEAT-69 |
| AC-8 : seule la tranche sans TDD qui modifie du code y figure | atteint | FEAT-82 AC-7 |
| AC-9 : site et ADR | atteint | `site/fondations/supervision.md`, `site/agent/autopilot.md`, ADR 0071, 0073 et 0074 |
| AC-10 : `minimal` du plan à la clôture | atteint | chantier réel : FEAT-69, aucune question entre le lancement de l'autopilot et la validation de la revue du chantier |
| AC-11 : options, recommandation et conséquence | atteint | revues de FEAT-74 (AC-12), FEAT-77 (AC-10), FEAT-79 (AC-13) et FEAT-82 (AC-14) |
| AC-12 : tests relus avant le gel, sans l'humain | atteint | FEAT-74 AC-10, FEAT-82 AC-12 ; un regel de FEAT-79 y a échappé (RD38) |

Écarts au plan :
- Quatre lots au lieu des trois de la spec (`decisions.md`, 2026-12-04), puis un cinquième : le niveau a quitté la spec pour le plan, tranche par tranche (amendement du 2026-12-30).
- Défaut `full` au lieu de `light`, autopilot qui reprend seul après une décision et lance la revue du chantier : amendements de la spec.
- Mode `direct` ajouté à l'autopilot, pour les sessions cloud où l'imbrication des sous-agents est coupée (FEAT-79).
- L'AC-10 a été vérifié sur FEAT-69, chantier hors de l'EPIC.

Documents longs :
- spec.md : 3696 mots pour 1350, parce qu'une spec signée ne se raccourcit pas.
- report.md : environ 850 mots pour 800, parce qu'il confronte cinq lots et douze critères à leurs preuves.

## 3. Choix techniques
- ADR 0071 : la conduite (TDD et supervision) se décide au plan, tranche par tranche.
- ADR 0073 : les trois niveaux et la table « qui décide quoi ».
- ADR 0074 : un relecteur de tests avant le gel.
- ADR 0043, 0046 et 0048 : seul l'autopilot enchaîne les étapes, et il ne répond jamais à la place de l'utilisateur.

## 4. Éléments de code principaux
- `site/fondations/supervision.md` et `site/agent/autopilot.md` : à lire en premier.
- `plugins/atelier/lib/supervision.mjs` et `lib/slices.mjs` : niveau souhaité, niveau en vigueur, plan accepté.
- `plugins/atelier/lib/autopilot.mjs` et `skills/autopilot/SKILL.md` : la décision de chaque étape et la boucle.
- `plugins/atelier/lib/decisions.mjs` : le dossier de décisions.

## 5. Dette assumée
- Les essais de l'AC-5 et de l'AC-10 ont tourné en mode `direct` ; le mode `step-runner` reste à éprouver (`FEAT-134/F1`).
- La table « qui décide quoi » s'applique surtout par des consignes de skills, que la garde ne contrôle pas.
- Les suites ouvertes des enfants restent dans leurs bilans.

## 6. Suites
Aucune.

## 7. Verdict de revue
EPIC sans branche d'intégration : pas de revue propre, chaque enfant a eu la sienne.

- Verdict : accepté avec exception : l'essai réel de l'AC-6 (une étape lancée à la main n'enchaîne pas) n'est consigné dans aucun bilan
- Validé par : Opack
- Date : 2027-01-01
