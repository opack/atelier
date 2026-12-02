---
id: EPIC-50
type: EPIC
title: Ne plus rater les ADR
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-50-ne-plus-rater-adr
integration_branch: no
created_at: 2026-12-02
signed_by:
signed_at:
---

# EPIC-50 Ne plus rater les ADR

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-50` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
Dans un projet mené avec atelier, une décision qui s'impose aux chantiers suivants est consignée en ADR au moment où elle se prend, pas à la clôture. Claude la rédige en `proposée` et l'utilisateur l'accepte explicitement, comme une signature de spec. Les ADR acceptés sont lus par les skills et les agents : une spec ou un code qui en contredit un est signalé, et une décision de portée projet sans ADR bloque la clôture.

Dans ce dépôt, les décisions structurantes prises depuis TEC-1 ont leur ADR, et un nouveau venu (humain ou agent) comprend pourquoi atelier est fait ainsi en lisant `docs/decisions/`.

On reconnaît que c'est fini quand les ADR de rattrapage sont acceptés et qu'un chantier mené après la livraison du FEAT produit son ADR pendant son plan, sans relance.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- Un seul ADR (0001, FEAT-4) pour une quarantaine de chantiers. Les décisions structurantes ont fini dans les bilans (section « Choix techniques », dont le template dit « les décisions structurantes »), dans `CLAUDE.md` (la règle sans son pourquoi) et dans la mémoire de projet (invisible dans le dépôt).
- Le seul déclencheur est une ligne en fin de `/atelier:close` : sans critère, au pire moment, et rien ne la vérifie. Le reviewer accepte « journal ou ADR », et ni lui ni le spec-critic ne lisent `docs/decisions/`.
- Conséquence déjà vécue : « chantier actif déduit de la branche » (TEC-1) a été modifié par TEC-6, puis renversé par FEAT-46, sans qu'aucun document ne dise qu'une décision en remplaçait une autre. Avec EPIC-14, atelier arrive sur d'autres dépôts : des décisions non écrites y seront rejouées différemment à chaque session.
- Un ensemble plutôt qu'un chantier : le rattrapage (documentation seule) a de la valeur tout de suite, notamment pour les lots d'EPIC-14 qui touchent aux langues et à la rétrocompatibilité ; la détection au fil du chantier touche la CLI, les skills, les agents, les templates et le site. Réunis, ils retarderaient le rattrapage et feraient un diff trop gros pour une revue utile.

Cadrage : discussion du 2026-12-01, note `cadrage/adr.md` des fichiers du projet.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné les décisions de rattrapage listées au §4, quand l'EPIC est clos, alors `docs/decisions/` contient un ADR accepté par l'utilisateur pour chacune, au format du §4 (une décision, au moins deux options écartées dont le statu quo, au moins une conséquence négative, chantiers d'origine cités) ; vérifié en revue.
- AC-2 : Étant donné un ADR de `docs/decisions/` qui reprend une règle de `CLAUDE.md`, quand on lit cette ligne de `CLAUDE.md`, alors elle cite l'ADR par son numéro ; vérifié en revue.
- AC-3 : Étant donné une entrée de `decisions.md` marquée de portée projet, quand on lance `atelier close-check`, alors il refuse la clôture si l'entrée ne cite pas un ADR existant dans le dossier des décisions.
- AC-4 : Étant donné un ADR accepté, quand on modifie autre chose que son statut et son lien « remplacée par », alors atelier le refuse ; un ADR qui en remplace un autre porte « remplace » et l'ancien passe à `remplacée`.
- AC-5 : Étant donné un ADR accepté, quand le spec-critic relit une spec ou le reviewer relit un code qui le contredit sans le remplacer, alors il signale un point bloquant ; une décision de portée projet non marquée dans `decisions.md` est un point à discuter.
- AC-6 : Étant donné un projet installé avec atelier, quand on écrit une spec, un plan ou une revue, alors les skills ont lu les titres des ADR acceptés et ouvert ceux qui touchent au chantier ; la section Process de `CLAUDE.md` renvoie au dossier des décisions.
- AC-7 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit et décrit le critère d'un ADR, son moment (la décision, pas la clôture), ses statuts et ses règles de contenu.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
**Critère.** Un ADR consigne une règle qui s'impose aux chantiers suivants et qu'on serait tenté de défaire sans en connaître le pourquoi. Deux questions, deux oui = ADR : un autre chantier devra-t-il la respecter ? La défaire coûterait-elle plus qu'un chantier, ou rouvrirait-elle un débat tranché ? Signes : un autre chantier la cite, elle remplace une décision antérieure, elle tient sous une condition. Pas un ADR : un choix d'implémentation interne, le traitement d'un point de revue, l'ordonnancement d'un EPIC, une convention mécanique sans alternative débattue (elle va dans `CLAUDE.md`), une règle qu'un test d'architecture garde déjà et dont le pourquoi est évident.

**Moment et rôles.** L'ADR s'écrit quand la décision se prend, en général au plan ; jamais après coup pour cocher une case (le rattrapage de cet EPIC est l'exception assumée). Claude le rédige en `proposée` ; seul un accord explicite de l'utilisateur le passe en `acceptée`. `CLAUDE.md` dit la règle, l'ADR dit pourquoi et ce qui a été écarté.

**Format.** Le template actuel (Contexte, Décision, Alternatives rejetées, Conséquences), en français, moins de 1 500 mots, fichier `NNNN-titre-en-kebab-case.md`, numéro jamais réutilisé. Règles :
- une décision, un compromis : s'il faut un « et » pour l'énoncer, ce sont deux ADR ;
- au moins deux options écartées, dont le statu quo ;
- au moins une conséquence négative ;
- la décision se formule en « doit / ne doit jamais », vérifiable ;
- statuts `proposée`, `acceptée`, `rejetée`, `remplacée` ; liens `remplace` et `remplacée par` ; sur un ADR accepté, seuls le statut et ce lien changent.

Les ADR de rattrapage sont écrits dans ce format ; l'enfant qui outille la détection aligne le template et les contrôles sur ces ADR, sans les réécrire. L'ADR 0001 reste tel quel.

**Décisions à rattraper** (date et chantiers d'origine de la décision) :

| # | Décision | Chantiers |
|---|---|---|
| A | Une CLI Node sans dépendance porte toute la logique ; skills, hooks et mod n'en ont pas | TEC-1, TEC-2, FEAT-44 |
| B1 | L'état d'un chantier vit dans l'en-tête de sa spec et n'est écrit que par la CLI | TEC-1, TEC-3 |
| B2 | La garde est un garde-fou contre l'oubli, pas une barrière | TEC-1 |
| C | Le chantier actif se désigne par un pointeur (remplace la règle « déduit de la branche » de TEC-1 puis TEC-6, restée sans ADR) | FEAT-46 |
| D | Le TDD est décidé par l'humain tranche par tranche et appliqué par les hooks | TEC-1, FEAT-7, FIX-20 |
| E | Une revue se prouve par l'historique git : ni rebase ni squash sur du code revu | TEC-3, FIX-28, FEAT-21 |
| F | Le plugin actif d'une session est celui de la branche par défaut, pas celui de la branche du chantier | TEC-19 |
| G1 | La langue des documents suit le projet, celle des échanges suit l'utilisateur | cadrage d'EPIC-14, REF-34 |
| G2 | Les noms de fichiers et de dossiers des chantiers sont fixes, en anglais, dans toutes les langues | TEC-39 |
| H | Pas de rétrocompatibilité ni de repli pour des usages hypothétiques ; condition écrite : aucun projet tiers, à réexaminer avec EPIC-14 | TEC-33, TEC-37, TEC-39, FEAT-46 |

**Enfants.** Un TEC de rattrapage (AC-1, AC-2), documentation seule ; puis un FEAT de détection au fil du chantier (AC-3 à AC-7), qui touche CLI, skills, agents, templates et site. Pas de branche d'intégration : le TEC a de la valeur seul.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- La gouvernance d'organisation du support WeScale : RACI, signature en six dimensions, facteurs pondérés, plan de retour arrière chiffré, métriques de couverture.
- La réécriture de l'ADR 0001 et des `decisions.md` ou bilans des chantiers clos.
- Le bruit des `decisions.md` (traitements de points OD et RD) : sujet distinct, à traiter à part s'il gêne encore une fois le marqueur de portée en place.
- Les décisions que les chantiers en cours (EPIC-14 et ses lots, FEAT-47, EPIC-40) prendront : elles suivront le process livré par le FEAT, ou seront ajoutées au rattrapage si elles sont actées avant sa clôture.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
