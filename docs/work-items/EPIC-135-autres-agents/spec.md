---
id: EPIC-135
type: EPIC
title: Atelier avec d'autres agents que Claude Code
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: claude/hopeful-albattani-vgsrw3
integration_branch:  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-23
signed_by:
signed_at:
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
- **le câblage des 21 skills et des 8 agents** : `${CLAUDE_PLUGIN_ROOT}`, `$ARGUMENTS`, `${user_config.*}`, `disable-model-invocation`, outils `Skill`, `Agent` et `SendMessage`, en-têtes `tools`, `model` et `effort` ;
- **les modèles** : `sonnet`, `opus`, `haiku` et `fable`, en dur dans `lib/agent-settings.mjs` ;
- **les textes et les emplacements** : 80 mentions de `/atelier:…` dans `lib/`, `.claude/atelier.json`, le registre des compagnons dans `~/.claude`, la section Process dans `CLAUDE.md`, le marqueur `(Claude)` de `decisions.md`, lu par la CLI ;
- **le confort** : bandeau d'état, pied de réponse, titre de session.

Le risque principal est une **fausse sécurité**. Essai du 2026-12-23 : sans chantier actif, `atelier hook-guard` refuse une écriture de code au format de Claude Code, mais laisse passer sans aucun message la même écriture au format `apply_patch` de Codex, parce qu'il n'y trouve pas de `file_path`. Recopier les hooks tels quels donnerait une garde qui ne garde rien.

Plusieurs chantiers plutôt qu'un seul : le cœur se rend neutre une fois, puis chaque agent se livre et s'éprouve séparément.


## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné un dépôt où atelier est installé, quand un chantier réel est mené de `new` à `close` avec Copilot, alors ses documents passent les mêmes contrôles de la CLI qu'un chantier mené avec Claude Code (vérifié hors test : le chantier et sa PR sont cités au bilan de l'EPIC).
- AC-2 : Étant donné le même dépôt, quand un chantier réel est mené de `new` à `close` avec Codex, alors il en va de même (vérifié hors test, comme AC-1).
- AC-3 : Étant donné un chantier commencé avec un des trois agents, quand il est repris avec un autre, alors `atelier status` y donne le même état et la même étape suivante, sans modification des documents.
- AC-4 : Étant donné un projet sans chantier signé actif, quand Copilot ou Codex écrit un fichier de code par son outil d'édition, alors l'écriture est refusée avec le motif d'atelier ; il en va de même d'un test figé et des champs de la spec réservés à la CLI.
- AC-5 : Étant donné un appel de l'outil d'édition d'un agent pris en charge dont le hook ne sait pas lire les fichiers visés, quand la garde s'exécute dans un projet atelier, alors elle refuse l'écriture en disant pourquoi ; elle ne la laisse jamais passer en silence.
- AC-6 : Étant donné des contrôles rouges, quand Copilot ou Codex termine son tour, alors l'agent est renvoyé au travail avec l'échec ; si l'agent ne le permet pas, le site le dit et la CLI refuse toujours d'enregistrer la revue et de clore.
- AC-7 : Étant donné une étape qui prescrit un sous-agent (`implementer`, `reviewer`…), quand elle est menée avec Copilot ou Codex, alors ce sous-agent s'exécute dans un contexte séparé, avec le modèle et l'effort réglés pour cet agent.
- AC-8 : Étant donné une commande réservée à l'utilisateur (`sign`, `close`, `adr`), quand l'agent n'a pas reçu de demande de l'utilisateur, alors il ne peut pas la lancer de lui-même, ou, si l'agent ne permet pas de l'interdire, le site le signale comme une limite (ADR 0013).
- AC-9 : Étant donné un message de la CLI qui cite une commande d'atelier, quand il s'affiche dans Copilot ou Codex, alors la commande est écrite dans la syntaxe de cet agent.
- AC-10 : Étant donné le site, quand on lit la page d'installation, alors elle décrit l'installation et la mise à jour pour chaque agent pris en charge, avec un tableau des garanties et des limites de chacun, forme par forme (terminal, éditeur, application de bureau, cloud).
- AC-11 : Étant donné Claude Code, quand l'EPIC est clos, alors son usage n'a rien perdu : `npm test` est vert et les commandes, les hooks et les options restent disponibles.
- AC-12 : Étant donné une forme prise en charge d'un agent autre que son terminal (Copilot dans VS Code, application Copilot, extension d'éditeur Codex, application de bureau Codex en local), quand on y ouvre un projet où atelier est installé pour cet agent, alors une écriture de code sans chantier signé y est refusée et `status` s'y lance, sans adaptateur propre à cette forme (vérifié hors test, à la main, résultat cité au bilan de l'EPIC).


## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

**Un seul cœur, un adaptateur mince par agent.** La CLI, ses règles, les documents et la méthode restent uniques (ADR 0026). Un adaptateur ne contient que ce que l'agent impose : paquet, câblage des hooks, en-têtes des skills et des agents, noms des modèles, syntaxe des commandes. Aucune règle d'atelier n'y vit. Pas de fork.

**On adapte à l'agent, pas au modèle ni à son hébergeur.** Atelier n'appelle jamais un modèle : il se branche sur l'outil qui l'appelle. Claude Code servi par Amazon Bedrock ou Google Vertex AI reste Claude Code et ne demande pas d'adaptateur.

**Éprouver avant de construire.** Pour chaque agent, un `SPIKE` précède tout développement : il vérifie sur l'outil réel les hooks (refus d'une écriture, renvoi en fin de tour), les sous-agents (contexte, modèle, effort, droits, imbrication), les skills réservées à l'utilisateur, l'installation, et mène `write-tests` puis `build` sur un petit sujet. Il conclut par « on y va » ou « on s'arrête ». Les informations réunies le 2026-12-23 viennent de résultats de recherche, pas des outils : elles orientent le SPIKE et ne prouvent rien. Celles à vérifier en premier :
- Codex : un plugin ne livre pas de sous-agents, et un sous-agent hérite des permissions de la session, donc un relecteur ne serait en lecture seule que par consigne ;
- Copilot : renvoi de l'agent au travail en fin de tour ; format des hooks compatible avec celui de Claude Code, mais noms d'outils et champs qui peuvent différer entre le terminal et VS Code ; un hook qui dépasse son délai laisse passer l'écriture ;
- Codex : configuration partagée entre le terminal et l'extension d'éditeur ; plugins dans l'extension et hooks dans le cloud non confirmés.

Le compte Copilot et le compte Codex nécessaires sont créés par l'utilisateur avant le SPIKE de chaque agent.

**Un adaptateur par agent, pas par forme.** Terminal, éditeur et application de bureau d'un même agent partagent son adaptateur ; aucun code propre à une forme n'est écrit. Le terminal est la référence, éprouvée en premier et en entier ; les autres formes locales sont vérifiées sur la garde, le renvoi en fin de tour et les sous-agents. Le SPIKE dit lesquelles tiennent ; une forme où les hooks ne tournent pas n'est pas prise en charge, et le site le dit. Le cloud des deux agents est éprouvé au SPIKE et documenté, sans être promis.

**Hooks : une entrée commune.** Chaque adaptateur traduit l'appel de son agent vers une même forme (fichiers visés, contenu proposé, dossier courant), que lisent `decideWrite` et `decideStop`. Un appel d'édition peut viser plusieurs fichiers ; un seul fichier refusé refuse l'appel. La garde reste un garde-fou, pas une barrière (ADR 0004).

**Une seule source pour les skills et les agents.** Leur texte n'est écrit qu'une fois ; les versions propres à chaque agent en sont générées, et un test vérifie qu'elles sont à jour. L'installation reste sans `npm install`.

**Formats neutres.** Le marqueur `(Claude)` et les emplacements propres à Claude Code (`.claude/atelier.json`, registre des compagnons) prennent un nom indépendant de l'agent, en une seule rupture annoncée (ADR 0037). Elle demande un ADR, puisque l'ADR 0032 nomme `.claude/atelier.json`, et une correction à la main dans les projets et compagnons existants.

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
