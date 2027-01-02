# Plan : FEAT-143 Tableaux exploitables dans la vue d'ensemble

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Une seule règle d'état vit dans `lib/`, et la page ne fait que montrer ce qu'elle rend.
- **État** : calculé dans `lib/ready.mjs`, une fois pour tous les chantiers, EPIC et brouillons compris, avec leurs causes ; `ready`, `blocked`, `drafts` et `wip` (EPIC exclus) en découlent, comme `state` et `causes` dans le modèle. « Commencé » réutilise l'étape existante (`needsPlan`), sans recopier la liste des types.
- **Lot** : lu dans les lots que l'index porte déjà pour chaque plan, avec `epicPlanRefs` pour la branche ; aucun appel à git de plus.
- **Page** : un module de rendu par tableau ; un seul utilitaire de liens, qui échappe d'abord et pose les liens ensuite, jamais dans un attribut.
- **JavaScript embarqué** : un module sans import, aides passées en argument (ADR 0034) ; les rangs de tri sont calculés à la génération et posés en `data-`. La popup lit la ligne du chantier et les relations du modèle embarqué.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `lib/ready.mjs`, `lib/cli/ready.mjs` : état et causes de chaque chantier ; prêts, bloqués, brouillons et travaux en cours en découlent.
- `lib/overview.mjs`, `lib/cli/overview.mjs`, `types/overview.d.ts` : `state`, `lot`, `causes`, `drafts`, `schemaVersion` 3.
- `lib/problems-epic-plans.mjs` : aides à exporter pour le lot.
- `lib/overview-page.mjs`, `lib/overview-page-texts.mjs`, `lib/overview-page-problems.mjs`, `lib/overview-page-history.mjs` : assemblage, textes, liens, titre « Chantiers signés ».
- `lib/overview-page-work-items.mjs`, `lib/overview-page-follow-ups.mjs` (nouveaux) : les deux tableaux ; `lib/overview-page-work-items-filters.mjs` (nouveau) : compteurs et barre de filtres ; `lib/overview-page-table.mjs` (nouveau) : ce que les deux tableaux partagent ; `lib/overview-page-links.mjs` (nouveau) : pose des liens ; `lib/overview-page-popup.mjs` et `lib/overview-popup-script.mjs` (nouveaux) : popup.
- `lib/overview-table-script.mjs` (nouveau) : tri, filtre, recherche, remise à zéro, `normalize`.
- `lib/common.mjs`, `lib/list.mjs`, `lib/review-points.mjs` : `normalize` déplacé.
- Skills `list`, `overview`, `follow-ups`.
- `site/` : `reference/commandes.md`, `configuration.md`, `glossaire.md`, `limites.md`, `mises-a-jour.md`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches. -->
1. `atelier list --ready` aligné : brouillons à part, travaux en cours limités aux chantiers commencés ; `schemaVersion` 3, annonce, titre « Chantiers signés » — AC couverts : AC-21 — TDD : oui
2. État, causes et lot dans le modèle — AC couverts : AC-1, AC-2, AC-3, AC-20, AC-21 — TDD : oui
3. Tableau unique des chantiers, sans JavaScript : colonnes, ordre par défaut, couleurs, travaux en cours et avertissements au-dessus — AC couverts : AC-4, AC-5, AC-6 — TDD : oui
4. Module embarqué de tri, filtre et recherche, pas encore appelé par la page ; contrôle de tous les modules embarqués — AC couverts : AC-8, AC-11, AC-18 — TDD : oui
5. Compteurs, tri et filtres du tableau des chantiers, clos masqués par défaut — AC couverts : AC-7, AC-8, AC-9, AC-10, AC-17, AC-22 — TDD : oui
6. Tableau des suites ouvertes et consigne de `/atelier:follow-ups` élargie au sens — AC couverts : AC-12, AC-19 — TDD : oui
   - AC-19 : essai à la revue.
7. Liens vers les lignes et suivi d'un lien vers une ligne masquée — AC couverts : AC-13, AC-14, AC-16, AC-17 — TDD : oui
   - AC-14 : défilement et surlignage vérifiés dans un navigateur à la revue.
8. Popup — AC couverts : AC-15, AC-16, AC-22 — TDD : oui
   - AC-15 : ouverture et fermeture vérifiées dans un navigateur à la revue.

## Preuves ponctuelles
<!-- Tests qui ne valident que ce chantier. -->
Aucune.

## Risques et points d'attention
<!-- - risque : parade -->
- Tests existants dont une assertion figée change (chaque changement est inscrit dans `decisions.md`) :
  - tranche 1 : `ready.test.mjs`, `slices-unreadable.test.mjs`, `overview-command`, `overview-contract`, `overview-fetch`, `overview-follow-ups`, `overview-follow-ups-command` ; à vérifier : `ready-config`, `ready-git`, `ready-integration`, `ready-companion`, `remote-git` ;
  - tranche 3 : `overview-page.test.mjs`, `overview-escape.test.mjs`, `overview-page-follow-ups.test.mjs` (ordre des sections) ;
  - tranche 6 : `overview-page-follow-ups.test.mjs`.
- `visibleText` (tests) remplace chaque balise par une espace, ce qui sépare un lien de sa ponctuation : adapter l'utilitaire en tranche 7, pas les assertions.
- FEAT-147, livré ensuite, étend `needsPlan` à tous les types : aucun test ne doit figer « un FIX signé est en cours », qui changera alors.
- Lien sans cible quand une section est « non disponible » : ne poser de lien que vers une ligne rendue.
- Conflits de fusion : FEAT-117 et FEAT-92 sur la page.
- Annonce du site : `main` est en 0.50 ; la section vise la version que donnera la clôture (0.51 aujourd'hui).
- À noter au bilan : contraste AA, durée de génération et poids de la page avant et après.
- À relire ligne à ligne : échappement puis pose des liens, valeurs dans un attribut, `textContent` de la popup.
