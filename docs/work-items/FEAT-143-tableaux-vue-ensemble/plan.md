# Plan : FEAT-143 Tableaux exploitables dans la vue d'ensemble

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Une seule règle d'état vit dans `lib/`, et la page ne fait que montrer ce qu'elle rend.
- **État** : un module pur, `lib/work-item-state.mjs`, porte « commencé » et l'état ; la commande de début, `list --ready` et le modèle l'emploient. États et causes sont calculés une fois pour tous les chantiers, EPIC et brouillons compris ; `ready`, `blocked`, `drafts` et `wip` (EPIC exclus) en découlent.
- **Début** : `atelier start`, à côté de `sign`, écrit `started_at` (clé ajoutée par la CLI, templates inchangés) et affiche la commande `atelier commit-docs` à lancer.
- **Lot** : lu dans les lots que l'index porte déjà pour chaque plan, avec `epicPlanRefs` pour la branche ; aucun appel à git de plus.
- **Page** : un module de rendu par tableau ; un seul utilitaire de liens, qui échappe d'abord et pose les liens ensuite, jamais dans un attribut.
- **JavaScript embarqué** : un module sans import, aides passées en argument (ADR 0034) ; les rangs de tri sont calculés à la génération et posés en `data-`. La popup lit la ligne du chantier et les relations du modèle embarqué.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `lib/work-item-state.mjs` (nouveau) : « commencé » et état d'un chantier.
- `lib/ready.mjs`, `lib/cli/ready.mjs` : prêts, bloqués, brouillons et travaux en cours jugés sur l'état.
- `lib/overview.mjs`, `lib/cli/overview.mjs`, `types/overview.d.ts` : `state`, `lot`, `causes`, `drafts`, `schemaVersion` 3.
- `lib/problems-epic-plans.mjs` : aides à exporter pour le lot.
- `lib/cli/spec.mjs`, `lib/cli.mjs`, `lib/write-guard.mjs` : `atelier start`, `started_at` réservé à la CLI.
- `lib/overview-page.mjs`, `lib/overview-page-texts.mjs`, `lib/overview-page-problems.mjs`, `lib/overview-page-history.mjs` : assemblage, textes, liens, titre « Chantiers signés ».
- `lib/overview-page-work-items.mjs`, `lib/overview-page-follow-ups.mjs` (nouveaux) : les deux tableaux.
- `lib/overview-table-script.mjs` (nouveau) : tri, filtre, recherche, remise à zéro, `normalize`.
- `lib/common.mjs`, `lib/list.mjs`, `lib/review-points.mjs` : `normalize` déplacé.
- Skills `plan`, `write-tests`, `build` (début du travail), `list`, `overview`, `follow-ups`.
- `site/` : `reference/commandes.md`, `configuration.md`, `glossaire.md`, `limites.md`, `mises-a-jour.md` ; `fondations/chantier.md`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches. -->
1. Début du travail : `atelier start`, traces de travail, refus, garde de `started_at`, appel dans `plan`, `write-tests` et `build` — AC couverts : AC-20, AC-23 — TDD : oui
   - AC-20 : commande et garde ; l'état du modèle vient en tranche 3. AC-23 : essai à la revue.
2. `atelier list --ready` aligné : prêts, bloqués, brouillons à part, travaux en cours ; `schemaVersion` 3, annonce, titre « Chantiers signés » — AC couverts : AC-21 — TDD : oui
3. État, causes et lot dans le modèle — AC couverts : AC-1, AC-2, AC-3, AC-20 — TDD : oui
4. Tableau unique des chantiers, sans JavaScript : colonnes, ordre par défaut, couleurs, travaux en cours et avertissements au-dessus — AC couverts : AC-4, AC-5, AC-6 — TDD : oui
5. Module embarqué de tri, filtre et recherche, pas encore appelé par la page ; contrôle de tous les modules embarqués — AC couverts : AC-8, AC-11, AC-18 — TDD : oui
6. Compteurs, tri et filtres du tableau des chantiers, clos masqués par défaut — AC couverts : AC-7, AC-9, AC-10, AC-17, AC-22 — TDD : oui
7. Tableau des suites ouvertes et consigne de `/atelier:follow-ups` élargie au sens — AC couverts : AC-12, AC-19 — TDD : oui
   - AC-19 : essai à la revue.
8. Liens vers les lignes et suivi d'un lien vers une ligne masquée — AC couverts : AC-13, AC-14, AC-16, AC-17 — TDD : oui
   - AC-14 : défilement et surlignage vérifiés dans un navigateur à la revue.
9. Popup — AC couverts : AC-15, AC-16, AC-22 — TDD : oui
   - AC-15 : ouverture et fermeture vérifiées dans un navigateur à la revue.

## Preuves ponctuelles
<!-- Tests qui ne valident que ce chantier. -->
Aucune.

## Risques et points d'attention
<!-- - risque : parade -->
- Tests existants dont une assertion figée change (chaque changement est inscrit dans `decisions.md`) :
  - tranche 2 : `ready.test.mjs`, `slices-unreadable.test.mjs`, `overview-command`, `overview-contract`, `overview-fetch`, `overview-follow-ups`, `overview-follow-ups-command` ; à vérifier : `ready-config`, `ready-git`, `ready-integration`, `ready-companion`, `remote-git` ;
  - tranche 4 : `overview-page.test.mjs`, `overview-escape.test.mjs`, `overview-page-follow-ups.test.mjs` (ordre des sections) ;
  - tranche 7 : `overview-page-follow-ups.test.mjs`.
- `visibleText` (tests) remplace chaque balise par une espace, ce qui sépare un lien de sa ponctuation : adapter l'utilitaire en tranche 8, pas les assertions.
- `formatReady` n'a pas de libellé pour l'étape d'un FIX prêt : couvert en tranche 2.
- Lien sans cible quand une section est « non disponible » : ne poser de lien que vers une ligne rendue.
- Conflits de fusion : FEAT-117 et FEAT-92 sur la page ; REF-141 et FEAT-134 sur les skills, où l'appel de début doit rester.
- Essai d'AC-23 : les sessions emploient le plugin de `main` (ADR 0008) ; le lancer avec `claude --plugin-dir ./plugins/atelier`, et vérifier le push quand l'étape est menée par `step-runner`.
- Annonce du site : `main` est en 0.50 ; la section vise la version que donnera la clôture (0.51 aujourd'hui).
- ADR 0067 à accepter par l'utilisateur (`/atelier:adr 0067`) avant la clôture.
- À noter au bilan : contraste AA, durée de génération et poids de la page avant et après.
- À relire ligne à ligne : échappement puis pose des liens, valeurs dans un attribut, `textContent` de la popup, garde de `started_at`, place de l'appel de début dans les trois skills.
