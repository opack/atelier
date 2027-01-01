---
id: EPIC-50
type: EPIC
title: Ne plus rater les ADR
status: done
branch: epic/EPIC-50-ne-plus-rater-adr
epic_delivery: by_lot
created_at: 2026-12-02
signed_by: Opack
signed_at: 2026-12-02
done_at: 2026-12-08
---

# EPIC-50 Ne plus rater les ADR

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-50` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
Dans un projet mené avec atelier, une décision qui s'impose aux chantiers suivants est consignée en ADR au moment où elle se prend, pas à la clôture. Claude la rédige en `proposée` ; seul l'utilisateur la passe en `acceptée`, comme il signe une spec. Les ADR acceptés sont lus par les skills et les agents : une spec ou un code qui en contredit un est signalé, et une décision de portée projet sans ADR accepté bloque la clôture.

Dans ce dépôt, les décisions listées au §4 ont leur ADR, et un nouveau venu (humain ou agent) comprend pourquoi atelier est fait ainsi en lisant `docs/decisions/`.

On reconnaît que c'est fini quand les ADR de rattrapage sont acceptés et que le FEAT de détection a produit, pendant son propre plan, l'ADR qui fixe la règle des ADR, par le process qu'il livre.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- Un seul ADR (0001, FEAT-4) pour une quarantaine de chantiers. Les décisions structurantes ont fini dans les bilans (section « Choix techniques », dont le template dit « les décisions structurantes »), dans `CLAUDE.md` (la règle sans son pourquoi) et dans la mémoire de l'assistant (invisible dans le dépôt).
- Le seul déclencheur est une ligne en fin de `/atelier:close` : sans critère, au pire moment, et rien ne la vérifie. Le reviewer accepte « journal ou ADR », et ni lui ni le spec-critic ne lisent `docs/decisions/`.
- Conséquence déjà vécue : « chantier actif déduit de la branche » (TEC-1) a été modifié par TEC-6, puis renversé par FEAT-46, sans qu'aucun document ne dise qu'une décision en remplaçait une autre. Avec EPIC-14, atelier arrive sur d'autres dépôts : des décisions non écrites y seront rejouées différemment à chaque session.
- Un ensemble plutôt qu'un chantier : le rattrapage (documentation seule) a de la valeur tout de suite, notamment pour les lots d'EPIC-14 qui touchent aux langues et à la rétrocompatibilité ; la détection au fil du chantier touche la CLI, la garde, les skills, les agents, les templates et le site. Réunis, ils retarderaient le rattrapage et feraient un diff trop gros pour une revue utile.

Cadrage : discussion du 2026-12-01, résumée dans `decisions.md` de ce chantier.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné les décisions de rattrapage listées au §4, quand l'EPIC est clos, alors `docs/decisions/` contient un ADR `acceptée` pour chacune, au format du §4, et le `decisions.md` du TEC de rattrapage porte, pour chacun, une entrée datée « ADR NNNN acceptée par <nom> » écrite au moment de l'accord de l'utilisateur ; vérifié en revue.
- AC-2 : Étant donné un ADR de `docs/decisions/` qui reprend une règle de `CLAUDE.md`, quand on lit cette ligne de `CLAUDE.md`, alors elle cite l'ADR par son numéro ; vérifié en revue.
- AC-3 : Étant donné un ADR `proposée`, quand l'agent tente de le passer en `acceptée` par un outil d'édition, alors la garde le refuse (par le shell, la fin de tour le signale) ; seule une commande réservée à l'utilisateur, sur le modèle de `/atelier:sign`, fait passer un ADR de `proposée` à `acceptée` ou `rejetée`.
- AC-4 : Étant donné un ADR `acceptée` dans sa version commitée, quand l'agent en modifie autre chose que le passage à `remplacée` avec son lien « Remplacée par », alors la garde le refuse (par le shell, la fin de tour le signale) ; un ADR qui en remplace un autre porte « Remplace » et l'ancien passe à `remplacée`. Transitions permises : `proposée` → `acceptée` ou `rejetée`, `acceptée` → `remplacée`.
- AC-5 : Étant donné une entrée de `decisions.md` marquée de portée projet, quand on lance `atelier close-check`, alors il refuse la clôture si l'entrée ne cite pas un ADR existant, ou si l'ADR cité est encore `proposée` ; il refuse aussi deux ADR de même numéro dans le dossier des décisions.
- AC-6 : Étant donné un nouvel ADR, quand Claude le crée, alors son numéro est donné par la CLI en tenant compte de toutes les branches connues.
- AC-7 : Étant donné les consignes de `new`, `plan`, `review`, du spec-critic et du reviewer, quand on les lit, alors elles demandent de lire les titres des ADR acceptés, d'ouvrir ceux qui touchent au chantier, de signaler en bloquant une spec ou un code qui en contredit un sans le remplacer, et en point à discuter une décision de portée projet non marquée ; vérifié en revue, et par un essai consigné dans le bilan du FEAT : une spec de démonstration qui contredit l'ADR 0001 fait signaler un point bloquant par le spec-critic, un code qui la contredit un point bloquant par le reviewer.
- AC-8 : Étant donné le template de la section Process et le `CLAUDE.md` de ce dépôt, quand on les lit, alors ils renvoient au dossier des décisions ; vérifié en revue.
- AC-9 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit et décrit le critère d'un ADR, son moment (la décision, pas la clôture), ses statuts, son acceptation par l'utilisateur et ses règles de contenu.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
**Critère.** Un ADR consigne une règle qui s'impose aux chantiers suivants et qu'on serait tenté de défaire sans en connaître le pourquoi. Deux questions, deux oui = ADR : un autre chantier devra-t-il la respecter ? La défaire coûterait-elle plus qu'un chantier, ou rouvrirait-elle un débat tranché ? Signes : un autre chantier la cite, elle remplace une décision antérieure, elle tient sous une condition. Pas un ADR : un choix d'implémentation interne, le traitement d'un point de revue, l'ordonnancement d'un EPIC, une convention mécanique sans alternative débattue (elle va dans `CLAUDE.md`), une règle qu'un test d'architecture garde déjà et dont le pourquoi est évident.

**Moment et rôles.** L'ADR s'écrit quand la décision se prend, en général au plan ; jamais après coup pour cocher une case (le rattrapage de cet EPIC est l'exception assumée). Claude le rédige en `proposée` ; seul l'utilisateur le passe en `acceptée` ou `rejetée`. Avant le FEAT, l'accord se trace par une entrée datée dans le `decisions.md` du chantier ; après, par la commande d'acceptation. `CLAUDE.md` dit la règle, l'ADR dit pourquoi et ce qui a été écarté.

**Format.** Le template actuel (Contexte, Décision, Alternatives rejetées, Conséquences), dans la langue du projet (le français ici), moins de 1 500 mots, fichier `NNNN-titre-en-kebab-case.md`, numéro jamais réutilisé. En-tête en liste :
- `Date :` date d'acceptation ;
- `Décision prise le :` date de la décision d'origine, pour un ADR de rattrapage seulement ;
- pas de statut écrit : l'emplacement du fichier le dit (proposé dans le dossier `adr/` du chantier qui le rédige, rejeté dans son `adr/rejected/`, accepté dans le dossier des décisions, remplacé dans son sous-dossier `superseded/`) ;
- `Chantiers d'origine :` un ou plusieurs identifiants ;
- `Remplace :` et `Remplacée par :` un numéro d'ADR, seulement entre ADR ; une règle remplacée qui n'a pas d'ADR se cite dans le Contexte.

Règles de contenu :
- une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR ; un « et » qui décrit une seule décision ne compte pas ;
- au moins deux options écartées, dont le statu quo ;
- au moins une conséquence négative ;
- la décision se formule en « doit / ne doit jamais » et énonce la règle voulue ; ce que le code n'applique pas encore n'en est pas retiré et n'est pas écrit dans l'ADR : c'est une suite du chantier qui écrit l'ADR, ou un critère d'un chantier prévu.

Les termes que le code lira (noms des champs d'en-tête, marqueur de portée de `decisions.md`) entrent dans `VOCABULARY` ; le marqueur se décide dans le FEAT. Les ADR de rattrapage sont écrits dans ce format ; le FEAT aligne le template, le site (`site/projet/contexte.md` parle encore de « dix lignes ») et les contrôles sur ces ADR, sans les réécrire. L'ADR 0001 reste tel quel.

**Décisions à rattraper.** Liste arrêtée à la signature ; un ajout passe par un amendement de cette spec, avant la clôture du TEC de rattrapage.

| # | Décision | Chantiers |
|---|---|---|
| A | Une CLI Node sans dépendance porte toute la logique ; skills, hooks et mod n'en ont pas | TEC-1, FEAT-44 |
| B1 | L'état d'un chantier vit dans l'en-tête de sa spec et n'est écrit que par la CLI ; la désignation du chantier actif (pointeur local, C) n'est pas de l'état du chantier | TEC-1, TEC-3 |
| B2 | La garde est un garde-fou contre l'oubli, pas une barrière | TEC-1 |
| C | Le chantier actif se désigne par un pointeur (remplace la règle « déduit de la branche » de TEC-1 puis TEC-6, restée sans ADR) | FEAT-46 |
| D | Le TDD est décidé par l'humain tranche par tranche et appliqué par les hooks | TEC-1, FEAT-7, FIX-20 |
| E | Une revue se prouve par l'historique git : un commit revu qui n'est plus ancêtre de HEAD rend la revue périmée ; une fusion de la branche par défaut ne compte que par ses résolutions (remplace la règle de TEC-3 « fusion après revue = nouvelle revue ») | TEC-3, FIX-28, FEAT-21 |
| F | Le plugin actif d'une session est celui de la branche par défaut, pas celui de la branche du chantier | TEC-19 |
| G1 | La langue des documents suit le projet, celle des échanges suit l'utilisateur | cadrage d'EPIC-14, REF-34 |
| G2 | Les noms de fichiers et de dossiers des chantiers sont fixes, en anglais, dans toutes les langues | TEC-39 |
| H | Pas de rétrocompatibilité ni de repli pour des usages hypothétiques ; condition écrite : aucun projet tiers, à réexaminer avec EPIC-14 | TEC-33, TEC-37, TEC-39, FEAT-46 |
| I | Une spec signée ne change que par un amendement daté, avec un nouvel accord de l'utilisateur | TEC-1, TEC-3 |
| J | La signature d'une spec, le verdict de clôture et l'acceptation d'un ADR sont réservés à l'utilisateur | TEC-3 |

**Enfants.** Un TEC de rattrapage (AC-1, AC-2), documentation seule ; puis un FEAT de détection au fil du chantier (AC-3 à AC-9), qui touche CLI, garde, skills, agents, templates et site. Pas de branche d'intégration : le TEC a de la valeur seul.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- La gouvernance d'organisation du support de formation WeScale « Maîtriser l'ADR » (lu au cadrage) : RACI, signature en six dimensions, facteurs pondérés, plan de retour arrière chiffré, métriques de couverture.
- La réécriture de l'ADR 0001 et des `decisions.md` ou bilans des chantiers clos.
- La mise à jour de la section Process des projets déjà initialisés ailleurs (il n'en existe pas).
- Le bruit des `decisions.md` (traitements de points OD et RD) : sujet distinct, à traiter à part s'il gêne encore une fois le marqueur de portée en place.
- Les décisions que les chantiers en cours (EPIC-14 et ses lots, FEAT-47, EPIC-40) prendront : elles suivront le process livré par le FEAT, ou seront ajoutées au §4 par amendement avant la clôture du TEC si elles sont actées d'ici là.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-02 : §4, règles de contenu : un ADR énonce la règle voulue, un écart connu du code devient une suite du chantier qui l'écrit, jamais un retrait de la décision ni un contenu de l'ADR (Didier, revue de TEC-51).
- 2026-12-02 : §4, format : l'état d'un ADR (proposé, accepté, rejeté, remplacé) est donné par l'emplacement de son fichier, plus par un champ `Statut` ; un ADR remplacé est rangé dans `superseded/`. Les transitions des critères AC-3 à AC-5 restent les mêmes ; la ligne `Statut :` des ADR 0001 à 0013 reste, inerte (Didier, cadrage de FEAT-53).
- 2026-12-02 : dossier des ADR renommé `docs/adr/` (clé `adrDir`) au lieu de `docs/decisions/`, partout où cette spec le cite : `decisions.md` reste le journal du chantier, `adr/` désigne les ADR, proposés dans le dossier du chantier ou en vigueur dans `docs/adr/` (Didier, cadrage de FEAT-53).
- 2026-12-30 : `integration_branch` devient `epic_delivery: by_lot`, à sens égal. Pourquoi : rupture de format de FEAT-152 (ADR 0080) ; la livraison lot par lot ne change pas.
- 2027-01-01 : `tdd: no` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
