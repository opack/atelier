---
id: FEAT-53
type: FEAT
title: Détecter les ADR au fil du chantier
status: draft
tdd: yes
branch: feat/FEAT-53-detecter-adr
created_at: 2026-12-02
signed_by:
signed_at:
rel_parent: EPIC-50
rel_depends_on: TEC-51
rel_origin: TEC-51/F1, FEAT-49/F1
---

# FEAT-53 Détecter les ADR au fil du chantier

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 2 d'EPIC-50 « Ne plus rater les ADR » (spec signée, §3 AC-3 à AC-9, §4 cadre). TEC-51 a rattrapé douze décisions en ADR 0002 à 0013, acceptés par l'utilisateur et tracés à la main dans son `decisions.md`. Rien n'empêche encore de refaire l'erreur :
- le seul déclencheur d'un ADR est une ligne en fin de `/atelier:close`, au pire moment, sans critère ni contrôle ;
- l'agent peut écrire `Statut : acceptée` lui-même, ou réécrire un ADR accepté : `docs/**` est un chemin libre de la garde ;
- ni le spec-critic, ni le reviewer, ni le planner ne lisent `docs/decisions/` : une spec ou un code qui contredit un ADR accepté passe ;
- le numéro d'un ADR se choisit à la main, avec un risque de collision entre chantiers parallèles (déjà vécu pour les identifiants de chantier, FIX-42 / FEAT-43) ;
- le template d'ADR, le template de `decisions.md`, la section Process et le site (« en dix lignes ») ne décrivent pas le format du §4 d'EPIC-50.

Si on ne fait rien, avec EPIC-14 qui porte atelier sur d'autres dépôts, chaque projet retombe dans le cas d'atelier avant EPIC-50 : des décisions dans les bilans et la mémoire de l'assistant, et des ADR acceptés par l'agent lui-même.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Au fil d'un chantier, une décision qui s'impose aux chantiers suivants (critère du §4 d'EPIC-50) devient un ADR au moment où elle se prend, en général au plan :
1. **Création.** Claude demande à la CLI un nouvel ADR : la CLI lui donne le premier numéro libre en regardant le dossier des décisions de l'arbre courant et de toutes les branches connues, et crée le fichier depuis le template, en `proposée`, avec le chantier actif en « Chantiers d'origine ». Le nom du fichier vient d'un slug donné par Claude ; il n'a pas à reprendre le titre mot pour mot (TEC-51/F1).
2. **Journal.** L'entrée de `decisions.md` qui prend la décision porte le marqueur de portée projet et cite l'ADR.
3. **Acceptation.** L'utilisateur lance la commande d'acceptation, réservée comme `/atelier:sign` : elle fait d'abord relire l'ADR par le spec-critic en mode ADR (règles de contenu du §4 d'EPIC-50, aucun contenu de chantier), présente ses points, puis demande « J'accepte l'ADR NNNN ? » (ou « Je rejette… »), et sur un « oui » explicite, la CLI passe le statut à `acceptée` ou `rejetée`, écrit la date d'acceptation, ajoute au `decisions.md` du chantier actif l'entrée datée « ADR NNNN acceptée par <nom> » (ou « rejetée »), et, pour un ADR qui en remplace un autre, passe l'ancien à `remplacée` avec « Remplacée par ». Le skill commite le tout.
4. **Protection.** La garde refuse à l'agent, par les outils d'édition, toute transition de statut autre que celles de la commande et toute modification d'un ADR `acceptée` ou `rejetée` dans sa version commitée, sauf le passage d'un ADR `acceptée` à `remplacée` avec son lien. Par le shell, la fin de tour signale une telle modification non commitée.
5. **Lecture.** `new`, `plan` (et le sous-agent planner), `review` (et le reviewer) et le spec-critic lisent les titres des ADR acceptés, ouvrent ceux qui touchent au chantier, signalent en bloquant une spec ou un code qui en contredit un sans le remplacer, et en point à discuter une décision de portée projet non marquée.
6. **Clôture.** `atelier close-check` refuse la clôture tant qu'une entrée de portée projet ne cite pas un ADR existant et décidé, qu'un ADR né du chantier est encore `proposée`, ou que deux ADR portent le même numéro.

La ligne « propose un ADR » de la fin de `/atelier:close` disparaît : l'ADR ne s'écrit plus à la clôture.

Ce chantier s'applique sa propre méthode : son plan produit, en `proposée`, l'ADR de la règle des ADR (critère de fin d'EPIC-50) ; cet ADR est accepté par la commande livrée avant la clôture.

Hors périmètre :
- les écarts au code des ADR 0002 à 0013 (suites TEC-51/F2 à F8) ;
- l'identité du signataire (`signed_by`, TEC-51/F6) : la commande d'acceptation prend le nom comme `atelier sign` ;
- un contrôle automatique par la CLI des règles de contenu d'un ADR (une décision, deux options écartées, une conséquence négative, « doit / ne doit jamais ») : elles relèvent de la relecture par le spec-critic (AC-14) et de la revue ;
- un ADR supprimé : un numéro n'est jamais réutilisé, un ADR abandonné passe à `rejetée` ;
- la réécriture des ADR 0001 à 0013, des `decisions.md` et des bilans des chantiers clos ;
- le bruit des `decisions.md` (EPIC-50 §5).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- CLI (ADR 0002) : nouveau domaine `lib/adr.mjs` (lecture de l'en-tête d'un ADR, transitions, numéro libre, contrôles de clôture) et `lib/cli/adr.mjs` (commandes, lectures des branches) ; `close-check` dans `lib/close.mjs` ; garde dans `lib/write-guard.mjs`, avant la règle des chemins libres (comme la spec) ; fin de tour dans `lib/stop-hook.mjs`.
- Termes lus par le code dans `VOCABULARY` (ADR 0009) : statuts, champs d'en-tête (`Date`, `Décision prise le`, `Statut`, `Chantiers d'origine`, `Remplace`, `Remplacée par`), marqueur de portée, entrée de trace. Le dossier vient de `decisionsDir` (ADR 0010).
- Lecture des en-têtes alignée sur les ADR 0002 à 0013 tels qu'ils sont, sans les réécrire ; l'ADR 0001 (« Chantier d'origine » au singulier) reste lisible.
- Numéro : même lecture de toutes les branches que `atelier next-id` (ADR 0001).
- Relecture d'un ADR : le spec-critic reçoit un mode ADR plutôt qu'un nouveau sous-agent (décision de Didier, 2026-12-02 : même métier, relire un document avant un engagement humain) ; `atelier review-ids` donne les numéros AB et AD.
- Skills et agents : `new`, `plan`, `review`, `close`, la nouvelle commande d'acceptation, `agents/planner.md` (FEAT-49/F1), `agents/reviewer.md`, `agents/spec-critic.md`.
- Templates : `adr.md` (format du §4), `decisions.md` (marqueur de portée), `process.md`, `report.md` (section « Choix techniques » qui renvoie aux ADR au lieu de recevoir les décisions structurantes).
- Site : `site/projet/pret-pour-ia.md` (section « Les ADR »), glossaire, `site/fondations/trace.md`, `site/agent/revue.md`, page de référence des commandes ; montée de version dans la dernière tranche.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Tranchées par Didier le 2026-12-02 : commande d'acceptation `/atelier:adr <NNNN>` ; marqueur de portée en ligne `- Portée : projet, ADR NNNN` dans l'entrée de `decisions.md` ; close-check bloque sur un ADR né du chantier encore `proposée` ; l'acceptation refuse un ADR mal formé (forme seulement ; le fond relève de la relecture par le spec-critic en mode ADR, pas d'un nouveau sous-agent).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un dossier des décisions qui contient 0001 à 0013 dans l'arbre courant et un 0014 sur une autre branche connue seulement, quand Claude demande un nouvel ADR à la CLI avec un slug et un titre, alors elle crée `0015-<slug>.md` depuis le template, en `proposée`, avec le chantier actif en « Chantiers d'origine », et rend son chemin ; un dossier vide ou absent donne `0001` ; un slug invalide ou un fichier existant est refusé sans rien écrire.
- [ ] AC-2 : Étant donné un ADR `proposée`, quand l'utilisateur lance la commande d'acceptation et répond « oui », alors la CLI le passe à `acceptée` (ou `rejetée`), écrit `Date :` à la date du jour, ajoute au `decisions.md` du chantier actif une entrée datée « ADR NNNN acceptée par <nom> » (ou « rejetée »), et le skill commite l'ADR et `decisions.md` ensemble ; la commande refuse un ADR qui n'est pas `proposée`, un numéro inconnu, un ADR sans les champs d'en-tête ou les sections du template, et l'absence de chantier actif ; le skill porte `disable-model-invocation: true` et n'appelle la CLI que sur un « oui » explicite de l'utilisateur (ADR 0013).
- [ ] AC-3 : Étant donné un ADR `proposée` qui porte « Remplace : NNNN » vers un ADR `acceptée`, quand il est accepté, alors l'ancien passe à `remplacée` avec « Remplacée par : » le nouveau numéro, dans la même opération ; un « Remplace » vers un ADR inexistant ou non `acceptée` est refusé sans rien écrire.
- [ ] AC-4 : Étant donné un ADR `proposée`, quand l'agent le passe à `acceptée` ou `rejetée` par un outil d'édition (Edit, MultiEdit, Write), alors la garde refuse en renvoyant à la commande d'acceptation ; il peut en modifier librement le reste, statut compris tant qu'il reste `proposée`.
- [ ] AC-5 : Étant donné un ADR `acceptée` ou `rejetée` dans sa version commitée, quand l'agent le modifie par un outil d'édition, alors la garde refuse, sauf pour un ADR `acceptée` dont la seule modification est le passage à `remplacée` avec « Remplacée par : » un ADR existant ; un ADR `remplacée` ne se modifie plus ; un ADR absent de la version commitée suit la règle de son statut sur le disque.
- [ ] AC-6 : Étant donné une modification non commitée d'un ADR faite par le shell qu'AC-4 ou AC-5 auraient refusée par un outil d'édition, quand l'agent termine son tour, alors la fin de tour la signale une fois (comme du code sans chantier signé), sans la signaler pour une modification faite par la commande d'acceptation.
- [ ] AC-7 : Étant donné le chantier actif, quand on lance `atelier close-check`, alors il refuse la clôture si une entrée de son `decisions.md` porte le marqueur de portée projet sans citer un ADR, en cite un inexistant ou encore `proposée`, si un ADR dont les « Chantiers d'origine » contiennent ce chantier est encore `proposée`, ou si deux fichiers du dossier des décisions portent le même numéro ; chaque refus nomme l'entrée ou les fichiers.
- [ ] AC-8 : Étant donné les ADR 0001 à 0013 de `main`, quand la CLI les lit (numéro, statut, doublons, clôture), alors aucun n'est refusé ni signalé, et aucun nom de fichier n'est comparé à son titre (TEC-51/F1).
- [ ] AC-9 : Étant donné le code de `lib/`, quand `test/architecture-vocabulary.test.mjs` et `test/architecture-names.test.mjs` passent, alors les statuts, les champs d'en-tête d'un ADR, le marqueur de portée et l'entrée de trace viennent de `VOCABULARY`, et le dossier des décisions de `decisionsDir` ou `FIXED_NAMES`.
- [ ] AC-10 : Étant donné les consignes de `new`, `plan`, `agents/planner.md`, `review`, `agents/reviewer.md` et `agents/spec-critic.md`, quand on les lit, alors elles demandent de lire les titres des ADR acceptés, d'ouvrir ceux qui touchent au chantier, de signaler en bloquant une spec ou un code qui en contredit un sans le remplacer, et en point à discuter une décision de portée projet non marquée ; `plan` et le planner donnent le critère du §4 d'EPIC-50 et font créer l'ADR par la CLI au moment de la décision ; `/atelier:close` ne propose plus d'ADR. Vérifié en revue, et par un essai consigné dans le bilan : une spec de démonstration qui contredit l'ADR 0001 fait signaler un point bloquant par le spec-critic, un code qui la contredit un point bloquant par le reviewer.
- [ ] AC-11 : Étant donné les templates `adr.md`, `decisions.md`, `process.md` et `report.md` et le `CLAUDE.md` de ce dépôt, quand on les lit, alors `adr.md` suit le format du §4 d'EPIC-50 (en-tête, sections, règles de contenu en commentaire), `decisions.md` montre le marqueur de portée, `process.md` et `CLAUDE.md` renvoient au dossier des décisions et à la commande d'acceptation, et `report.md` renvoie les décisions structurantes aux ADR ; vérifié en revue.
- [ ] AC-12 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit et décrit le critère d'un ADR, son moment (la décision, pas la clôture), ses statuts et transitions, son acceptation par l'utilisateur, ses règles de contenu et la commande d'acceptation, sans « dix lignes » ; la version du plugin est montée.
- [ ] AC-13 : Étant donné le plan de ce chantier, quand il est validé, alors il a produit par `atelier` (création de l'ADR, marqueur de portée dans `decisions.md`) l'ADR de la règle des ADR en `proposée`, et à la clôture cet ADR est `acceptée` par la commande livrée ; vérifié en revue (critère de fin d'EPIC-50).
- [ ] AC-14 : Étant donné un ADR `proposée`, quand l'utilisateur lance la commande d'acceptation, alors, avant de demander l'accord, elle fait relire l'ADR par le sous-agent spec-critic en mode ADR, qui vérifie les règles du §4 d'EPIC-50 (une décision, au moins deux options écartées dont le statu quo, au moins une conséquence négative, « doit / ne doit jamais », moins de 1 500 mots) et l'absence de contenu de chantier (écart du code, plan d'action, liste de corrections : une suite du bilan, jamais l'ADR) ; ses points sont numérotés `AB1`… (bloquants) et `AD1`… (à discuter), les premiers numéros libres donnés par `atelier review-ids`, et présentés comme les SB et SD ; vérifié en revue (consignes de la commande et de `agents/spec-critic.md`), par test pour `review-ids`, et par un essai consigné dans le bilan : un ADR de démonstration qui liste un écart du code fait signaler un point bloquant.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : l'acceptation est réservée à l'utilisateur par `disable-model-invocation` et un « oui » explicite ; la garde et la fin de tour sont des garde-fous contre l'oubli, pas une barrière (ADR 0004) : un agent déterminé peut lancer la CLI par le shell.
- Performance : la lecture des branches pour le numéro se fait à la création seulement ; garde et fin de tour ne lisent que l'arbre courant et `HEAD`, sur quelques dizaines d'ADR.
- Accessibilité : N/A, sortie texte de la CLI et des skills.
- Données personnelles : le nom de l'utilisateur dans l'entrée de trace, comme `signed_by`.
- Compatibilité : Node ≥ 20, sans dépendance (ADR 0002) ; aucune lecture d'un autre format d'ADR que celui de 0001 à 0013 (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
- Les ADR 0001 à 0013 de `main`, copiés tels quels dans un dépôt jetable (AC-8).
- Une branche jetable portant un ADR 0014 (AC-1).
- Spec et code de démonstration contredisant l'ADR 0001 (statut jugé sur une autre branche que l'arbre courant) pour l'essai d'AC-10.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
