# Décisions : FEAT-47 Conventions de branche et de commit déclarées

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-01 : les skills appellent `atelier conventions` au lieu de substituer les variables
- Contexte : conception ; la construction d'un nom ou d'un sujet doit être testée et réutilisable au lot 3.
- Écarté : substitution par l'agent à partir de `status --json`, parce qu'elle n'est pas testable et que les erreurs (variable oubliée, casse de `<type>`) ne se verraient qu'à `check-commits`, jamais pour la branche.
- Conséquence : un domaine `conventions` côté pur et côté CLI ; les skills (tranche 5) ne recopient aucun format.

## 2026-12-01 : une tranche par fil
- Contexte : choix de Didier de mener chaque tranche dans un fil dédié, ce fil pilotant le chantier.
- Écarté : tout mener dans un seul fil, parce que le contexte s'alourdit d'une tranche à l'autre.
- Conséquence : tranches strictement séquentielles sur la branche ; chaque fil pousse et prévient le fil de pilotage avant l'ouverture du suivant.

## 2026-12-01 : tranche 1, valeurs par défaut des conventions dans `DEFAULT_CONFIG`
- Contexte : implémentation de la tranche 1 ; `loadConfig` fusionne déjà `{ ...DEFAULT_CONFIG, ...userConfig }` (clé absente : valeur par défaut, clé à `null` : `null`).
- Écarté : une résolution propre au domaine `conventions`, parce qu'elle dupliquerait ce mécanisme.
- Conséquence : `FIXED_NAMES` porte `commitPrefix` (`docs`) et `commitScope` (`work-items`) ; une ligne du test TEC-39 AC-4 (`architecture-names`) a été modifiée en conséquence, avec l'accord de Didier.

## 2026-12-01 : volet `check-commits` d'AC-3 testé en tranche 2
- Contexte : AC-3 cite `atelier conventions` et `atelier check-commits`, qui n'arrive qu'en tranche 2.
- Écarté : un test d'une commande hors tranche dès la tranche 1.
- Conséquence : la tranche 2 ajoute le test d'un modèle refusé par `check-commits`, étiqueté AC-3.

## 2026-12-01 : points de surapprentissage de la tranche 1
- OD1 (règles de forme appliquées au nom entier, pas à chaque segment ; `-` en tête admis) : écarté, cas rare et `git checkout -b` refuse alors le nom avec une erreur claire.
- OD2 (le test du `$` ne couvre pas `$&` ni `$'`) : écarté, le code passe par une fonction de remplacement ; seule une réécriture maladroite et une description avec `$&` le casseraient.
- OD3 (le test du modèle refusé dans `status --json` ne vérifie que le nom de la clé) : écarté, `status` et `conventions` partagent la même fonction et le message complet est vérifié côté `conventions` (AC-3).
- OD4 (erreur et modèle dans le même champ de `status --json`) : forme de la spec gardée ; à vérifier en tranche 5 : aucun skill ne lit ce champ comme un modèle.
- OD5 (`conventionsSummary`, simple relais) : corrigé.

## 2026-12-01 : tranche 2, lecture des commits de `check-commits`
- Contexte : implémentation de `atelier check-commits`.
- Écarté : réutiliser `codeFilesSince`, parce qu'elle lit des fichiers et non des sujets ; `refsToExclude` (`lib/cli/slices.mjs`) est exportée pour garder la même règle d'exclusion des références de la base.
- Écarté : l'index des chantiers de toutes les branches pour les identifiants acceptés, parce que les chantiers qui déclarent la branche courante sont dans l'arbre courant ; `readSpecHeaders` suffit.
- Conséquence : RD1 n'est contrôlé que dans `commitFormat`, la liste blanche de `branchFormat` couvrant déjà `<` et `>`.

## 2026-12-01 : points de surapprentissage de la tranche 2
- OD6 (le test d'AC-8 ne distingue pas `--first-parent` de l'exclusion de `main`, ni ne vérifie l'absence des commits conformes dans la liste) : écarté, le code fait les deux et une régression serait bruyante (commits signalés à tort) ; dette de tests si l'on retouche `check-commits`.
- OD7 (chemin de la spec recalculé à la main) : corrigé, `toProjectRelativePath`.

## 2026-12-01 : commits de fermeture de suite de FEAT-45 et `check-commits`
- Contexte : FEAT-45 introduit des commits au nom d'un autre chantier (`[FIX-22] close FIX-22/F1`), dispensés dans review, close et le relecteur ; `check-commits` les signalerait, FIX-22 ne déclarant pas la branche.
- Conséquence : celui des deux chantiers qui fusionne en second branche la dispense dans `commandCheckCommits` (`lib/cli/conventions.mjs`), en filtrant la liste des commits non conformes par la même fonction pure que review et close, plutôt qu'en élargissant les identifiants acceptés (qui rendrait conforme tout commit de FIX-22).

## 2026-12-01 : tranche 3, lecture des identifiants selon `commitFormat`
- `<ID>` est lu comme `[A-Za-z]+-\d+` puis le type est contrôlé contre les types d'atelier (casse ignorée) ; écarté : le drapeau `i` sur toute l'expression, qui aurait relâché la casse du texte littéral du modèle.
- `subjectIdentifier` et `reservesIdentifier` vivent dans `lib/conventions.mjs`, qui importe `identifiers.mjs` (pas l'inverse, aucun cycle).
- `reserves-id` juge un sujet échantillon construit selon le format, avec les fonctions mêmes de `next-id` ; un modèle sans `<ID>` ne réserve donc rien.
- `next-id` sort en erreur (code 1) sur un `commitFormat` refusé, comme les autres commandes qui utilisent les conventions (spec, « Déclarer »).
- Doublon du message « branche par défaut inconnue » (RD7) laissé : les deux messages diffèrent et aucun message partagé n'existe.

## 2026-12-01 : points de surapprentissage de la tranche 3
- OD8 (`docs` et `work-items` en dur dans `reservesIdentifier`) : corrigé, `FIXED_NAMES`.
- OD9 (le test d'architecture ne détecte pas `docs` ou `work-items` seuls) : écarté ici, test figé hors périmètre ; idée de petit TEC (égalité stricte des chaînes).
- OD10 (la réponse de `reserves-id` ne dit pas quelle source réserve) : écarté, confort ; le skill ne lit que le premier mot.
- OD11 (`reserves-id` ne valide pas l'identifiant reçu) : écarté, `/atelier:new` lui passe toujours la sortie de `next-id`.
- OD12 (cas sans test : `Revert`/`fixup!` pour `next-id`, modèle refusé pour `reserves-id`) : écarté, code juste et échec bruyant.

## 2026-12-02 : tranche 4, section Process rendue et indication de `set-reviewed`
- `renderProcessSection` (`lib/docs.mjs`) rend le template à partir de `workItemsDir`, `branchFormat` et `commitFormat` ; `template process` et `check-process` s'en servent, et `checkProcessProblems` ne remplace plus rien lui-même (OD15).
- Un format égal à la valeur par défaut compte comme non déclaré : `loadConfig` fusionne `DEFAULT_CONFIG`, la CLI ne distingue pas une clé absente d'une clé égale à la valeur par défaut. Écarté : lire le JSON brut, plus lourd et sans effet visible.
- Titre de PR rendu : le sujet construit selon le format déclaré, `<prefix>`, `<scope>` et `<ID>` laissés en variables, `<titre>` pour description ; le titre seul avec `null`.
- `set-reviewed` et `check-process` valident les conventions avant toute écriture (code 1, clé nommée) : tests étiquetés AC-3 ajoutés dans cette tranche, comme le volet `check-commits` en tranche 2.

## 2026-12-02 : points de surapprentissage de la tranche 4
- OD13 (ligne de branche « au choix » qui parlait encore de « convention recommandée ») : corrigé.
- OD14 (formulations du cas `null` hors de `VOCABULARY`, refusées par le test figé de REF-34) : tests rouverts pour ajouter la clé `process`, formulations déplacées dans `VOCABULARY`.
- OD15 (paramètre `workItemsDir` mort dans `checkProcessProblems`) : corrigé.
- OD16 (`/atelier:init` demande encore de remplacer `docs/work-items` à la main, ce que le rendu fait déjà) : reporté en tranche 5.
- OD17 (valeur du titre de PR rendu non vérifiée) : assertions ajoutées pendant la même réouverture.

## 2026-12-02 : `template process` valide aussi les conventions (RD10)
- `atelier template process` rend la section avec les conventions déclarées : il sort en erreur (code 1, clé nommée) sur un modèle refusé, par la même fonction que `check-process`. La liste des commandes qui valident (spec, « Déclarer ») s'étend donc à `template process` ; la tranche 5 le documente.

## 2026-12-02 : tranche 5, dispense des commits de fermeture de suite dans `check-commits`
- Contexte : fusion de main (FEAT-45, FIX-48) en début de tranche ; review et close s'appuient désormais sur `check-commits` (AC-15), la dispense écrite par FEAT-45 dans leurs consignes doit donc passer dans la commande. Spec amendée (AC-18), avec l'accord de Didier.
- Pure : `closesFollowUp` (`lib/conventions.mjs`) reconnaît le sujet construit selon le format avec le prefix et le scope des documents (`FIXED_NAMES`), l'identifiant lu à la place de `<ID>` et `close <ce même ID>/F<n>` ; `commandCheckCommits` filtre la liste des non conformes. Écarté : élargir les identifiants acceptés, qui rendrait conforme tout commit de l'autre chantier.
- La tranche est « TDD : non » : le test AC-18 s'ajoute avec le code, dans `conventions-commits.test.mjs`, sans toucher aux lignes des tranches précédentes. La dispense est retirée des consignes de review, close et du reviewer.

## 2026-12-02 : tranche 5, textes des skills, du reviewer et du site
- Les skills ne composent plus aucun sujet : un encart « Sujets de commit » en tête de chaque skill qui commite (`new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`) donne la forme `atelier conventions commit … | git commit -F -` (sujet passé par l'entrée standard, sans interprétation par le shell ; une erreur de la commande laisse le message vide et git n'enregistre rien). Les étapes ne donnent plus que la description (`spec draft`, `sign spec`…). Écarté : `git commit -m "$(atelier conventions commit …)"`, qui repasse par le shell.
- OD4 vérifié : aucun skill ne lit `conventions.branch` ou `conventions.commit` comme un modèle à substituer. `new` lit seulement si une convention de branche existe (`null` ou non) et s'arrête sur tout autre texte (modèle refusé) ; `close` compare `conventions.commit` à la valeur par défaut pour le titre de PR, et sinon passe par `atelier conventions commit`, qui échoue sur un modèle refusé.
- OD16 et RD12 : `/atelier:init` copie la section rendue telle quelle, et une ligne de branche ou de commits signalée par `check-process` remplace l'ancienne. RD10 : la liste des commandes qui valident les conventions (site, configuration) inclut `template process`.
- Version 0.18.0 : main est en 0.16.1 et FEAT-49 prend 0.17.0 ; à revérifier avant la PR.

## 2026-12-02 : test FEAT-21 AC-11 réécrit
- Contexte : il exigeait dans review et close la règle « chaque commit porte [<ID>] » comptée en `--first-parent` depuis `baseBranch`, que la spec (AC-15) remplace par `atelier check-commits`.
- Conséquence, avec l'accord de Didier : le test exige l'appel à `atelier check-commits` ; la lecture en premier parent depuis la base est testée par AC-8.
