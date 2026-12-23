# Bilan : FEAT-125 Réserver identifiants et numéros d'ADR par une branche registre

## 1. Résumé
Les numéros de chantier et d'ADR se réservent désormais par un commit sur une branche registre `atelier` du remote (compteurs `last-work-item-id` et `last-adr-id`), poussé sans force par `atelier reserve` et `atelier adr new` ; deux clones ne peuvent plus prendre le même numéro en ligne. Un numéro donné hors ligne est noté en attente dans le clone et rattrapé à la poussée suivante, ou signalé en collision.
Pour tout projet atelier, mode compagnon compris. État final : 27 AC tenus, 6 tranches revues, revue du chantier à jour ; rupture livrée en 0.43.0. Remplace FEAT-124.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : amorçage par un commit racine au plus grand numéro connu | tenu | `registry-bootstrap.test.mjs` |
| AC-2 : réservation en ligne, commit `reserve <ID> · <titre>` | tenu | `registry-reserve.test.mjs` |
| AC-3 : course entre deux clones, le second recommence | tenu | `registry-reserve.test.mjs` |
| AC-4 : arrêt après cinq refus | tenu | `registry-offline.test.mjs`, `registry-reasons.test.mjs` |
| AC-5 : remote injoignable, numéro noté en attente, code 3 | tenu | `registry-offline.test.mjs`, `registry-reasons.test.mjs` |
| AC-6 : `adr new` réserve par le registre | tenu | `registry-adr.test.mjs` |
| AC-7 : `reserve --check <ID>` | tenu | `registry-check.test.mjs`, `registry-check-offline.test.mjs` |
| AC-8 : registre du compagnon | tenu | `registry-companion.test.mjs` |
| AC-9 : push `--no-verify`, ni force ni suppression | tenu | `registry-reserve.test.mjs` |
| AC-10 : `next-id` sans réseau, et sans aucun remote | tenu | `registry-offline.test.mjs`, `registry-reasons.test.mjs`, `registry-adr.test.mjs` |
| AC-11 : `conventions reserves-id` retiré | tenu | `conventions.test.mjs` |
| AC-12 : skill `new` réécrite | tenu, vérifié par revue | revue tranche 6 (RD16, RD17) |
| AC-13 : recette de création d'un ADR | tenu | `architecture-adr.test.mjs` |
| AC-14 : site décrivant le registre | tenu, vérifié par revue | revues 1 à 3 du chantier |
| AC-15 : registre non conforme refusé strictement | tenu | `registry.test.mjs`, `registry-reserve.test.mjs`, `registry-reasons.test.mjs` |
| AC-16 : type inconnu, titre vide ou sur plusieurs lignes : code 1 | tenu | `registry-reserve.test.mjs`, `registry-adr.test.mjs` |
| AC-17 : classement des sorties `--porcelain` du push | tenu | `registry.test.mjs`, `registry-reasons.test.mjs` |
| AC-18 : rattrapage des numéros en attente | tenu | `registry-catch-up.test.mjs`, `registry-catch-up-plan.test.mjs` |
| AC-19 : collision signalée, code 5 | tenu | `registry-catch-up*.test.mjs`, `registry.test.mjs`, `registry-reasons.test.mjs` |
| AC-20 : même identifiant et même titre : rattrapé | tenu | `registry-catch-up-same-id.test.mjs`, `registry-adr.test.mjs`, `registry-reasons.test.mjs` |
| AC-21 : fichier en attente illisible, en ligne | tenu | `registry-catch-up.test.mjs` |
| AC-22 : fichier en attente partagé entre worktrees | tenu | `registry-catch-up.test.mjs` |
| AC-23 : amorçage avec un numéro en attente | tenu | `registry-bootstrap.test.mjs` |
| AC-24 : numéro sous le compteur sans commit `reserve` : collision | tenu | `registry-catch-up.test.mjs`, `registry-catch-up-plan.test.mjs` |
| AC-25 : ADR en attente pris sous un autre titre | tenu | `registry-adr.test.mjs` |
| AC-26 : fichier en attente illisible, hors ligne | tenu | `registry-offline.test.mjs`, `registry-catch-up.test.mjs`, `registry-reasons.test.mjs`, `registry-usage.test.mjs` |
| AC-27 : même identifiant sous un autre titre : collision | tenu | `registry-catch-up-same-id.test.mjs`, `registry-catch-up-plan.test.mjs` |

Écarts :
- Spec amendée deux fois : AC-10 sans aucun remote, aligné sur l'ADR 0055 (revue de la tranche 2, RB1) ; identité d'un numéro au rattrapage, identifiant et titre (tranche 5, AC-20 précisé et AC-27 ajouté).
- `workItemFolders` lit les dossiers des branches plutôt que l'index des chantiers que nomme la spec (RD11, écart consigné).
- Site : la protection de la branche `atelier` est aussi décrite dans « Initialiser un projet », et les notes de rupture vont sur une page dédiée, `reference/mises-a-jour.md` (décisions d'Opack à la clôture).

## 3. Choix techniques
- ADR 0055 : registre des numéros sur une branche `atelier`, réservation par la CLI ; remplace l'ADR 0047 ; 0053 et 0054 (FEAT-124) rejetés.
- Commit du registre construit sans checkout (`commit-tree`), push `--porcelain --no-verify` sans force, cinq tentatives dans un budget de 30 s.
- Une fois amorcé, le registre est la seule source du prochain numéro ; l'amorçage prend le maximum des sources (dossiers des branches, ADR).
- Numéros en attente dans `atelier-pending-ids`, au dossier git commun (partagé par les worktrees), lu strictement (ADR 0037).
- Rattrapage : un numéro en attente n'est rattrapé que si le registre le porte pour le même identifiant et le même titre ; sinon collision (code 5).
- Codes de sortie stables : 0, 1 (usage), 2, 3 (non réservé), 5 (collision) ; `--json` pour les skills.
- Sans aucun remote : code 0, rien n'est noté ; l'absence de remote est signalée à l'acceptation d'un ADR, sans bloquer.
- Noms du registre dans `FIXED_NAMES` (ADR 0015) ; `atelier` et `reserve` hors du balayage du test.
- Notes de rupture : section « Mise à jour vers X.Y » de `site/reference/mises-a-jour.md`, la plus récente en haut (règle de `CLAUDE.md`, ADR 0037 inchangé).
- Rupture (ADR 0037) : 0.43.0. La branche `atelier` est créée à la première réservation et poussée à chaque réservation ; `atelier conventions reserves-id` est retiré ; annonce dans « Mise à jour vers 0.43 » (`site/reference/mises-a-jour.md`).

## 4. Éléments de code principaux
- `lib/registry.mjs` : logique pure du registre (arguments, lecture du tip, sujets `reserve`, compteurs de l'amorçage, classement du push, plan du rattrapage `planNumberRegistryCatchUp`, `classifyPendingNumber`).
- `lib/cli/registry.mjs` : lecture du registre distant, `reserveNumber` (boucle de réservation partagée par `reserve` et `adr new`), `syncPendingNumbers`.
- `lib/cli/registry-command.mjs` : commandes `reserve` et `next-id`, `reportOnErrorOutput`.
- `lib/cli/registry-check.mjs` : `reserve --check`.
- `lib/cli/registry-pending.mjs` : fichier des numéros en attente.
- `lib/cli/adr.mjs` : `adr new` par le registre.
- Skills `new`, `plan` §5 étape 4, `adr`, `close`, `review`, `init` ; `ADR_CREATION_RECIPE` (`lib/adr.mjs`).
- Site : `fondations/chantier.md` (« La branche `atelier` et ses compteurs »), `projet/installation.md`, `reference/mises-a-jour.md`.

## 5. Pistes écartées
- FEAT-124 (réservation par le push de la branche du chantier) : abandonné, remplacé par ce chantier.
- Une skill qui enchaîne les commandes git : un aller-retour par tentative ; la CLI fait toute la boucle.
- max(registre, sources) à chaque réservation : deux sources de vérité et une lecture coûteuse.
- Identifiant provisoire local (`FEAT-x1`) : l'identifiant est cité partout, les renommages seraient trop lourds.
- Refuser de numéroter hors ligne : contraire à « ne bloque jamais ».
- Rattrapage sur l'identifiant seul : rendait AC-25 impossible (choix B d'Opack).
- Stock de numéros réservés d'avance : découpé vers FEAT-127.
- Retirer l'annonce de rupture (« Mise à jour vers 0.43 ») ou remplacer l'ADR 0037 : la règle reste juste ; les notes vont sur une page dédiée.

## 6. Dette assumée
- Un numéro donné hors ligne peut être pris ailleurs avant le rattrapage : collision signalée, renumérotation à la main ; le stock de numéros réservés d'avance, qui l'évite, est FEAT-127.
- Un `--check` hors ligne sous un titre modifié depuis la réservation ressort en collision, à retirer par `--drop` ; deux clones qui prennent le même identifiant sous le même titre ne sont pas départagés.
- Un chantier ouvert hors ligne dont la branche est poussée par une autre étape reste non réservé jusqu'au prochain `--sync` de ce clone.
- Deux sessions qui reprennent en même temps le même identifiant réservé passent toutes deux le contrôle.
- Deux worktrees qui réservent au même moment peuvent écraser le fichier des numéros en attente.
- Une CI déclenchée par tout push tourne sur la branche `atelier` : le site dit de l'en exclure.
- La protection de la branche `atelier` chez l'hébergeur n'est pas posée par atelier.
- `registry-usage.test.mjs` garde 36 lignes à part (RD9, exception acceptée).

## 7. Suites
- F1 : REF des utilitaires de test du registre : `setHistory` recopié trois fois, `OTHER` dans six fichiers, `advanceRegistry` et autres doublons, imports inutiles, `node:fs` importé deux fois, `registry-usage.test.mjs` à regrouper.
- F2 : REF de la CLI du registre : place de `reportOnErrorOutput`, point final des messages de `--drop`, apostrophes mêlées, garde sur `title` dans `classifyPendingNumber`, `readRegistry` qui refait le choix du remote, expression des identifiants recopiée.
- F3 : REF de la lecture des branches : factoriser `otherBranchesPaths`, `workItemFolders` et `readWorkItemIndex`, avec `--no-prune` (ADR 0052).
- F4 : faire suivre au sujet du commit racine du registre, écrit en français en dur, la langue du projet (ADR 0009).
- F5 : poser sur GitHub la protection de la branche `atelier` du dépôt (force push et suppression interdits) après la fusion sur `main`.
  - faite le 2026-12-23 : ruleset « atelier » actif sur la branche `atelier`, sans contournement possible : règles `deletion` et `non_fast_forward` lues par l'API GitHub, après la création de la branche par la première réservation (FIX-138).
- F6 : factoriser l'écriture atomique d'un fichier : `writePendingNumbers` (`lib/cli/registry-pending.mjs`) recopie `writeJsonAtomically` (`lib/cli/common.mjs`, apporté par FEAT-99) ; un `writeFileAtomically(path, text)` partagé (RD23).

## 8. Verdict de revue
Revues des tranches 1 à 6 et revues 1 à 3 du chantier (`review.md`) ; dernière revue au commit ef1e0ca, à jour.

| Point | Traitement |
|---|---|
| RD1 | corrigé (2364df1) |
| RD2 | corrigé (2d84a8a), requalifié en décision (`CLAUDE.md`) |
| RD3 | exception acceptée (Opack : l'AC-16 ne porte pas sur le message) |
| RD4 | corrigé (16640d4) |
| RB1 | spec amendée (AC-10), tests ajoutés (89e596a), corrigé (d700887) |
| RD5 | corrigé (d700887), test ajouté (89e596a) |
| RD6 | test ajouté (1f2a79a, e20d422), corrigé (aab5a69) |
| RD7 | test ajouté (1f2a79a), corrigé (aab5a69) |
| RD8 | corrigé (bebd6f2) |
| RD9 | exception acceptée (Opack : rangement seul) |
| RB2 | corrigé (cbb1bc1), test ajouté (6b2736a) |
| RD10 | corrigé (cbb1bc1), test ajouté (6b2736a) |
| RD11 | corrigé (a4c9f78), écart consigné |
| RD12 | corrigé (a4c9f78), lecture de l'ADR consignée |
| RD13 | corrigé (1edca5a) |
| RD14 | corrigé (722be9a) |
| RD15 | corrigé (4f50d79) |
| RD16 | corrigé (f7e7175) |
| RD17 | corrigé (f7e7175) |
| RB3 | corrigé (0382f45) : fusion de main, 0.41.0 ; 0.43.0 après une seconde fusion de main avant la PR |
| RB4 | corrigé (0382f45) |
| RD18 | corrigé (f682a7b) |
| RB5 | corrigé (98e6358) |
| RD19 | corrigé (3f3105f) : page en fin de « Référence » |
| RD20 | corrigé (3f3105f) |
| RD21 | corrigé (3f3105f) : règle de `CLAUDE.md` précisée |
| RD22 | corrigé : mention 0.41 du bilan passée en 0.43 (relecture de la fusion de main avant la PR) |
| RD23 | reporté : suite F6 (relecture de la fusion de main avant la PR) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
