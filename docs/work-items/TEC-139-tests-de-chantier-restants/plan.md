# Plan : TEC-139 Retirer les tests de chantier ajoutés après TEC-80

## Approche
Suivre le tableau du §3 de la spec, dans `plugins/atelier/test/` seulement, avec les règles de TEC-80 : un test réduit garde son étiquette `[<ID> AC-x]` d'origine ; chaque retrait note le test qui garde la moitié positive ; le recensement se fait à la main, jamais par un test d'absence.
La liste des tests touchés (test, catégorie, moitié positive), le recensement de l'AC-3 et les cas douteux sont tenus dans `decisions.md` ; le bilan les reprend.
Chaque test réduit ou réécrit est mis en échec une fois à la main (déclaration retirée du template, étape 4 retirée de la skill…), sans rien commiter, et l'essai est noté au journal.

Points d'écriture :
- `docs-adr` : importer `ADR_CREATION_RECIPE` (`lib/adr.mjs`), en extraire par une seule expression la skill, le §, l'étape et la commande, puis chercher cette étape et cette commande dans la skill. Rien de recopié en dur ; message clair si la constante change de forme.
- `docs-slices-no-code` : suivre `docs-follow-ups.test.mjs`. `noCodeSlices` ignore les commentaires HTML : extraire le corps du commentaire de la section, garder les lignes numérotées, les remettre sous `## ${VOCABULARY.slices}` et attendre `[2]` (l'entrée 1 sert de témoin). Pour `skills/plan/SKILL.md` et `agents/planner.md` : `includes(VOCABULARY.plan.noCode)`.
- `problems-command`, `ready-git` : `assert.equal(result.stderr, '')` à la place des deux `doesNotMatch` ; retirer `FORMER_WARNING` et la fin de l'en-tête qui en parle ; garder `POINTER`, encore utilisé.
- `conventions` : garder le seul cas `inconnue` ; `deepEqual(cited, ['branch', 'commit'])` est l'invariant positif.
- `companion-tree-places` : retirer `/arbre/` ; `/un dossier qui le contient/` distingue déjà ce message de l'autre.

Noms des tests (étiquettes inchangées) :

| Fichier | Nouveau nom |
|---|---|
| `companion-tree-places` | refuse le projet lui-même et un dossier qui le contient, avec un message qui demande un dépôt distinct du projet |
| `problems-command` | list --json, --ready, --ready --json, --problems et --problems --json avec un doublon : rien sur la sortie d'erreur |
| `problems-command` | « schemaVersion vaut toujours 1 » devient « vaut 1 » |
| `ready-git` | deux dossiers du même identifiant dans l'arbre courant : --ready n'écrit rien sur la sortie d'erreur |
| `integration-base-options` | sans --json : refusé, code 1, l'usage nomme --json |
| `pointer-companion-fetch` | X absent du compagnon : aucune récupération, ni du compagnon ni du projet, et un refus qui dit X absent du compagnon |
| `pointer-move-fetch` (déplacement remède) | sans remote : aucune récupération, le déplacement remède a lieu, sans avertissement |
| `pointer-move-fetch` (création de t) | sans remote : aucune récupération, t est créée depuis la branche officielle |
| `pointer` | actif par le repli, status l'indique « (par `branch:`) » ; actif par le pointeur, non |

Noms des `describe` :

| Fichier | Nouveau nom |
|---|---|
| `title-command` | title: implemented slice of a child of an EPIC, invalid format without an active work item |
| `remote-git` | base and new-tests: no remote chosen, or a remote without <R>/HEAD |
| `remote-command` | atelier remote: no remote chosen, a followed remote that is gone, a usable companion remote |
| `repo-state` | atelier repo-state: companion configuration only in the index, several companions |
| `review-measures` | atelier review-measures: binary files, merges made in a child, base without a common ancestor (retirer aussi le commentaire « Slice 5, reopening… » au-dessus) |
| `merge-commit` | content of a branch that removes a submodule or adds a file name outside UTF-8 |

## Fichiers et couches touchés
- Supprimé : `docs-test-labels.test.mjs`.
- Réduits : `docs-slices-no-code`, `docs-adr`, `docs`, `companion-tree-places`, `problems-command`, `ready-git`, `pointer`, `conventions` (`.test.mjs`).
- Renommages seuls : `integration-base-options`, `pointer-companion-fetch`, `pointer-move-fetch`, `title-command`, `remote-git`, `remote-command`, `repo-state`, `review-measures`, `merge-commit` (`.test.mjs`).
- `decisions.md` du chantier : liste, recensement, cas douteux.

## Tranches
1. Tests de chantier retirés, réduits ou renommés, puis recensement de toute la suite — AC couverts : AC-1, AC-2, AC-3, AC-4 — TDD : non

## Preuves ponctuelles
Aucune.

## Risques et points d'attention
- Contrat perdu en silence (AC-2) : `docs-adr` et `docs-slices-no-code` se relisent ligne à ligne. Moitiés positives repérées : `slices-no-code.test.mjs` (déclaration), `docs-contracts.test.mjs` (commandes citées), `architecture-adr.test.mjs` (recette dans les messages de la CLI).
- Branches ouvertes : refaire la vérification au début du build ; l'exception ne vaut que pour `docs.test.mjs` et FEAT-62.
- Sortie d'erreur vide exigée sous `--ready` et `--problems` : un avertissement futur fera échouer ces tests, c'est voulu (SD5).
- EPIC-131 : son lot 3 cite `docs-test-labels.test.mjs` ; fusionner TEC-139 avant lui lève ce point.
