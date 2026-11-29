# Décisions : REF-41 Identifiants du code en anglais

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-29 : REF malgré le changement des clés de `status --json`
- Contexte : `chantier` et `chantierSource` sont des clés de sortie de `atelier status --json` (`chantierSource` fixé par TEC-6 AC-6).
- Écarté : TEC, parce que ces clés sont une interface interne entre `bin/` et les skills, livrées dans la même version du plugin, sans consommateur tiers ; garder les clés françaises, parce que le test d'architecture devrait les tolérer.
- Conséquence : `skills/new/SKILL.md` suit dans le même commit ; `chantierSource` rejoint `OLD_NAMES`.

## 2026-11-29 : référence de comparaison cd97c5d
- Contexte : AC-3 compare le dépôt à la fin du chantier avec une référence fixe.
- Écarté : « `main` au moment de la comparaison », parce que `main` peut bouger.
- Conséquence : cd97c5d (merge-base avec `main` à l'ouverture, TEC-39 fusionné) ; à mettre à jour ici si `main` est refusionnée.
- Mise à jour (tranche 2) : la référence de l'AC-3 est b56b9bf, le commit d'outillage qui précède le renommage. Contre cd97c5d, les seuls écarts sont les ajouts de `line` et `start` à `readSource` (`test/helpers.mjs`), revus avec leurs tranches ; contre b56b9bf, le renommage pur ne donne aucun écart.

## 2026-11-29 : table globale, générée puis arbitrée
- Contexte : plusieurs noms anciens peuvent tomber sur un nom existant.
- Écarté : un nom par portée, parce que les choix sortiraient du script rejouable.
- Conséquence : un seul nom nouveau par identifiant ancien ; le script refuse un homonyme, l'arbitrage s'écrit dans `rename-table.json`.

## 2026-11-29 : tout en « TDD : non », analyseur au vert en tranche 1
- Contexte : le hook de fin lance `npm test` ; un test d'architecture rouge bloquerait chaque tour.
- Écarté : tranche 1 rouge sur le code actuel ; TDD pour le renommage, parce que les tests figés empêcheraient de renommer dans `test/`.
- Conséquence : l'assertion sur tout le dépôt (AC-2) arrive en tranche 2 avec le renommage.

## 2026-11-29 : version 0.11.1
- Contexte : la version se monte dans la dernière tranche.
- Écarté : 0.12.0, parce que rien ne change pour l'utilisateur.
- Conséquence : le site lit la version au build ; aucune autre page à modifier.

## 2026-11-29 : segments d'un identifiant
- Contexte : l'analyseur (tranche 1) doit dire quand un identifiant contient un mot visé.
- Écarté : recherche de sous-chaîne, parce qu'elle prendrait `preview`, `bilanguage` ou `mychantier` ; chiffres collés au mot, parce qu'un `chantier2` échapperait à la règle.
- Conséquence : frontières aux changements de casse (`aB`, `ABc`), aux chiffres, à `_` et `$` ; un segment compte s'il vaut le mot ou le mot + « s », sans casse. `mychantier` (sans frontière) n'est pas relevé : limite acceptée.

## 2026-11-29 : arbitrages de la table
- Contexte : `rename.mjs --generate` (tranche 2) applique les règles de segment ; trois noms demandent un choix.
- `chantiersDir` → clé entre guillemets `'chantiersDir'` : c'est l'ancienne clé de config que `identifiers-work-items.test.mjs` injecte exprès pour vérifier qu'elle est ignorée. Écarté : `workItemsDir` (la clé vivante, le test deviendrait faux), `legacyWorkItemsDir` (même défaut). Ses citations en commentaire restent : `compare.mjs --comments` ne la compte pas comme identifiant ancien.
- `revuePath` → `reviewPath`, `revueUncommitted` → `reviewUncommitted` : ils désignent le fichier `review.md`, pas son texte. Écarté : `reviewTextPath`, `reviewTextUncommitted` (règle mécanique, sens faux).

## 2026-11-29 : outillage du renommage
- Les scripts lisent le source par `readSource`, qui gagne `start` (offset du jeton) en plus de `line`.
- Commentaires : le script ne remplace que les mots entiers égaux à un identifiant ancien de plusieurs segments ; le mot nu « chantier » se traite à la main en tranche 3.
- `bin/atelier` : le shebang est neutralisé à longueur égale pendant la lecture, puis gardé à l'écriture.
- La tranche 2 compte trois commits (outillage, renommage pur, ajouts) au lieu d'un : le commit d'outillage sert de référence à `compare.mjs` pour le renommage pur.

## 2026-11-29 : commits de la preuve de l'AC-3 (amendement RB1)
- Contexte : AC-3 amendé en deux comparaisons à 0 écart.
- Renommage pur : `node compare.mjs b56b9bf e082ba3 --test-names` (avant / après).
- Fin de la tranche 2 : 0e6b174 ; en fin de chantier, `node compare.mjs 0e6b174 <fin> --no-table --test-names`.
- Remplace les références cd97c5d et « b56b9bf contre l'arbre courant » des entrées précédentes. Écarté : exclure de la comparaison les fichiers que touchent AC-2 et AC-4, parce que la tranche 3 y retouche des commentaires sans garde.
- Limite : la liste des fichiers comparés est celle de la référence ; la tranche 3 n'ajoute aucun `.mjs`.
- Fusion de `main` avant la clôture (non prévue) : rejouer `rename.mjs` dans le commit de fusion, le noter ici comme nouvelle fin de tranche 2, et prouver le renommage du code venu de `main` par une comparaison à part (son commit de `main` avant / le commit de fusion) ou le relire en revue (RD8).

## 2026-11-29 : commentaires (tranche 3)
- « chantier » → « work item », « revue » → « review », etc. ; le terme français reste quand il cite une valeur ou un texte, entre « », backticks ou guillemets simples (`'chantier'`).
- `chantierSource` n'est pas ajouté au commentaire de tête de `architecture-old-names.test.mjs` (demandé par RD4) : AC-5 interdit qu'un commentaire cite un identifiant ancien de la table ; `OLD_NAMES` le porte déjà dans le code. Écarté : excuser ce nom dans `compare.mjs --comments`, parce qu'une exception de plus affaiblit l'AC-5 pour un gain nul.
- `chantiersDir` et `docs(chantiers)` restent cités entre backticks dans ce commentaire : ce sont les anciens noms que le test refuse.
