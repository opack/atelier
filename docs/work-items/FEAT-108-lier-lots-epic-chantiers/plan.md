# Plan : FEAT-108 Lier les lots d'un EPIC à leurs chantiers

## Approche
Un domaine pur pour le tableau « Lots » d'un plan d'EPIC, `lib/epic-lots.mjs`, sur le modèle de `lib/slices.mjs` pour les tranches : lecture de la section « Lots » et de son unique tableau hors bloc de commentaire HTML et hors bloc de code (lignes lues par `visibleLines` de `lib/common.mjs`, positions prises dans le texte d'origine ; un commentaire à l'intérieur d'une ligne est lu comme du texte), colonnes repérées par leur nom, chaque cellule rendue avec sa ligne et ses bornes ; `epicPlanProblems(text)` pour le contrôle ; écriture par découpe (`withWorkItemInLot`, `withAddedLot`) qui ne remplace que les octets visés et réutilise la fin de ligne d'origine, jamais une réécriture du tableau. Les entrées / sorties vont dans `lib/cli/epic-lots.mjs` (`atelier epic-lot`) : index des chantiers, version montrée par `atelier list`, `parentsOf`, `knownLinks(…, 'replaces')`, `childrenOf` (ADR 0025), plan de l'EPIC lu dans l'arbre courant (compagnon compris). Les termes vont dans `VOCABULARY.epicPlan` (clé `workItem`). Module à part plutôt qu'extension de `slices.mjs` : autre domaine.

## Fichiers et couches touchés
- `plugins/atelier/lib/epic-lots.mjs` (nouveau, pur) : lecture, contrôle, écriture du tableau « Lots ».
- `plugins/atelier/lib/vocabulary.mjs` : `VOCABULARY.epicPlan` (section, colonnes, « — »).
- `plugins/atelier/lib/cli/epic-lots.mjs` (nouveau) : commande `epic-lot` (liste, `--json`, `<ordre>`, `--add`).
- `plugins/atelier/lib/cli.mjs` : entrée `epic-lot`.
- `plugins/atelier/lib/cli/slices.mjs` : `check-plan` contrôle un plan d'EPIC.
- `plugins/atelier/lib/cli/commit-docs.mjs` : `plan.md` de l'EPIC parent accepté ; index construit seulement si un fichier sort des dossiers déjà permis.
- `plugins/atelier/lib/cli/spec.mjs` : avertissement de `check-spec`.
- `plugins/atelier/templates/plan-epic.md` : colonne « Chantier ».
- `plugins/atelier/skills/{new,plan,sign,amend}/SKILL.md`, `plugins/atelier/agents/planner.md` : choix du lot par concordance d'objectif, `--add`, commit du plan de l'EPIC avec la spec, `check-plan` pour un EPIC.
- `plugins/atelier/test/epic-lots.test.mjs`, `epic-lots-command.test.mjs` (nouveaux), `commit-docs.test.mjs`, `spec*.test.mjs`, `plan.test.mjs` (FIX-20 AC-12 à réviser).
- `site/` : référence des commandes, EPIC, conception, ouverture d'un chantier, limites.
- `docs/work-items/EPIC-*/plan.md` : les neuf plans d'EPIC (migration).
- `plugins/atelier/.claude-plugin/plugin.json` : version (minor).

## Tranches
1. Colonne au template et contrôle d'un plan d'EPIC par `check-plan` (lecture du tableau, commentaires ignorés, problèmes par lot) — AC couverts : AC-1, AC-2 — TDD : oui
2. `atelier epic-lot <ordre>` et `--add` dans l'arbre courant : ajout à la cellule, reprise par `rel_replaces`, relance sans effet, refus — AC couverts : AC-4, AC-5, AC-6, AC-15 — TDD : oui
3. Liens lus dans les autres branches (`parentsOf`, `knownLinks`, `childrenOf`), liste texte et `--json`, enfants en cours ailleurs — AC couverts : AC-3, AC-7 — TDD : oui
4. `commit-docs` accepte le plan de l'EPIC parent, `check-spec` avertit d'un enfant absent du plan — AC couverts : AC-8, AC-13 — TDD : oui
5. Skills `new`, `plan`, `sign`, `amend` et agent `planner` — AC couverts : AC-9, AC-10, AC-14 — TDD : non
6. Site — AC couverts : AC-12 — TDD : non
7. Migration des plans d'EPIC (tableau du §7 validé avec Didier, complété par `atelier list --all` relancé ; colonne, lots ajoutés, préfixes et tableau commenté retirés, `check-plan` sur chacun) et montée de version — AC couverts : AC-11 — TDD : non

## Risques et points d'attention
- Préservation des octets (AC-4, AC-15) : à relire ligne à ligne (positions prises dans le texte d'origine malgré les lignes masquées, commentaire en ligne lu comme du texte, CRLF, fichier sans fin de ligne finale, insertion avant la ligne vide ou la section suivante) ; tests octet à octet sur un plan en CRLF avec un tableau commenté.
- Tests figés de FIX-20 AC-12 (`test/plan.test.mjs`) qui attendent qu'un EPIC soit ignoré par `check-plan` : à réviser en tranche 1 par `/atelier:write-tests` ; FIX-20 AC-11 (`planProblems` vide pour un EPIC) reste vrai.
- Fixtures de plans d'EPIC sans tableau (`helpers.mjs`, `list-step.test.mjs`) : sans effet tant qu'aucun test n'y lance `check-plan`, à vérifier.
- Coût de `commit-docs` : index construit seulement si un fichier sort du dossier du chantier et des ADR ; `npm run measure:tests` si la suite ralentit.
- Tests d'architecture : vocabulaire (aucun terme du tableau en dur, « — » compris), identifiants, noms fixes ; `lib/epic-lots.mjs` n'importe pas `lib/cli/`.
- Entre les tranches 1 et 7, `check-plan` échoue sur les plans d'EPIC existants de la branche : sans conséquence, le plugin actif est celui de `main` (ADR 0008).
- Branches parallèles : deux enfants peuvent s'inscrire sans se voir, conflit à la fusion ; accepté par l'ADR 0030, documenté au site.
- Compagnon : plan lu côté compagnon, au moins un test `commit-docs` + plan en compagnon.
