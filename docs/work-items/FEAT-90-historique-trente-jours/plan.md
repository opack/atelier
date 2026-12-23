# Plan : FEAT-90 Historique des chantiers sur 30 jours

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Le graphe des commits est lu une fois par dépôt, puis tout se calcule en mémoire, dans des fonctions pures. L'auteur, le sujet et le message ne sont lus que pour les commits de la fenêtre : les lire sur tout l'historique dépasserait la limite de `gitRaw` sur un gros dépôt.

Lectures, en nombre constant (`lib/cli/history.mjs`) :
- graphe : `git log --topo-order --branches --remotes HEAD --` (hash, parents, date de commit) ;
- détails des commits de la fenêtre : `git log --no-walk --stdin` (`--since-as-filter` est exclu : git 2.37, atelier demande 2.36) ;
- documents, dans le seul dépôt qui les porte : `git log --full-history --diff-merges=first-parent --root --raw --no-renames … -- <workItemsDir>`, relu par `parseHistory`, puis un `cat-file --batch` ;
- fusions : la recherche de FEAT-100, réutilisée.

« Premier commit qui porte la décision » : le graphe est parcouru des parents vers les enfants en propageant les marques (chantier × nature). Un commit est candidat s'il introduit la marque sans l'hériter ; entre candidats, date de commit puis hash. Le même parcours dit quelles branches contiennent un débrayage. Pour les signatures et les verdicts, seules les versions des chantiers dont un document a changé dans la fenêtre sont lues ; pas pour les fusions, un commit de fusion récent pouvant apporter une clôture ancienne.

Contrat : `history` = `{ since, until, incomplete, mergesUnavailable, unattachedCount, workItems, unattachedBypasses }` ; chantier `{ id, decisions, bypasses, commits }` ; commit `{ repository, hash (complet), committedAt, author, subject }` ; décision `{ kind: signature | verdict | merge | closure, date, dateFromCommit, signedBy? | verdict?, commit }` ; débrayage `{ commit, reasons }`. La page prend le titre du chantier dans `workItems`.


## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `lib/history.mjs` (nouveau) : fenêtre, rattachement, assemblage ; `lib/history-decisions.mjs` (nouveau) : premier commit d'une décision ; les débrayages restent dans `lib/history.mjs`. 400 lignes au plus par module.
- `lib/cli/history.mjs` (nouveau) : lectures git.
- `lib/conventions.mjs` : `subjectPattern` retient le premier identifiant d'un sujet qui contient deux fois le motif (OD4).
- `lib/overview.mjs` : une ligne d'assemblage, avec une valeur par défaut (des tests appellent `overviewModel` sans historique).
- `lib/vocabulary.mjs` : `report.verdict`, `report.date`. `lib/write-guard.mjs` : `BYPASS_TRAILER`, repris par `lib/cli/write-guard.mjs` et `lib/history.mjs`.
- `lib/cli/relations.mjs` : hash de la pointe de chaque branche, lu dans le `for-each-ref` de l'index (`%(objectname)`) ; `readProjectRefs`, branches et refs symboliques du dépôt du projet.
- `lib/cli/problems.mjs` : `referenceFromRefs` exportée ; en compagnon, les branches du projet lues une seule fois, partagées avec l'historique.
- `lib/cli/common.mjs` : `gitRaw` accepte une entrée standard (`input`).
- `lib/cli/overview.mjs` : `generatedAt` calculé une fois, avant les lectures.
- `lib/cli/merge-commit.mjs` : variante à hash complets extraite ; `mergeCommits` l'enveloppe, `atelier branches` ne change pas.
- `lib/overview-page-history.mjs` (nouveau) : rendu, échappement, `utcDate` et texte des codes d'indisponibilité reçus en paramètres (pas de cycle) ; `lib/overview-page.mjs` : une dizaine de lignes au plus, section entre « Incohérences » et « Relations ».
- `types/overview.d.ts` : type de la section (aucun nom en `Warning`, sauf un avertissement).
- `skills/overview/SKILL.md`, `site/reference/commandes.md`, `site/reference/limites.md` ; quelques mots dans `site/reference/configuration.md`, `site/guide/demarrage-rapide.md` et `site/fondations/chantier.md`.
- Tests existants de chantiers clos à adapter : `overview-command.test.mjs` (`TOP_LEVEL_KEYS` gagne `history`) ; `helpers-overview-page.mjs` (`modelOf` gagne `history`) ; `overview-page-problems.test.mjs` (FEAT-89 AC-21 : la liste ordonnée des sections gagne « Historique ») ; `overview-follow-ups.test.mjs` (FEAT-88 AC-1 : la liste ordonnée des clés du modèle gagne `history`, entre `problems` et `unavailable`) ; `overview-follow-ups-command.test.mjs` (FEAT-88 AC-10) : la borne « au plus un appel git de plus que `list --ready` » ne peut plus tenir, elle seule est remplacée, les deux autres restent.


## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non
Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) se termine par « — sans livrable de code » (forcément « TDD : non ») :
2. <tranche> — AC couverts : AC-3 — TDD : non — sans livrable de code -->
1. Contrat, fenêtre et commits rattachés : toutes les clés et leurs types sont posés, décisions et débrayages restent vides, la lecture est écrite pour une liste de dépôts ; `commitFormat` invalide signalé — AC couverts : AC-1, AC-2, AC-3, AC-10, AC-12 — TDD : oui
2. Signatures et verdicts, clone superficiel, chantiers inconnus écartés, décisions montrées même avec un `commitFormat` `null` ou sans `<ID>` (à relire ligne à ligne) — AC couverts : AC-4, AC-6, AC-8, AC-9, AC-10, AC-13 — TDD : oui
3. Fusions et indisponibilité sans branche de référence (à relire ligne à ligne) — AC couverts : AC-5, AC-7, AC-13, AC-14 — TDD : oui
4. Débrayages : constante unique, lignes du message, rattachement en quatre étapes ; test d'un commit de fusion qui livre plusieurs chantiers (OD5) — AC couverts : AC-7, AC-11 — TDD : oui
5. Compagnon (clôture, deux dépôts, débrayages du dépôt du projet) et coût git constant — AC couverts : AC-15, AC-18 — TDD : oui
6. Page : section « Historique », échappement, mentions d'historique incomplet et de fusions non disponibles (à relire ligne à ligne) — AC couverts : AC-12, AC-13, AC-14, AC-16, AC-17 — TDD : oui
7. Skill et site : Commandes et Limites (adresse de forme inhabituelle affichée telle quelle, débrayage d’un squash local au message indenté et débrayage attribué à tort dans un clone superficiel compris), vérifiés par la revue et `npm run build` dans `site/` — AC couverts : AC-19 — TDD : non


## Risques et points d'attention
<!-- - risque : parade -->
- Premier commit faux, qui se voit mal : tests d'une fusion par commit de fusion dont la clôture est hors fenêtre, d'un squash avec et sans branche d'origine, d'un descendant daté avant son ancêtre, d'une spec signée à la limite puis amendée.
- Limite d'un clone superficiel : garder la règle de `findMergeCommits` (dépôt superficiel et commit sans parent), même si une vraie racine est alors écartée.
- Échappement : le texte vient de branches poussées par n'importe qui ; `escapeHtml` et `embedJson`, avec les textes piégés d'`overview-escape.test.mjs`.
- Adresses : le nom d'auteur est nettoyé dans le modèle, pas dans la page ; un sujet de commit reste tel qu'écrit.
- Volume : `cat-file` groupé plafonné à 256 Mo, une erreur ferait échouer toute la commande ; durée d'`atelier overview --json` avant et après, sur ce dépôt, notée au bilan (SD10).
- Même seconde après un rebase : départager par l'ordre topologique, sinon l'ordre dans un bloc change d'une fois à l'autre.
- Dépôt du projet sans commit (compagnon) : `git log HEAD` échoue ; rendre un historique vide.
- Une fois « Verdict » dans `VOCABULARY`, la chaîne exacte est refusée ailleurs dans `lib/`, textes de la page compris.
- Tranche 1 trop longue à relire (plus de 15 minutes) : revoir le découpage avec l'utilisateur pour en sortir l'AC-10.
- Les tests de la tranche 1 ne figent pas le nombre de commits non rattachés pour des commits qui deviendront des décisions.
- Version mineure avant la fusion sur `main`.

