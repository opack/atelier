# Bilan : FIX-142 /atelier:overview récupère le remote avant d'écrire la page

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4, 7 et 8 suffisent, plus la cause réelle. -->

## 1. Résumé
<!-- 3 lignes : ce qui a été fait, pour qui, état final. -->
`atelier overview` récupère le remote avant de lire les refs, dans ses trois modes. Dans un clone neuf, la page montre donc les chantiers menés sur leur propre branche.
Si la récupération n'aboutit pas, la page est écrite quand même et son en-tête dit qu'elle est peut-être incomplète.

**Cause réelle** : la cause probable de la spec est confirmée. Ni la skill ni la commande ne récupéraient le remote ; l'index se lisait dans les seules refs connues du clone.

**Même schéma ailleurs** : `/atelier:list` et `/atelier:follow-ups` récupèrent le remote par leur skill ; `atelier list` et `atelier follow-ups` lancées seules lisent les refs connues. `/atelier:new` cherche les EPIC à branche d'intégration avant tout fetch (F1).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : chantier présent seulement sur le remote, trois modes | tenu | `overview-fetch.test.mjs` |
| AC-2 : remote injoignable ou sans choix possible, page écrite avec avertissement | tenu | `overview-fetch.test.mjs`, `overview-page.test.mjs` |
| AC-3 : `--json` valide, issue en code, cause sur la sortie d'erreur | tenu | `overview-fetch.test.mjs`, `overview-contract.test.mjs` |
| AC-4 : aucun avertissement sans remote ou après une récupération réussie | tenu | `overview-fetch.test.mjs`, `overview-page.test.mjs` |
| AC-5 : aucune ref distante supprimée | tenu | `overview-fetch.test.mjs` |
| AC-6 : en compagnon, seul le remote du projet est récupéré | tenu | `overview-fetch.test.mjs` |

Écart : la spec n'annonçait la mise à jour que d'un test figé (FEAT-87 AC-1) ; celui de FEAT-88 AC-1, qui fixe l'ordre des clés, a aussi reçu `fetch`, sur décision de l'utilisateur.

<!-- Écarts par rapport à la spec, et pourquoi. -->
<!-- Chantier qui a eu une preuve ponctuelle (rien à écrire sinon) : une ligne par preuve retirée, d'après la trace de decisions.md : `fichier › nom`, ce qu'elle prouvait, commit où elle figurait, résultat du dernier lancement. Puis la PR qui garde ce commit (`PR : <lien>` ; en compagnon, la ligne `PR du client` sous le titre) ; sans PR, écrire « pas de PR à la clôture » : rien ne garantit que le commit survive. -->

## 3. Choix techniques
<!-- Les choix propres au chantier, une ligne chacun. Une décision de portée projet n'est pas écrite ici : renvoie à son ADR par son numéro (« ADR NNNN : titre »). -->
- Récupération dans la CLI, pas dans la skill : la page ne montre que ce que porte le modèle (ADR 0024).
- Sans élagage : les refs distantes servent de preuve à `/atelier:branches` (ADR 0029).
- `fetchRemote` et `fetchWarning`, déjà utilisées par `use` et `move`, sont reprises telles quelles.
- La clé `fetch: { outcome }` est un ajout : `schemaVersion` reste à 1.

## 4. Éléments de code principaux
<!-- Points d'entrée, modules / composants / fonctions créés ou modifiés, avec leur rôle. Ce qu'un nouveau venu doit lire en premier. -->
- `lib/cli/overview.mjs`, `commandOverview` : récupération avant `generatedAt` et toute lecture de ref.
- `lib/overview.mjs`, `overviewModel` : clé `fetch`, entre `referenceBranch` et `workItems`.
- `lib/overview-page.mjs`, `header` : avertissement pour `failed`, `timeout` et `remote-unchosen`.
- `types/overview.d.ts` : les cinq codes du contrat.
- `test/overview-fetch.test.mjs` : le comportement de bout en bout.

## 5. Pistes écartées
<!-- Ce qui a été envisagé ou essayé puis abandonné, et pourquoi. -->
- Récupération par la skill, comme `/atelier:list` : l'échec n'aurait pas atteint la page.
- Récupération pour `--open` seul : `--json` et `--html` seraient restés en retard.
- Un ADR : la règle ne concerne qu'une commande.

## 6. Dette assumée
<!-- Limites et raccourcis acceptés : rien à faire. Le ménage ponctuel (branche à supprimer) se fait avant la clôture et la montée de version est faite par la clôture elle-même : ni dette ni suite. -->
- `--json` et `--html` dépendent du réseau (60 s d'attente au plus), y compris pour la future publication (lot 8 d'EPIC-73).
- Une branche supprimée du remote reste visible tant que le clone n'est pas élagué ; un clone `--single-branch` reste incomplet sans avertissement.
- `overview-page.mjs` compte 397 lignes, sous le seuil de 400 : le prochain ajout demandera une scission.
- Avec plusieurs remotes sans choix possible, la sortie d'erreur les nomme deux fois.

## 7. Suites
<!-- Travail ou vérification à faire plus tard : une puce `- F1 : …` par suite, numérotées F1, F2… sans trou. « Aucune. » s'il n'y en a pas.
- F1 : description de la suite.
- F2 : une suite déjà traitée.
  - faite le AAAA-MM-JJ : par quoi (chantier, commit).
- F3 : une suite écartée.
  - écartée le AAAA-MM-JJ : pourquoi.
Une suite se ferme par un sous-élément `faite le` ou `écartée le`, ou automatiquement quand un chantier done déclare `rel_origin: <ID>/Fn`. Après la clôture, une suite n'est ni renumérotée ni supprimée : on la ferme depuis `/atelier:follow-ups`, par un sous-élément daté, dans un commit de documents au nom du chantier d'origine, description `close <ID>/Fn` (`docs(work-items): [<ID>] close <ID>/Fn` avec la convention par défaut), sur la branche où l'on travaille. -->
- F1 : `/atelier:new` cherche les EPIC à branche d'intégration (`atelier base --json --no-parent`) avant tout `git fetch` : dans un clone neuf, un tel EPIC est manqué et le chantier part de la branche par défaut. Récupérer le remote avant cette recherche.

## 8. Verdict de revue
<!-- Repris de review.md : revues de tranche et du chantier, puis un point par identifiant (RB1, RD1…) avec son traitement final, exceptions acceptées comprises. -->
| Point | Traitement |
|---|---|
| Aucun | |

Revue 1 (chantier, commit 493426c) : aucun point bloquant ni à discuter.


- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-24
