---
id: EPIC-135
type: EPIC
title: Atelier avec d'autres agents que Claude Code
status: signed
branch: claude/hopeful-albattani-vgsrw3
integration_branch:  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-23
signed_by: Opack
signed_at: 2026-12-23
spec_reviewed_at: 2026-12-23
---

# EPIC-135 Atelier avec d'autres agents que Claude Code

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-135` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->

Un développeur mène un chantier atelier du début à la fin (spec signée, plan, tests, code, revue, clôture) avec **GitHub Copilot** ou **Codex**, comme avec Claude Code : mêmes documents, même CLI, mêmes règles, et une seule installation d'atelier par agent, qui sert toutes ses formes prises en charge (terminal, éditeur, application de bureau). Un chantier commencé avec un agent peut se continuer avec un autre, puisque son état vit dans git et dans ses documents.

Cas d'usage visé : intervenir chez un client qui a retenu un autre agent que Claude Code.

C'est fini quand un chantier réel a été mené de bout en bout avec chacun des deux agents, et que le site dit, pour chacun, ce qui est garanti et ce qui ne l'est pas.


## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->

Atelier ne s'installe aujourd'hui que dans Claude Code. Chez un client qui impose un autre agent, la méthode est inutilisable, alors que l'essentiel est déjà indépendant de l'agent : la méthode, les documents, la CLI Node sans dépendance et les décisions des hooks, écrites en fonctions pures (ADR 0026).

Ce qui est propre à Claude Code (inventaire du 2026-12-23) :
- **le paquet** : `plugin.json` et ses options, `marketplace.json`, `hooks.json` ;
- **les entrées et sorties des hooks** : noms d'outils (`Edit`, `Write`), champ `file_path`, JSON de réponse ;
- **le câblage des 20 skills et des 8 agents** : `${CLAUDE_PLUGIN_ROOT}`, `$ARGUMENTS`, `${user_config.*}`, `disable-model-invocation`, outils `Skill`, `Agent` et `SendMessage`, en-têtes `tools`, `model` et `effort` ;
- **les modèles** : `sonnet`, `opus`, `haiku` et `fable`, en dur dans `lib/agent-settings.mjs` ;
- **les textes et les emplacements** : 80 mentions de `/atelier:…` dans `lib/`, la section Process dans `CLAUDE.md`, le marqueur `(Claude)` des entrées écrites par l'IA dans `decisions.md` et dans les amendements de la spec (la CLI lit ces derniers) ;
- **le démarrage de session** : le hook `SessionStart` rappelle le chantier actif et, en compagnon, injecte la section Process ;
- **l'accès au compagnon** hors du projet, par `permissions.additionalDirectories` de `.claude/settings.local.json` ;
- **le confort** : bandeau d'état, pied de réponse, titre de session.

Le risque principal est une **fausse sécurité**. Essai du 2026-12-23 : sans chantier actif, `atelier hook-guard` refuse une écriture de code au format de Claude Code, mais laisse passer sans aucun message la même écriture au format `apply_patch` de Codex, parce qu'il n'y trouve pas de `file_path`. Recopier les hooks tels quels donnerait une garde qui ne garde rien.

Plusieurs chantiers plutôt qu'un seul : le cœur se rend neutre une fois, puis chaque agent se livre et s'éprouve séparément.


## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné un dépôt de code doté d'un compagnon, quand un chantier réel est mené de `new` à `close` avec Copilot, alors ses documents passent les mêmes contrôles de la CLI qu'un chantier mené avec Claude Code, et atelier n'a ajouté ni modifié aucun fichier versionné du dépôt de code, ni n'y est cité (ADR 0021) (vérifié hors test : le chantier et sa PR sont cités au bilan de l'EPIC, avec le système et la version de l'agent) (SB3).
- AC-2 : Étant donné le même dépôt, quand un chantier réel est mené de `new` à `close` avec Codex, alors il en va de même (vérifié hors test, comme AC-1).
- AC-3 : Étant donné un chantier commencé avec un des trois agents, quand il est repris avec un autre, alors `atelier status --json` y donne le même état et la même étape suivante, sans modification des documents ; seule la syntaxe de la commande affichée peut différer (SD4).
- AC-4 : Étant donné une écriture que la garde refuse dans Claude Code (code sans spec signée, test figé, champ de la spec réservé à la CLI, spec signée sans amendement, ADR figé, chemin sensible, état d'atelier), quand Copilot ou Codex la tente par son outil d'édition, qu'il crée, modifie, supprime ou déplace le fichier, alors elle est refusée avec le même motif (SD6).
- AC-5 : Étant donné un appel de l'outil d'édition d'un agent pris en charge dont le hook ne sait pas lire les fichiers visés, quand la garde s'exécute dans un projet atelier, alors elle refuse l'écriture en disant pourquoi ; elle ne la laisse jamais passer en silence.
- AC-6 : Étant donné des contrôles rouges, quand Copilot ou Codex termine son tour, alors l'agent est renvoyé au travail avec l'échec ; si l'agent ne le permet pas, le site le dit, et la CLI refuse toujours de clore (SD1).
- AC-7 : Étant donné une étape qui prescrit un sous-agent (`implementer`, `reviewer`…), quand elle est menée avec Copilot ou Codex, alors ce sous-agent s'exécute dans un contexte séparé, avec le modèle et l'effort réglés pour cet agent ; un réglage que l'agent ne permet pas prend la valeur de la session, et le site le dit (SD3).
- AC-8 : Étant donné une commande réservée à l'utilisateur (`sign`, `close`, `adr`, `off`, `autopilot`, `init`, `move`), quand l'agent n'a pas reçu de demande de l'utilisateur, alors il ne peut pas la lancer comme skill de lui-même ; si l'agent ne sait pas réserver une skill, l'adaptateur ne la livre pas comme skill et le site indique comment l'utilisateur la mène lui-même (ADR 0013) (SB2).
- AC-9 : Étant donné un message de la CLI qui cite une commande d'atelier, quand il s'affiche dans Copilot ou Codex, alors la commande est écrite dans la syntaxe de cet agent.
- AC-10 : Étant donné le site, quand on lit la page d'installation, alors elle décrit pour chaque agent pris en charge l'installation, la mise à jour et un essai manuel de la garde à faire après l'installation, avec un tableau des garanties et des limites de chacun, forme par forme (terminal, éditeur, application de bureau, cloud) : version éprouvée, et cas où la garde ne s'exécute pas (délai dépassé, Node introuvable, hooks désactivés, outil d'édition non couvert) (SD7).
- AC-11 : Étant donné Claude Code, quand l'EPIC est clos, alors son usage n'a rien perdu : `npm test` est vert, les commandes, les hooks et les options restent disponibles, et un projet ou un compagnon existant fonctionne sans changer d'emplacement ni de configuration (SB1).
- AC-12 : Étant donné les formes locales que la spec déclare prises en charge après les SPIKE (terminal compris), quand on y ouvre un projet où atelier est installé pour cet agent, alors la garde refuse une écriture de code sans chantier signé, la fin de tour se conduit comme le dit AC-6 et un sous-agent s'exécute comme le dit AC-7, sans code propre à cette forme (vérifié hors test, à la main ; système et versions cités au bilan de l'EPIC) (SD8).


## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

**Un seul cœur, un adaptateur mince par agent.** La CLI, ses règles, les documents et la méthode restent uniques (ADR 0026). Un adaptateur ne contient que ce que l'agent impose : paquet, câblage des hooks, en-têtes des skills et des agents, noms des modèles, syntaxe des commandes. Aucune règle d'atelier n'y vit. Pas de fork.

**On adapte à l'agent, pas au modèle ni à son hébergeur.** Atelier n'appelle jamais un modèle : il se branche sur l'outil qui l'appelle. Claude Code servi par Amazon Bedrock ou Google Vertex AI reste Claude Code et ne demande pas d'adaptateur.

**Éprouver avant de construire.** Ordre : les deux `SPIKE` (Copilot, Codex), puis le cœur, puis les adaptateurs ; le cœur se conçoit ainsi pour deux agents réels (SD2). Un SPIKE vérifie sur l'outil réel et mène `write-tests` puis `build` sur un petit sujet. L'utilisateur crée le compte Copilot et le compte Codex avant les SPIKE. Les informations réunies le 2026-12-23 viennent de résultats de recherche : elles orientent les SPIKE et ne prouvent rien.

Conditions du « on y va », toutes requises :
- la garde peut refuser une écriture avant qu'elle ait lieu ;
- un sous-agent s'exécute dans un contexte séparé ;
- une commande réservée ne peut pas être lancée comme skill par l'agent, ou peut ne pas être livrée comme skill (AC-8) ;
- skills, agents et hooks s'installent au niveau de l'utilisateur, sans fichier versionné chez le client ;
- l'agent peut écrire dans un compagnon hors du projet, et le pousser (ADR 0018) (SB3).

Un agent qui échoue sort de l'EPIC par un amendement, et l'EPIC se poursuit avec l'autre ; si les deux échouent, l'EPIC est abandonné.

Le SPIKE répond aussi à ces questions, sans qu'elles arrêtent l'agent :
- renvoi au travail en fin de tour, et hook de démarrage de session ;
- liste des outils d'édition et de leurs champs, dans chaque forme ; comportement quand un hook dépasse son délai (Copilot laisserait passer l'écriture) ;
- sous-agents : où l'utilisateur règle modèle et effort (un ADR si l'agent n'a pas d'équivalent des options du plugin, ADR 0032) ; si un relecteur peut être en lecture seule autrement que par consigne, ce que demande l'ADR 0036 pour `test-reviewer` (un sous-agent Codex hériterait des permissions de la session) ; leur installation, un plugin Codex n'en livrant pas (SD3) ;
- à quel signal la CLI, lancée par le shell de l'agent, reconnaît celui-ci (SD4) ;
- politiques d'entreprise qui coupent plugins ou hooks.

**Un adaptateur par agent, pas par forme.** Terminal, éditeur et application de bureau d'un même agent partagent son adaptateur ; aucun code propre à une forme n'est écrit. Le terminal est la référence, éprouvée en entier ; les autres formes locales (Copilot dans VS Code et son application, extension d'éditeur Codex et son application de bureau en local) sont vérifiées sur la garde, la fin de tour et les sous-agents. À l'issue des SPIKE, la liste des formes prises en charge s'écrit dans cette spec par un amendement ; une forme où la garde ne tourne pas n'en fait pas partie (SD8). Le cloud des deux agents est éprouvé aux SPIKE et documenté, sans être promis.

**Hooks : une entrée commune.** La CLI traduit l'appel de chaque agent vers une même forme, que lisent `decideWrite` et `decideStop` : opération (créer, réécrire, modifier, supprimer, déplacer), fichiers visés, contenu proposé, dossier courant. Un déplacement vise ses deux chemins (SD6). Un appel d'édition peut viser plusieurs fichiers ; un seul fichier refusé refuse l'appel. Les hooks ne font que lancer `atelier hook-*` (ADR 0026). La garde reste un garde-fou, pas une barrière (ADR 0004).

**Une seule source pour les skills et les agents.** Leur texte n'est écrit qu'une fois ; les versions propres à chaque agent en sont générées, et un test vérifie qu'elles sont à jour. L'installation reste sans `npm install`.

**Emplacements inchangés, marqueur neutre.** `.claude/atelier.json` et le registre des compagnons restent où ils sont, pour tous les agents (ADR 0020 et 0032) : les déplacer rendrait la garde muette sur un projet pas encore corrigé (SB1). Seul le marqueur `(Claude)` prend un nom indépendant de l'agent : une rupture de format annoncée (ADR 0037), avec une correction à la main dans les chantiers en cours ; les chantiers clos ne se réécrivent pas.

**Commandes affichées.** Dans les sorties JSON de la CLI, la commande suivante reste un identifiant stable ; seul le texte affiché est traduit dans la syntaxe de l'agent, celle de Claude Code quand l'agent n'est pas reconnu. Les documents versionnés gardent une forme indépendante de l'agent (SD4).

**Consignes de départ.** Le rappel de `SessionStart` est porté partout où l'agent le permet ; sinon le site le dit. Hors compagnon, la section Process n'est écrite que dans un seul fichier, `CLAUDE.md` ou `AGENTS.md`, l'autre y renvoyant ; le premier enfant qui y touche choisit lequel, l'ajoute aux chemins libres et à `atelier check-process` (SD5).

**Règles durables.** Trois règles de ce cadre s'imposeront aux adaptateurs suivants : un adaptateur ne porte aucune règle, skills et agents ont une source unique, la garde refuse ce qu'elle ne sait pas lire. Le premier enfant qui en applique une propose son ADR (ADR 0014) (SD9).

**Chez un client.** Rien de ce que pose un adaptateur dans son dépôt ne cite atelier (ADR 0021) : en mode compagnon, skills, agents et hooks s'installent au niveau de l'utilisateur.

**Confort non porté.** Bandeau d'état, pied de réponse et titre de session restent propres à Claude Code. L'autopilot n'est porté que si le SPIKE montre que l'agent le permet simplement.

**Pas de branche d'intégration.** Chaque enfant est utile seul et rejoint directement la branche par défaut.

**Chantiers ouverts à surveiller.** FEAT-110 (sortie du bandeau), FEAT-134 (modèle et effort par tranche), REF-131 (skills allégées), FEAT-62 et FEAT-63 (langues) touchent les mêmes fichiers : le plan en fixe l'ordre.


## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->

- **Mistral Vibe** : EPIC ou chantier suivant, quand un client réel le demandera. Rien dans le cadre ne doit l'empêcher.
- **Cursor, Grok Build, Gemini CLI, Kiro, OpenCode** : non prévus.
- **Copilot dans JetBrains, Visual Studio, Eclipse et Xcode** : d'après la documentation de GitHub, les hooks n'y tournent pas ou n'y sont pas annoncés ; sans eux, ni garde ni contrôle de fin de tour. À revoir si GitHub les y ajoute.
- **Garantir le cloud de Copilot et de Codex** : éprouvé et documenté seulement.
- **Faire travailler plusieurs agents sur un même chantier au même moment** (Claude Code écrit, Codex relit) : idée à reprendre une fois les deux adaptateurs livrés.
- **Brancher Claude Code sur un modèle autre que Claude** par une passerelle.
- **Obtenir la même qualité de travail d'un modèle à l'autre** : atelier garantit le process, pas le modèle.


## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-31 : clé `tdd` retirée de l'en-tête, parce que la spec ne porte plus aucun réglage de conduite (FEAT-147, ADR 0071).
