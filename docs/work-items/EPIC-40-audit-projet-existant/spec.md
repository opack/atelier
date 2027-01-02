---
id: EPIC-40
type: EPIC
title: Auditer un projet existant
status: signed
epic_delivery: by_lot
created_at: 2026-11-29
signed_by: Opack
signed_at: 2026-11-29
rel_depends_on: EPIC-14
---

# EPIC-40 Auditer un projet existant

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-40` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
Un développeur qui arrive sur un projet existant, fait ou non avec atelier (mission chez un client, reprise d'un projet, vérification d'un projet atelier), ouvre un chantier de type `AUDIT` et obtient, en suivant le cycle habituel (spec, plan, build, revue, clôture) :

- un **rapport** (le bilan du chantier) qui dit dans quel état est le projet : un tableau récapitulatif façon contrôle technique (« 15 points : 11 conformes, 2 défauts mineurs, 1 majeur, 1 critique »), puis une section par point évalué (constat et emplacement, verdict et raison, piste, références) ;
- des **suites** `AUDIT-n/Fx`, une par piste, qu'on ouvre plus tard à tête reposée avec `/atelier:new` ;
- les **questions** que le code ne permet pas de trancher, à poser au client ;
- des **propositions** prêtes à installer : CLAUDE.md (avec glossaire métier), description de l'architecture, décisions découvertes ;
- des **mesures de référence**, pour qu'un audit ultérieur sur la même grille montre l'évolution point par point.

L'audit peut être général, ou porter sur un domaine fonctionnel, une partie de l'application ou un aspect (sécurité, observabilité…). On reconnaît que c'est fini quand un audit général d'atelier lui-même, mené avec la grille `general`, est publié sur le site comme exemple.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- En arrivant sur un projet existant, rien dans atelier n'aide à comprendre ce qu'on reprend : on commence des chantiers sans savoir où sont les risques, et sans CLAUDE.md ni décisions pour guider l'agent.
- Un audit fait « à la main » par l'agent est une opinion datée : non reproductible, sans preuve systématique, sans moyen de mesurer l'évolution, et ses pistes se perdent faute de lien avec les chantiers qui les traitent.
- En faire un type de chantier réutilise ce qui existe déjà : spec signée (le périmètre est validé avant de fouiller), tranches, revue indépendante (les verdicts sans preuve sont écartés), bilan versionné et suites (EPIC-14 pour le dépôt compagnon, FEAT des suites pour `Fx`).
- Un ensemble plutôt qu'un chantier : type de chantier, agents, grilles, propositions, mesures et documentation sont des livrables séparables, de natures différentes (code, contenu des grilles, site) ; réunis, ils feraient un diff trop gros pour une revue utile.

Cadrage complet : discussion du 2026-11-28, résumée dans le §4.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné un projet installé avec atelier, quand on lance `/atelier:new` pour un audit, alors un chantier `AUDIT-n` est créé avec une spec d'audit (périmètre, grilles, profondeur, commandes autorisées, questions de départ), en `tdd: no`, et suit ensuite `sign`, `plan`, `build`, `review` et `close` sans commande dédiée ; à la signature, le périmètre (champ d'en-tête court), la version de chaque grille et le commit audité sont figés dans la spec, la grille composée est copiée dans le dossier du chantier, et la signature est refusée si la copie de travail a du code non commité.
- AC-2 : Étant donné un chantier `AUDIT` signé, quand l'agent tente d'écrire hors du dossier du chantier (y compris dans `CLAUDE.md`, `docs/` ou tout autre chemin habituellement libre) pendant une tranche d'évaluation, alors la garde le refuse ; seule la tranche marquée « Installation » au plan peut écrire ailleurs, uniquement dans les cibles des propositions (CLAUDE.md, dossier des décisions, fichier d'architecture sous `docs/`), et jamais dans le dépôt du code quand atelier vit dans un dépôt compagnon.
- AC-3 : Étant donné un audit mené avec n'importe quelle grille, quand on lance `atelier close-check`, alors il refuse un point de la grille sans verdict (conforme, défaut mineur, défaut majeur, défaut critique, non évalué), un « non évalué » sans raison (les points écartés au plan comptent comme « non évalué (sans objet) » avec la raison du plan), un point en défaut sans piste, et un bilan dont le tableau ou les stats ne concordent pas avec les fichiers de tranche ; le tableau récapitulatif, les stats et les sections par point sont produits par `atelier` à partir des fichiers de tranche, jamais écrits à la main.
- AC-4 : Étant donné un audit clos dont des points portent une piste, quand on liste les suites ouvertes, alors chaque piste y figure sous la forme `AUDIT-n/Fx`, y compris les pistes d'un point conforme, ordonnées par leur priorité ; un chantier ouvert avec `rel_origin: AUDIT-n/Fx` la ferme.
- AC-5 : Étant donné une tranche d'audit, quand l'`audit-verifier` la contre-vérifie, alors tout verdict sans preuve vérifiable au commit audité (emplacement `fichier:ligne`, commande et sortie) est signalé et doit être prouvé ou passé en « non évalué (preuve manquante) », et toute preuve qui cite la valeur d'un secret ou d'une donnée personnelle est signalée ; une modification des fichiers de tranche après la revue rend la revue périmée.
- AC-6 : Étant donné deux audits du même projet au même champ de périmètre, quand le second est clos, alors son bilan montre, pour chaque identifiant de point présent dans les deux, l'évolution par rapport au dernier audit `done` (jamais un audit abandonné), ainsi que celle des mesures de référence ; sur un périmètre différent, aucune comparaison n'est faite et le bilan dit pourquoi.
- AC-7 : Étant donné un audit dont le plan prévoit une tranche « Installation », quand on la mène, alors les propositions retenues (CLAUDE.md, architecture, décisions au statut « constatée », numérotées à l'installation) sont copiées ou fusionnées dans la racine atelier, section Process du CLAUDE.md préservée ; en compagnon, le CLAUDE.md installé dans le compagnon est injecté dans la session par le hook de démarrage.
- AC-8 : Étant donné un audit mené sur sa propre branche, quand on lance `atelier close-check`, alors il refuse toute modification non commitée hors du dossier du chantier, et tout fichier hors du dossier du chantier modifié par un commit de la branche de l'audit depuis le commit audité (fusions de la branche par défaut exclues, commits du compagnon jamais comptés), sauf les cibles de la tranche « Installation » ; un commit d'un collègue ou d'un autre chantier ne bloque jamais la clôture.
- AC-9 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit et contient une page « Auditer un projet », le catalogue des grilles, les nouveaux templates dans Référence > Templates, les identifiants `C` et `Q` dans la page Nomenclature, le statut « constatée » des décisions, et l'audit d'atelier par la grille `general` en exemple.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
**Un type de chantier, pas une commande.** `AUDIT` rejoint FEAT, FIX, REF, TEC, SPIKE et EPIC. Pas de `/atelier:audit` : `new`, `plan`, `build` et `review` s'adaptent au type. `SPIKE` ne convient pas (code jetable, alors qu'un audit n'écrit pas de code). `/atelier:init` propose un audit à la fin quand le projet a au moins un commit et du code hors `docs/`, sans CLAUDE.md ni décisions ; jamais sur un projet neuf.

**Cycle, sans TDD.**
- Spec : périmètre (général, domaine fonctionnel, partie de l'application, aspect), grilles, profondeur, commandes autorisées (lancer les tests, le build, un audit de dépendances), questions de départ. À la signature, la version de chaque grille et le commit audité sont figés : toutes les tranches évaluent ce commit, et les preuves y restent vérifiables. Les AC d'un audit portent sur l'audit lui-même (chaque point a un verdict et une preuve, chaque défaut a sa piste), jamais sur l'état du projet.
- Plan : les points de la grille sont répartis en **groupes** (ex. dépendances et sécurité, tests et maintenabilité, exploitation), et les groupes en tranches ; points sans objet écartés avec leur raison ; échantillonnage décidé et motivé au plan quand le dépôt est trop gros pour tout lire ; tranche finale « Installation » facultative, marquée par un terme du vocabulaire.
- Build : **les groupes d'une tranche sont évalués en parallèle**, une instance d'`auditor` par groupe ; les tranches se suivent, chacune avec sa revue et sa validation. Un audit général peut donc tenir en une seule tranche dont tous les groupes tournent en même temps, ou en plusieurs tranches quand on veut valider par étapes (et exploiter les réponses aux questions entre deux). La session principale lance une seule fois, en série et avant les groupes, les commandes autorisées par la spec, écrit `baseline.json` et transmet les sorties aux instances, qui ne relancent pas ces commandes (sinon sorties mêlées, tests instables, mesures faussées) ; elle écrit ensuite le fichier de tranche, `findings/<N>.md`, à partir de leurs retours. Un audit se mène sur une branche à lui.
- Revue : contre-vérification des preuves par l'`audit-verifier`. Pour un `AUDIT`, les fichiers de tranche, `proposals/`, `baseline.json` et les cibles écrites par la tranche « Installation » comptent comme le code d'un autre chantier pour toute la revue (tranche vide, fraîcheur, fichiers non commités). Une tranche n'est poussée qu'après sa revue.
- Clôture : le bilan seulement, aucune écriture dans le projet.

**Garde.** Pour un `AUDIT`, la règle du chantier passe avant les chemins libres (`freePaths`) : seul le dossier du chantier s'écrit (l'état d'atelier, `.atelier/`, reste réservé à la commande `atelier`). La tranche « Installation » ouvre en plus les seules cibles des propositions, qui restent inscriptibles jusqu'à la clôture pour que la revue du chantier puisse les faire corriger ; jamais le code du projet, ni le dépôt du code en compagnon. La garde n'intercepte que les outils d'édition : une commande autorisée (un `npm audit fix`, des instantanés de tests) peut modifier le projet par Bash ; `close-check` le rattrape (AC-8), en ne comptant que la branche de l'audit pour ne jamais bloquer sur le travail d'autrui.

**Le bilan est le rapport.** Synthèse courte ; tableau récapitulatif (un point par ligne, verdict, renvoi à sa section, stats ; évolution par rapport au dernier audit clos de même périmètre), produit par `atelier` à partir des fichiers de tranche ; une section par point (`### C12 · …`), copiée par `atelier` depuis les fichiers de tranche revus, concise, longueur selon ce qui a été trouvé : **Constat** (quoi et où), **Verdict et raison** (quel problème, dans quel cas), **Piste** (amélioration, type de chantier pressenti, effort, suite `Fx`), **Références** (facultatives ; les références génériques d'un point vivent dans la grille). Un point conforme sans piste tient en une ou deux lignes avec sa preuve. Puis les pistes hors grille, les questions restées ouvertes, les suites, et en fin de rapport les sections de tout bilan (livré vs spécifié pour les AC de l'audit, verdict de revue, verdict de l'utilisateur). Pas de note globale.

**Preuves.** Une preuve cite l'emplacement (`fichier:ligne`, commande et sortie) au commit audité. Elle ne cite jamais la valeur d'un secret ni une donnée personnelle : emplacement et nature seulement, valeur masquée. Une valeur repérée à la revue se corrige en réécrivant le commit de tranche, pas encore poussé ; si elle a déjà été poussée, l'utilisateur en est averti (la rotation du secret lui revient). Une hypothèse non prouvée devient « non évalué (preuve manquante) », l'hypothèse étant notée dans le constat.

**Suites.** Chaque piste a sa suite `AUDIT-n/Fx`, quel que soit le verdict, conforme compris. `Fx` se déclare à un seul endroit, dans la section du point (ou de la piste hors grille) ; la liste des suites en fin de rapport est calculée. Mécanisme du FEAT des suites, sans exception : le bilan reste la seule source, `rel_origin` ferme la suite. L'ordre (défauts critiques en tête) passe par un attribut de priorité générique des suites, à demander au FEAT des suites.

**Grilles (« contrôle technique »).**
- Versionnées dans le plugin (la grille composée est copiée dans le dossier du chantier à la signature : une mise à jour du plugin pendant l'audit ne la change pas), composables (`general` + `web` + `node`) ; un projet peut ajouter les siennes dans sa racine atelier. Chaque point dit quoi chercher, comment le prouver, et ses références génériques. Rédigées en anglais (langue pivot, comme les skills dans EPIC-14) ; le rapport est dans la langue du projet. La grille `general` définit ce qu'est un projet « en bon état » : sa rédaction est un livrable à part entière.
- Point de contrôle : identifiant `C12`, cité `AUDIT-n/C12`. Numérotation unique pour toutes les grilles du plugin (deux grilles ne partagent jamais un numéro) ; les grilles d'un projet numérotent à partir de `C1000`, sans doublon entre elles ; `close-check` refuse une composition où deux points partagent un identifiant. Un point qui change de sens change d'identifiant ; un identifiant n'est jamais réutilisé. Ce n'est pas un AC : un AC dit ce que le chantier doit livrer, un point évalue le projet.
- Verdicts : **conforme** (rien à corriger, piste possible), **défaut mineur** (à améliorer, sans urgence), **défaut majeur** (à corriger, à planifier), **défaut critique** (à traiter en priorité ; une information, pas un blocage), **non évalué** (raison obligatoire : accès, sans objet, hors échantillon, attente d'une réponse, preuve manquante). Le verdict mesure l'état, la piste est une information distincte : pas de verdict « conforme mais améliorable ».
- Comparaison : à identifiant de point égal, au même champ de périmètre (`scope:` de l'en-tête, court, ex. `general` ou un slug, figé à la signature), avec le dernier audit `done`. Une nouvelle version de grille ne casse pas la comparaison : les points communs se comparent, les autres sont signalés nouveaux ou retirés.

**Questions.** Identifiant `Qn`, cité `AUDIT-n/Q3`. Celles de départ se posent à la spec. Celles qui apparaissent pendant une tranche sont présentées à sa validation ; une réponse obtenue est intégrée dans cette même tranche avant sa validation, et les points qu'elle modifie repassent à l'`audit-verifier`. Sans réponse, le point est « non évalué (attente de la réponse Qn) » et la question reste ouverte dans le bilan. Une réponse arrivée après la clôture se traite par un nouvel audit ou une suite.

**Propositions et décisions découvertes.** Écrites dans `proposals/` du dossier du chantier : `CLAUDE.md` (avec glossaire métier), `architecture.md` pour un audit général ou `architecture-<périmètre>.md` (nom tiré de la spec), décisions. Une décision découverte a le statut « constatée » (ajouté au template de décision unitaire `adr.md` et au site ; date de l'audit, chantier d'origine `AUDIT-n`), cite sa preuve (fichiers, commits), et dit « raison introuvable » plutôt que d'inventer une raison plausible ; elle reçoit son numéro à l'installation, pour ne pas entrer en collision avec une décision créée entre-temps. L'installation se fait dans la tranche « Installation », fichier par fichier, dans la racine atelier (dossier des décisions, `docs/` pour l'architecture, CLAUDE.md), en fusionnant avec l'existant et en préservant la section Process du CLAUDE.md. Elle commite en nommant ses cibles (extension de la règle de commit par chemins d'EPIC-14). En compagnon, elle installe dans le compagnon, et ce CLAUDE.md doit être chargé dans les sessions sur le code : l'enfant choisit le mécanisme (variable de Claude Code, ou hook de démarrage qui injecte un renvoi vers le fichier plutôt que son contenu, pour ne pas le tronquer) ; la proposition au client passe par une PR dans un chantier dédié.

**Mesures de référence.** `baseline.json` dans le dossier du chantier, au commit audité : tests lancés et résultat, temps de build (indicatif, environnement noté), dépendances obsolètes ou vulnérables, fichiers les plus modifiés. Seules les commandes autorisées par la spec sont lancées.

**Agents.** Un seul agent `auditor` (lecture seule), une instance par groupe de points : l'expertise vit dans la grille, pas dans un personnage d'expert. Un agent `audit-verifier` (lecture seule) pour la revue, distinct du `reviewer` centré sur le code. Les deux ont leurs réglages de modèle et d'effort avec une valeur `recommandé (…)` (FEAT-27).

**Vocabulaire et nomenclature.** Verdicts, titres de sections, colonnes et marqueur de la tranche « Installation » lus par le code viennent de `VOCABULARY`. `C` et `Q` s'ajoutent à la page Nomenclature.

**Découpage.** Pas de branche d'intégration : chaque enfant livre quelque chose d'utilisable. Le premier livre donc un audit minimal mais complet (type, garde, agents, grille `general` réduite), pas un type de chantier vide ; les suivants l'enrichissent.

**Documentation.** Chaque enfant met à jour le site dans sa PR (nouveaux templates compris dans Référence > Templates) ; un enfant dédié présente l'audit dans son ensemble (page guide, catalogue des grilles inclus au build depuis le plugin, exemple réel d'audit d'atelier par la grille `general`, README).

**Ordre.** Après EPIC-14 (dépôt compagnon, injection par le hook) et le FEAT des suites (`Fx`, pas encore ouvert : à déclarer en dépendance par amendement dès qu'il a un identifiant), avant l'EPIC du tableau de bord des chantiers.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- Une note globale du projet.
- Des grilles autres que `general` (`security`, `observability`, `web`…) : chantiers ultérieurs.
- La configuration d'atelier (`.claude/atelier.json`) : rôle de `/atelier:init`.
- La correction des défauts trouvés : chaque suite devient son propre chantier.
- L'installation dans un dépôt client géré par compagnon : PR proposée au client dans un chantier dédié.
- Des agents spécialisés par domaine (« expert sécurité ») : l'expertise passe par les grilles.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-30 : `integration_branch` devient `epic_delivery: by_lot`, à sens égal. Pourquoi : rupture de format de FEAT-152 (ADR 0080) ; la livraison lot par lot ne change pas.
- 2026-12-31 : clé `tdd` retirée de l'en-tête, parce que la spec ne porte plus aucun réglage de conduite (FEAT-147, ADR 0071).
