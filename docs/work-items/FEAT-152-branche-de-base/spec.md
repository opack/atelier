---
id: FEAT-152
type: FEAT
title: Choisir la branche de base d'un projet, d'un EPIC et d'un chantier
status: done
branch: feat/FEAT-152-branche-de-base
created_at: 2026-12-28
rel_origin: FEAT-52/F2
signed_by: Opack
signed_at: 2026-12-28
spec_reviewed_at: 2026-12-28
slice_tdd: 
adrs_reviewed: 0080, 0081, 0082, 0083, 0084, 0085, 0086, 0089
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: 1f24791fadd0563d1911fb62e2683743b4f5ee80
slice_supervision: light
last_slice: 8
reviewed_commit: 21b93b4237f729906e189b2bf5e9ff6a36cb7643
done_at: 2027-01-02
---

# FEAT-152 Choisir la branche de base d'un projet, d'un EPIC et d'un chantier

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
atelier ne connaît qu'une branche de base par dépôt : celle de `<remote>/HEAD`, sinon `main`, sinon `master` (ADR 0028). Elle sert de point de départ, de base de revue, de cible de PR et de lieu où un chantier est jugé livré. Seul l'enfant d'un EPIC à branche d'intégration en a une autre. Cela gêne les projets organisés autrement :

- **Branche `dev`** : un clone sans `<remote>/HEAD`, comme un clone cloud, prend `main` sans rien signaler, même si le projet travaille sur `dev`. La revue porte alors aussi sur tout ce qui sépare `dev` de `main`.
- **Hotfix depuis `main`** : le point de départ et la cible proposés sont ceux de `dev`.
- **Une branche par version** (`release/1.x`) : dès le deuxième correctif, la base calculée contre `dev` fait entrer les correctifs précédents dans la revue. Le seul contournement est un clone par version.

Un défaut proche touche les EPIC livrés d'un bloc. La base de leurs enfants est un nom recalculé, `epic/<dossier de l'EPIC>`, et non le `branch:` de l'EPIC. Ces deux valeurs divergent dès que `/atelier:move` déplace l'EPIC ou que le projet nomme ses branches autrement (FEAT-52/F2).

Aucun projet réel n'utilise encore ces organisations : l'utilisateur demande que le système soit prêt pour le premier (SD12, voir `decisions.md`).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Trois réglages, tous facultatifs. Sans eux, un projet garde le comportement actuel.

| Réglage | Où | Valeur | Rôle |
|---|---|---|---|
| `branchBase` | `.claude/atelier.json` | nom de branche, sans remote | base du projet |
| `branch_base` | en-tête de spec, tout type | nom de branche, sans remote | base de ce chantier, quand elle diffère |
| `epic_delivery` | en-tête de spec, EPIC seulement | `whole` ou `by_lot` (vide : `by_lot`) | façon de livrer l'EPIC ; remplace `integration_branch` |

**Base d'un chantier**, première règle qui s'applique :
1. son propre `branch_base` ;
2. l'EPIC ancêtre le plus proche qui fixe une base : son `branch` s'il est en `epic_delivery: whole`, sinon son `branch_base` ;
3. `branchBase` du projet ;
4. la branche par défaut de git (ADR 0028).

Cette base donne le point de départ, la base de revue, la cible de PR et la branche où la livraison du chantier est jugée. Une exception, inchangée : pour la vue d'ensemble, la suppression des branches et tout chantier extérieur à l'EPIC, l'enfant d'un EPIC `whole` n'est livré que lorsque l'EPIC rejoint sa propre base (SD2) ; entre enfants, une dépendance se juge dans la branche de l'EPIC (SD15).

**EPIC livré d'un bloc (`whole`)** : c'est l'actuel EPIC à branche d'intégration, avec sa revue d'ensemble et ses commits de fusion. Seuls changent l'origine de la base des enfants, lue dans le `branch` de l'EPIC, et le nom du réglage : à côté de `branch_base`, `integration_branch` se lirait comme un nom de branche (SD1). Rien n'est recopié chez l'enfant : il suit l'EPIC si celui-ci est déplacé.

**Branches protégées** : la branche par défaut de git, `branchBase`, et tout `branch_base` déclaré par un chantier connu, sauf s'il désigne la branche où un chantier ouvert est mené (SD4). Un EPIC `by_lot` n'est mené sur aucune branche et ne compte pas (AB5). atelier n'y rattache aucun nouveau chantier, n'y pousse jamais, même depuis une branche locale d'un autre nom qui la suit (SB5), et ne les propose pas à la suppression. La branche d'un EPIC `whole` n'en fait pas partie : l'EPIC y est mené. Gardent le comportement actuel : un EPIC `by_lot`, qui se rattache à la branche courante, et un chantier déjà déclaré sur la branche par défaut (SB6).

**Base introuvable, jamais de repli** : la base se cherche dans les refs connues du clone. Si elle manque, atelier le signale avec le `git fetch` à lancer et ne prend pas la règle suivante. Rien n'est signalé pour un chantier clos, dont la branche de base a pu être supprimée (SD3) : il n'est alors compté ni en cours ni livré, et sa branche est gardée faute de preuve (SD16). Seule exception au refus de repli, inchangée : un parent introuvable ou en cycle donne un avertissement et la base du projet (SD19).

**Rupture** : `integration_branch` devient une clé d'en-tête inconnue. Ce chantier ajoute le contrôle des clés d'en-tête : une clé inconnue rend la spec illisible partout où atelier la relit, comme une `language` inconnue aujourd'hui (SB7). Le site et le bilan disent par quoi la remplacer (SB3). Les dix specs de ce dépôt qui la portent (`no` ou vide) passent à `epic_delivery: by_lot`, chacune avec une entrée datée dans « Amendements ». La garde refusant cette édition, un script ponctuel, non commité, l'applique, et le diff complet est présenté à l'utilisateur, qui l'accepte avant le commit (SB4).

La lecture stricte ne dépend pas du statut : une spec close qui garde une clé inconnue est illisible elle aussi. Les 111 specs closes de ce dépôt qui portent encore `tdd` ou `supervision`, retirés par FEAT-147, perdent donc ces clés de la même façon : script ponctuel, entrée datée qui garde la valeur retirée, diff accepté avant le commit. Sur une spec signée, la garde laisse l'agent retirer une clé inconnue s'il ajoute une entrée d'amendement ; elle refuse toute autre correction, dont le renommage d'un champ figé.

Hors périmètre :
- branches d'environnement (`staging`, `preprod`) : elles relèvent du déploiement ; atelier ne suit pas les promotions ;
- report d'un correctif d'une version à l'autre, et signalement d'un report oublié ;
- chantier basé sur la branche d'un autre chantier qui n'est pas son EPIC (branches empilées) ;
- modification des specs qui n'existent que sur d'autres branches (EPIC-85 et EPIC-94, en brouillon) : le bilan les cite ;
- historique et suites d'un hotfix dans la vue d'ensemble : elle les lit dans la base du projet, donc après report (SD5) ;
- suites voisines (SD14) : base du plan d'un EPIC imbriqué (FEAT-89/F1), prise en compte de `move` par `branches`, `list` et `overview` (FEAT-119/F6), récupération du remote avant la recherche des EPIC (FIX-142/F1).

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->
- La « branche par défaut » du code joue aujourd'hui deux rôles à séparer : base (`defaultBaseRef`, `referenceBranchRef`) et branche interdite de push (`pushPlan`, `decideMove`, `use --here`).
- `branchBase` et `branch_base` se lisent sur le remote de la branche par défaut (`origin`, sinon l'unique remote), sans tenir compte du suivi local, et jamais sur une branche locale quand un remote existe (SD8).
- Le `branch` d'un EPIC `whole` se lit dans sa version officielle (ADR 0050), car la copie présente sur la branche d'un enfant peut être antérieure à un déplacement. Toutes les commandes paient ce calcul, sauf `status`, le bandeau, la vue d'ensemble et ce qui tourne à chaque tour, qui s'en tiennent aux versions déjà lues et peuvent donc retarder après un déplacement (SD17). Les skills prennent donc la base et la cible de PR dans `atelier base --json` (SB1).
- En compagnon, `branchBase` désigne une branche du dépôt du projet, jamais du compagnon.
- ADR à remplacer, proposés pendant la conception et acceptés avant la clôture : 0076 (champs figés, renommage ou suppression d'un champ lors d'une rupture), 0028 (remote d'une base déclarée), 0029 (preuve de livraison dans la base du chantier), 0077 (base et référence), 0075 (fusion de la base du chantier) et 0050 (coût de la lecture de la branche officielle de l'EPIC).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
**Base du projet**
- [ ] AC-1 : Étant donné `branchBase: "dev"` et un clone sans `<remote>/HEAD` où `<remote>/main` et `<remote>/dev` existent, quand on lance `atelier base --json --no-parent`, alors `base.ref` vaut `<remote>/dev`.
- [ ] AC-2 : Étant donné un projet sans aucun des trois réglages, quand on lit la base d'un chantier, alors elle est celle que désigne l'ADR 0028, comme avant ce chantier.
- [ ] AC-3 : Étant donné un `branchBase` absent des refs connues ou qui n'est pas un nom de branche valide, quand une commande a besoin de la base, alors elle signale la clé et sa valeur, donne le `git fetch` à lancer dans le premier cas, et n'utilise aucune autre branche à la place ; `atelier status` montre le même problème.
- [ ] AC-4 : Étant donné un projet en compagnon dont la configuration porte `branchBase`, quand on lit la base, alors la branche est cherchée dans le dépôt du projet et la lecture des documents du compagnon ne change pas.

**Base d'un chantier**
- [ ] AC-5 : Étant donné `branchBase: "dev"` et un chantier en `branch_base: release/1.x`, quand on lance `atelier base --json` et `atelier status --json`, alors la base est `release/1.x`, et un correctif déjà fusionné dans `release/1.x` ne figure pas dans le diff net du chantier.
- [ ] AC-6 : Étant donné un EPIC `by_lot` en `branch_base: release/1.x`, quand son enfant ne déclare pas de base, alors celle de l'enfant est `release/1.x` ; s'il en déclare une, la sienne l'emporte.
- [ ] AC-7 : Étant donné des EPIC imbriqués, quand un chantier ne déclare pas de base, alors l'ancêtre le plus proche qui en fixe une l'emporte.
- [ ] AC-8 : Étant donné un chantier dont un EPIC ancêtre est en `whole` et qui déclare un `branch_base`, quand on lance `atelier check-spec` ou la signature, alors la spec est refusée avec la raison.
- [ ] AC-9 : Étant donné un `branch_base` introuvable, ou égal à la branche d'un chantier ouvert autre qu'un EPIC `by_lot`, quand on lance `atelier check-spec` ou la signature, alors la spec est refusée avec la raison ; dans le second cas, le message renvoie à `rel_parent` si ce chantier est un EPIC.
- [ ] AC-10 : Étant donné une spec signée, quand l'agent modifie `epic_delivery`, alors la garde refuse, comme pour `integration_branch` aujourd'hui ; quand il modifie `branch_base`, alors elle l'accepte seulement avec une entrée d'amendement (SD7).
- [ ] AC-11 : Étant donné un chantier à ouvrir avec une base demandée par l'utilisateur, quand `/atelier:new` crée sa branche, alors elle part de cette base et la spec porte `branch_base` ; sans demande, aucune question n'est posée et le champ reste vide (skill vérifiée en revue, valeur rendue par la CLI vérifiée par un test).

**EPIC livré d'un bloc**
- [ ] AC-12 : Étant donné un EPIC en `whole` dont le `branch` n'est pas `epic/<dossier>`, quand on lit la base de son enfant, alors c'est le `branch` de l'EPIC.
- [ ] AC-13 : Étant donné un EPIC en `whole` déplacé par `atelier move`, quand on lance `atelier base --json` pour un enfant déjà ouvert, dont la branche porte encore l'ancienne copie de l'EPIC, alors c'est la nouvelle branche de l'EPIC.
- [ ] AC-14 : Étant donné un EPIC en `whole` dont le `branch` est vide, ou dont la branche officielle est ambiguë, divergente ou introuvable, quand on lance `atelier base --json` pour son enfant, alors la base est signalée indisponible avec la raison, sans repli ; pour un EPIC clos, son `branch` déclaré est pris.
- [ ] AC-15 : Étant donné un EPIC en `whole`, quand on le mène de l'ouverture à la clôture, alors la revue d'ensemble, le contrôle des revues des enfants et `check-merge` s'appliquent comme avec `integration_branch: yes` aujourd'hui.
- [ ] AC-16 : Étant donné `epic_delivery` sur un chantier qui n'est pas un EPIC, ou d'une autre valeur que `whole`, `by_lot` ou vide, quand on lance `atelier check-spec`, alors la spec est refusée avec la raison.

**Branches protégées**
- [ ] AC-17 : Étant donné `branchBase: "dev"` et un chantier en `branch_base: release/1.x`, quand la branche courante est `main`, `dev` ou `release/1.x`, ou une branche locale qui suit l'une d'elles, alors `atelier remote --json` ne rend aucun push vers elles, même si un EPIC `by_lot` ouvert y est rattaché, et `atelier move`, `atelier use` avec ou sans `--here` et `atelier close-follow-up` refusent d'y rattacher un chantier ou d'y écrire. Lancé depuis l'une d'elles, `atelier use <ID>` rend toujours la bascule vers la branche officielle du chantier ; un EPIC `by_lot` et un chantier déjà déclaré sur la branche par défaut s'y rattachent comme aujourd'hui.
- [ ] AC-18 : Étant donné un EPIC en `whole`, quand sa branche est la branche courante, alors `atelier remote --json` rend son push, même si un autre chantier la déclare par erreur en `branch_base`.
- [ ] AC-26 : Étant donné une branche locale protégée dont le contenu est entièrement dans la base du projet, quand on lance `atelier branches`, alors elle est gardée.
- [ ] AC-27 : Étant donné un clone où la branche par défaut de git est inconnue et où `branchBase` est lisible, quand la branche courante est celle d'un chantier, alors `atelier remote --json` rend son push (SD9).

**Livraison et vue d'ensemble**
- [ ] AC-19 : Étant donné un chantier en `branch_base: release/1.x`, clos et fusionné dans `release/1.x` seulement, quand on lance `atelier list --ready` et `atelier overview --json`, alors il compte comme livré et non comme travail en cours.
- [ ] AC-20 : Étant donné ce même chantier, quand on lance `atelier branches`, alors sa branche est supprimable si son contenu est prouvé dans `release/1.x`, et gardée sinon.
- [ ] AC-21 : Étant donné un chantier basé sur `dev` qui dépend d'un chantier livré dans `release/1.x` seulement, quand on lance `atelier list --ready`, alors il est bloqué par cette dépendance.
- [ ] AC-22 : Étant donné un chantier déjà revu, quand on y fusionne sa base, quelle que soit la règle qui la donne, sans conflit sur du code, alors sa revue reste à jour ; quand on y fusionne une autre branche, y compris la branche par défaut de git quand elle n'est pas sa base, alors le code apporté compte comme celui du chantier et périme la revue (SB2).
- [ ] AC-28 : Étant donné un enfant clos et fusionné dans la branche de son EPIC `whole` encore ouvert, quand on lance `atelier overview --json` et `atelier branches`, alors il n'est pas compté comme livré et sa branche est gardée ; quand un autre enfant du même EPIC en dépend, alors `atelier list --ready` ne le bloque pas.
- [ ] AC-29 : Étant donné un chantier clos dont le `branch_base` n'existe plus, quand on lance `atelier overview --json` et `atelier list --problems`, alors aucune base introuvable n'est signalée pour lui, il n'est compté ni en cours ni livré, et `atelier branches` garde sa branche.

**Rupture et documentation**
- [ ] AC-23 : Étant donné une spec, ouverte ou close, qui porte une clé d'en-tête inconnue, dont `integration_branch`, `tdd` et `supervision`, quand une commande la relit (`check-spec`, `status`, `list`, `overview`, contrôle de fin de tour, `close-check`, `check-merge`), alors elle la traite comme illisible, comme une `language` inconnue aujourd'hui, en nommant le fichier et la clé ; si cette spec est celle d'un EPIC, la base de ses enfants qui n'en déclarent pas est indisponible, et les autres chantiers restent lus. Quand l'agent retire cette clé d'une spec signée, alors la garde l'accepte seulement avec une entrée d'amendement et si aucun autre champ d'en-tête ne change.
- [ ] AC-24 : Étant donné la branche de ce chantier à sa clôture, quand on lit les en-têtes des specs de `docs/work-items/`, alors aucun ne porte de clé inconnue (`integration_branch`, `tdd` et `supervision` comprises).
- [ ] AC-25 : Étant donné le site, quand on le construit, alors il décrit les trois réglages, les usages avec `dev`, un hotfix et des branches de version, la place de `staging`, et la rupture dans « Mise à jour vers X.Y » (construction en CI, contenu en revue). Il donne aussi ces limites :
  - une branche de version sans `branchBase` dans sa configuration fausse `list --ready`, `overview` et `branches` lancés depuis elle, tant que la clé n'y est pas reportée (SD11) ;
  - un EPIC dont un enfant est livré sur une autre base ne se clôt qu'après report (SD6) ;
  - l'historique et les suites d'un hotfix n'apparaissent qu'après report (SD5) ;
  - les filtres de branches de la CI sont à adapter aux bases et à la branche de l'EPIC, ce que `CLAUDE.md` rappelle pour ce dépôt (SD13) ;
  - après le déplacement d'un EPIC `whole`, `status` et la vue d'ensemble peuvent montrer l'ancienne base (SD17) ;
  - les specs de chaque projet, closes et compagnons compris, sont à convertir : une clé inconnue les rend illisibles ;
  - avant de reprendre une branche ouverte avant la rupture, y fusionner d'abord la branche par défaut, commande git donnée (SD20).
- [ ] AC-30 : Étant donné une skill qui met à jour une branche de chantier ou d'EPIC, quand elle y fusionne une branche, alors c'est la base du chantier, jamais la branche par défaut de git en tant que telle (vérifié en revue, SD10).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : un nom de branche lu dans un fichier est validé, puis passé à git en argument, jamais par le shell. Les protections restent un garde-fou (ADR 0004) ; celles de l'hébergeur font foi.
- Performance : le nombre d'appels git reste indépendant du nombre de chantiers et de branches ; un nombre constant d'appels en plus par base distincte est admis.
- Accessibilité : N/A, aucun nouvel écran.
- Données personnelles : N/A, aucune donnée de ce type.
- Compatibilité : rupture sur `integration_branch`, sans double lecture (ADR 0037) ; version mineure au moins.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôts git construits par les tests, avec un remote portant `main`, `dev` et `release/1.x` ; clone sans `<remote>/HEAD` ; deux correctifs successifs sur `release/1.x` ; EPIC déplacé après l'ouverture d'un enfant ; compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
- 2026-12-29 : un EPIC `by_lot` ne compte pas comme un chantier mené sur une branche ; il ne retire pas sa protection à une base déclarée (§2, AC-17) et ne fait pas refuser un `branch_base` (AC-9). AB5 accepté : sans cela, un EPIC `by_lot` ouvert depuis `release/1.x` en retirait la protection ; spec alignée sur l'ADR 0085.
- 2026-12-30 : tests rouverts (gel quitté : fd7edc1) : OD5, OD6 et OD7 (AC-23) : écriture de code sous une spec à clé inconnue, libellé « clé inconnue » de list et de la vue d’ensemble, édition qui introduit une clé inconnue
- 2026-12-30 : tests regelés : 152b4bd
- 2026-12-30 : tests rouverts (gel quitté : 152b4bd) : RB1 (AC-23, AC-16, AC-15) : une valeur inconnue d’epic_delivery est lue en silence comme by_lot
- 2026-12-30 : tests regelés : e175ef2
- 2026-12-30 : tests rouverts (gel quitté : f0710cb) : OD9 à OD12 : parent illisible au type non lu, motifs de base indisponible, texte de list --ready sans chantier jugé, base d’une spec illisible
- 2026-12-30 : tests regelés : 8f30c84
- 2026-12-31 : tests rouverts (gel quitté : 2ae1d18c4d59ee4f2ee481f6c715f6c3be2f4a10) : AC-12 : tests figés de la branche nommée d’après le dossier (FEAT-89 AC-19 retiré, FEAT-86 AC-8 et FEAT-87 AC-5 sans epic-directory-not-found, FEAT-21 AC-4 renommé)
- 2026-12-31 : tests regelés : 6f6b80f
- 2026-12-31 : tests rouverts (gel quitté : eaac067e24bf9bdc3590a4ab65c24de819a57c96) : AC-17 : tests figés des branches protégées (motif protected-branch dans trois tests TEC-96 AC-2, préparation sur une branche de travail dans FEAT-52 AC-10 et AC-12)
- 2026-12-31 : tests regelés : ab19e39
- 2027-01-01 : mise au format 0.60 après la fusion de `main` (FEAT-147, FEAT-134). `tdd: yes` et `supervision: light` retirés de l'en-tête : la conduite se décide au plan (ADR 0071). Une clé inconnue rend illisible une spec close comme une spec ouverte (§2, AC-23) ; les 111 specs closes de ce dépôt qui portent `tdd` ou `supervision` sont converties (§2, AC-24), et le site dit de faire de même ailleurs (AC-25). L'agent peut retirer une clé inconnue d'une spec signée, avec une entrée d'amendement (§2, AC-23), comme le veut FEAT-147. Les ADR 0075, 0076 et 0077, acceptés entre-temps, remplacent les 0045, 0012 et 0041 dans la liste du §3. Pourquoi : une seule règle de lecture, sans exception selon le statut (choix de l'utilisateur).
- 2027-01-01 : tests rouverts (gel quitté : 2cbebd8bf223082672d0df26174f5c5d47d4de8a) : schemaVersion du modèle de la vue d’ensemble à 7 (plan, tranche 5) : 6 remplacé par 7 dans les tests figés FEAT-87 AC-1 et AC-8, FEAT-88 AC-1, FEAT-89 AC-1, FEAT-90 AC-1, FIX-142 AC-3 et dans helpers-overview-page.mjs
- 2027-01-01 : tests regelés : 102583e
- 2027-01-01 : tests rouverts (gel quitté : 102583e) : AC-3, AC-4 et AC-23 : overview signale une branchBase introuvable dans les deux modes, même sans chantier à juger (OB1) ; enfants clos d’un EPIC illisible non livrés (OD20) ; branche de référence de l’historique en compagnon (OD21)
- 2027-01-01 : tests regelés : f7cc610
- 2027-01-01 : tests rouverts (gel quitté : f7cc610) : AC-29 : en compagnon, un chantier clos dont la base a disparu reste en attente de livraison jusqu’à sa déclaration (décision de l’utilisateur à la relecture de l’ADR 0089)
- 2027-01-01 : tests regelés : 564c696
- 2027-01-01 : tests rouverts (gel quitté : 83a794eab4efed48b24259c2de889fa57d21760f) : AC-26 : le motif default-branch d’atelier branches devient protected-branch, dans les tests figés de FEAT-100 AC-9 (décision de l’utilisateur)
- 2027-01-01 : tests regelés : 13faf79
- 2027-01-01 : tests rouverts (gel quitté : 13faf79) : OD24, OD25 et OD26 : motif base-not-found (AC-23, AC-29), branche au nom sans identifiant d’un chantier livré ailleurs (AC-20, AC-29), schemaVersion d’atelier branches à 2 dans les tests figés (décision de l’utilisateur)
- 2027-01-01 : tests regelés : 791e929
- 2027-01-01 : tests rouverts (gel quitté : 791e929) (Claude) : RD17 : une spec illisible dans la branche de livraison, mais lisible ailleurs, fait garder la branche (AC-23), test ajouté
- 2027-01-01 : tests regelés : b9f4939
- 2027-01-01 : tests rouverts (gel quitté : 5c09af04c87f09d51034a0ff27f4e6d0ef793db5) : tranche 7 : retrait du champ defaultBranch d’atelier base --json et valeur base-branch de from dans atelier review-measures --json (décision de l’utilisateur)
- 2027-01-01 : tests regelés : 078f64e
- 2027-01-02 : tests rouverts (gel quitté : 078f64e) : RB2 : les skills review et close lisent la base par atelier base --json, docs.test.mjs exigeait baseBranch (décision de l’utilisateur)
- 2027-01-02 : tests regelés : 528a4f7
