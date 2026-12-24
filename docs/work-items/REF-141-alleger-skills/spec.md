---
id: REF-141
type: REF
title: Alléger les skills et les agents
status: draft
tdd: no
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: ref/REF-141-alleger-skills
created_at: 2026-12-24
signed_by:
signed_at:
rel_parent: EPIC-131
rel_replaces: REF-131
rel_depends_on: FEAT-134
rel_origin: FEAT-133/F2
---

# REF-141 Alléger les skills et les agents

<!-- Règle d'or : le comportement ne change pas. S'il change, c'est un FEAT ou un FIX. -->

## 1. Périmètre
<!-- Modules, fichiers, couches concernés. Hors périmètre explicite. -->
Lot 3 d'EPIC-131, dont le cadre (§4) s'applique. Ce chantier reprend REF-131, abandonné à cause de la collision de son numéro avec celui de l'EPIC ; les points `SB1` et `SD1` à `SD10` cités ici viennent de la relecture de REF-131.

**Dans le périmètre**
- Les 21 `plugins/atelier/skills/*/SKILL.md`, d'abord les neuf qui dépassent 10 Ko : `build`, `review`, `close`, `write-tests`, `new`, `init`, `plan`, `autopilot`, `sign`.
- Les 8 `plugins/atelier/agents/*.md`, d'abord les deux qui dépassent 10 Ko : `reviewer` et `implementer`, dont le paragraphe des preuves (FEAT-133/F2).
- Les fichiers de cas ajoutés à côté des skills (`skills/<skill>/<cas>.md`, voir §3).
- Le passage dans la CLI d'une règle encore tenue par la prose, à résultat identique (ADR 0026), quand il raccourcit une skill ou un agent. Chaque règle déplacée est nommée au plan ou dans `decisions.md`, et testée.
- Les renvois entre skills : `/atelier:plan` §5 étape 4, `/atelier:new` §3, §6 et §7, `/atelier:review` §1 et §3, `/atelier:close` §2, `/atelier:use` §2 et §3, et les règles d'étiquette et de scission de `/atelier:write-tests`. Certains sont aussi cités par la CLI, `templates/decisions.md` et des tests. L'inventaire de chaque fichier (§4) complète cette liste (SD4).
- Les tests qui lisent le texte des skills et des agents : seul le fichier lu peut changer, jamais ce qui est vérifié.
- Les tests de plafond, de liens et de variables des fichiers de cas (AC-1, AC-2, AC-5), et la règle correspondante dans `CLAUDE.md`, qui dit comment relever un plafond.
- Les pages du site que le chantier rend fausses.

**Hors périmètre**
- Les préalables refusés par les commandes (TEC-102), sauf s'il est abandonné d'ici là.
- L'en-tête des skills et des agents (`description`, `argument-hint`, `disable-model-invocation`, `model`, `effort`, `tools`) : il décide quand et comment ils se lancent (SD10).
- La traduction des skills en anglais (EPIC-14, lot 6), qui vient après.
- Tout changement de comportement, sauf le retrait de cas très limites validé par l'utilisateur (§4). Une incohérence trouvée en route est consignée dans `decisions.md` et devient une suite, sauf décision de l'utilisateur.

## 2. Pourquoi maintenant
<!-- La douleur, si possible mesurable : bugs récurrents, temps perdu, duplication, feature bloquée.
Question si manquant : quel bénéfice concret, et pour quand ? -->
Les skills et les agents grossissent à chaque chantier :

| | Skills, octets | Skills et agents, mots |
|---|---|---|
| 2026-11-25 | 63 464 | |
| 2026-12-08 | 149 579 | |
| 2026-12-23, `a421f42` (référence d'EPIC-131) | 237 084 | 46 338 |
| 2026-12-24, `dc86bc8` | 264 693 | 53 492 |

`build` dépasse 5 400 mots ; `review`, `close`, `write-tests` et `new` en font 3 900 à 4 900, l'agent `reviewer` 3 300. Un cycle complet dans une session les cumule. Une consigne noyée dans un paragraphe de 2 000 caractères se suit moins bien, et chaque retouche se relit plus cher.

Causes relevées :
- **Cas rares chargés à chaque lancement** : compagnon, EPIC, branche d'intégration, SPIKE. À la référence, dans `close`, les paragraphes qui citent EPIC pesaient 14 Ko sur 23.
- **Redites** entre skills (19 Ko de lignes strictement identiques à la référence, préambule et « Fin d'étape » surtout) et dans une même skill (sollicitations, supervision, écart au plan).
- **Rappels de ce que la CLI dit déjà** : liste des motifs de refus de `set-reviewed`, `freeze-tests` ou `close-check`, alors que la commande affiche le motif.
- **Justifications** mêlées aux consignes.

## 3. État actuel → état cible
<!-- Ce qui existe, ce qu'on veut obtenir. -->
**Aujourd'hui** : un seul fichier par skill et par agent, tous cas confondus.

**Cible** : `SKILL.md` porte le chemin courant. **La norme** : une spécificité ne se charge que dans le cas qu'elle concerne. La liste des spécificités est fermée (SD1) : le **type** de chantier (EPIC, SPIKE, FIX, REF, TEC, FEAT), le **compagnon** et la **branche d'intégration**. N'en sont pas, et restent dans le fichier principal : le niveau de supervision, le TDD, la portée de la revue, et les blocs communs du levier 5, même quand une de leurs lignes ne vaut que pour l'autopilot ou le compagnon. Cinq leviers :
1. **Isoler les spécificités** dans `skills/<skill>/<cas>.md`, selon les règles ci-dessous. Seule reste sur place une spécificité plus courte que le renvoi qui la remplacerait.
2. **Densifier** : une consigne par puce, une seule formulation par règle dans un même fichier, phrases courtes.
3. **Supprimer les redites de la CLI**, seulement quand la commande affiche déjà le motif et quoi faire (vérifié dans le code) ; ce que la skill ajoute (qui décide, où renvoyer) reste.
4. **Passer dans la CLI** une règle encore tenue par la prose, quand c'est plus court que de mieux l'écrire (ADR 0026, cadre d'EPIC-131).
5. **Condenser les blocs communs** (préambule, « Fin d'étape », modèle et effort) en une version courte et identique partout. Ils ne sont pas sortis dans un fichier partagé : utiles à chaque lancement, ils coûteraient une lecture de plus sans alléger le contexte.

**Règles des fichiers de cas**
- *Condition* : `SKILL.md` garde la condition exacte et l'ordre de lire le fichier avant de poursuivre. Elle se lit dans une valeur de la CLI, dans l'en-tête de la spec, ou dans un choix fait plus haut dans la même skill (type choisi dans `/atelier:new`, compagnon choisi dans `/atelier:init`) (SD2).
- *Agents* : la skill qui lance un agent lui donne le chemin du fichier de cas qui s'applique ; l'agent n'évalue pas la condition lui-même.
- *Chemin* : une seule forme, `"${CLAUDE_PLUGIN_ROOT}/skills/<skill>/<cas>.md"`, écrite dans `SKILL.md`. Si la lecture échoue, l'agent s'arrête et le dit ; il ne poursuit jamais sans le fichier. Si l'essai du pilote montre une lecture gênée, une commande de la CLI affiche le fichier, comme `atelier template` (SD3).
- *Variables* : une ligne qui porte `$ARGUMENTS`, `${user_config.…}` ou `${CLAUDE_PLUGIN_ROOT}` reste dans `SKILL.md`. Claude Code ne les remplace que là ; ailleurs, `atelier agent-settings` lirait une option réglée comme non réglée, sans avertir (SB1).
- *Renvois* : une section citée par une autre skill garde son numéro et son contenu dans `SKILL.md`, ou le renvoi nomme directement le fichier de cas qui la porte. FEAT-119 (RD30) avait écarté le renvoi au `SKILL.md` d'une autre skill, lu hors du mécanisme des skills ; un fichier de cas, lui, est fait pour être lu ainsi (SD4).

Une justification reste quand elle empêche une erreur prévisible (« jamais `git pull`, qui rebase avec `pull.rebase=true` »). Elle part quand elle raconte l'histoire de la règle.

## 4. Preuve de non-régression
<!-- Tests existants qui couvrent la zone ; tests de caractérisation à ajouter AVANT de toucher au code ; vérifications manuelles restantes.
Question si manquant : les tests actuels détecteraient-ils une régression ici ? -->
Les tests actuels ne vérifient que la présence de quelques commandes et formes : ils ne détecteraient pas la perte d'une règle. D'où trois preuves, pour chaque skill ou agent de plus de 10 Ko :
- **Inventaire des règles**, dressé sur l'ancien texte avant la réécriture : condition, consigne, interdit, valeur, exception, chacune numérotée. Après réécriture, chaque ligne reçoit son emplacement, ou « retirée » avec sa raison (redite, dite par la CLI avec `fichier:ligne`, histoire, cas très limite).
- **Relecture indépendante** : un sous-agent qui n'a pas réécrit compare l'ancien et le nouveau texte, dans les deux sens (règle perdue, règle inventée ou durcie).
- **Mises en situation** : au moins cinq situations par fichier, cas rares compris (tranche reprise en `light`, revue obsolète, enfant d'EPIC, compagnon…). Un sous-agent neuf y répond avec l'ancien texte, un autre avec le nouveau. Ce dernier ne reçoit que `SKILL.md` : on note s'il ouvre le bon fichier de cas, et aucun dans le cas courant. Un écart se rejoue une fois avant analyse, puis il est expliqué ou corrigé. Après le pilote, l'utilisateur fixe le nombre de situations des fichiers suivants (SD8).

Pour les fichiers plus petits : inventaire et relecture seulement. Pour une règle passée dans la CLI : un test par cas, et l'inventaire cite ce test.

**Lieu des preuves** : un fichier par skill ou agent, `inventory/<nom>.md` dans le dossier du chantier, commité par `atelier commit-docs` : règles et emplacement, situations, écarts expliqués. Les réponses brutes ne sont pas gardées (SD7).

**Référence** : l'ancien texte est celui du dernier commit de `main` fusionné dans la branche avant la tranche 1. Son hash est noté dans `decisions.md` ; il comprend donc le lot 1 d'EPIC-131, et le lot 2 s'il est livré. Une fusion de `main` qui touche ensuite une skill ou un agent ajoute ses règles à l'inventaire de ce fichier (SD10). Elle ne sert pas à mesurer le gain : la taille se compare au dernier `main` fusionné, qui contient déjà les ajouts des autres chantiers (AC-2).

**Passe de couverture finale**, à la revue du chantier : une relecture indépendante de l'ensemble, fichier par fichier, fichiers de cas compris, compare la version livrée à la référence, complétée par les fusions de `main`, et valide que les mêmes cas sont couverts. Elle ne se contente pas des inventaires : elle repart des deux textes.

**Cas très limites** : un cas tiré par les cheveux, ou qui n'est pas un vrai risque, peut être retiré. Jamais en silence : chacun est présenté à l'utilisateur à la revue de sa tranche, avec la règle d'origine, le scénario où elle servait et ce qui arrive sans elle ; il décide, et `decisions.md` le consigne. Ne sont jamais candidats : les accords réservés à l'utilisateur, le gel des tests, la protection des données et de l'historique git, la neutralité chez le client, et toute règle portée par un ADR en vigueur. Un retrait se reporte sur les pages du site qui décrivent le cas et s'annonce au bilan (SD9).

## 5. Stratégie
<!-- Étapes petites et réversibles, chacune fusionnable seule.
Question si manquant : peut-on découper pour que chaque étape soit fusionnable seule ? -->
Le plan s'écrit après la fusion sur `main` de FEAT-134, qui permet d'y fixer le modèle de chaque tranche, et du lot 2 d'EPIC-131 (documents courts), sauf si l'utilisateur change l'ordre des lots. Il fusionne d'abord `main` dans la branche.

Un pilote d'abord, puis des groupes, chacun utilisable seul :
1. `review`, l'une des plus grosses : elle fixe la méthode, les blocs communs condensés et la mesure du gain. Elle comprend un essai dans un autre projet, plugin installé hors de ce projet, à la main et par l'autopilot : le fichier de cas se lit sans demande de permission ni refus (SD3). Point d'arrêt : l'utilisateur juge le résultat avant la suite.
2. `write-tests` et `build`.
3. `close` et `new`.
4. `init`, `plan`, `autopilot` et `sign`.
5. Les douze autres skills.
6. Les huit agents, les tests de plafond et la règle dans `CLAUDE.md`.

La règle de plafond et de chargement des spécificités à la demande s'impose aux chantiers suivants : ADR à proposer au plan.

## 6. Risques
<!-- Ce qui peut casser, impact données, performance, migration. Optionnel. -->
- **Texte condensé jusqu'à l'obscurité** : moins de mots ne veut pas dire condensé (EPIC-131, §4) ; la clarté l'emporte sur le chiffre.
- **Règle perdue en silence** : le risque principal, couvert par le §4.
- **Fichier de cas non lu**, par oubli ou faute de droit : essai du pilote hors de ce dépôt ; la condition et l'ordre de lecture sont explicites, et les mises en situation portent sur ces cas.
- **Conflits** : FEAT-62, FEAT-82, FEAT-132, FEAT-134 et TEC-102 sont ouverts et touchent ou toucheront ces textes : fusionner d'abord ceux qui sont prêts. Le lot 4 d'EPIC-135 attend ce chantier.
- **Plugin actif** : les sessions sur ce dépôt suivent la version de `main` (ADR 0008) ; la nouvelle version s'éprouve avec `claude --plugin-dir ./plugins/atelier`.

## 7. Critère de fin
<!-- Quand s'arrête-t-on ? Qu'est-ce qui est volontairement laissé en l'état ?
Format : - AC-1 : Étant donné …, quand …, alors … -->
La précision prime sur la taille : si un `SKILL.md` ne tient pas sous le plafond sans perdre une règle, il garde la règle et reçoit une exception nommée dans le test, avec sa raison. La réduction de 30 % est un objectif, pas un motif de retrait (SD6).

- AC-1 : Étant donné les `SKILL.md` livrés, quand `npm test` s'exécute, alors un test échoue pour tout `SKILL.md` de plus de 2 300 mots (environ 15 000 octets), en le nommant avec sa longueur, sauf exception nommée dans le test avec sa raison.
- AC-2 : Étant donné les skills, leurs fichiers de cas et les agents livrés, quand on additionne leurs mots (`LC_ALL=C.UTF-8 wc -w`), alors le total vise 30 % de moins que celui du dernier commit de `main` fusionné dans la branche, mesuré de la même façon à la revue du chantier, et un écart est expliqué au bilan ; un plafond total, fixé à la dernière tranche avec une petite marge, est vérifié par un test qui échoue en donnant le total et le plafond (EPIC-131, AC-8).
- AC-3 : Étant donné l'inventaire des règles de chaque skill et de chaque agent, quand la relecture indépendante est faite, alors chaque règle a un emplacement dans le nouveau texte ou une raison de retrait, chaque cas très limite retiré a l'accord de l'utilisateur consigné dans `decisions.md`, et aucune règle n'est ajoutée ni durcie. Vérifié en revue.
- AC-4 : Étant donné les mises en situation des skills et des agents de plus de 10 Ko, quand on compare les réponses données avec l'ancien et le nouveau texte, alors aucun écart de conduite ne reste sans explication consignée. Vérifié en revue.
- AC-5 : Étant donné un fichier de cas `skills/<skill>/<cas>.md`, quand `npm test` s'exécute, alors un test échoue si le `SKILL.md` de sa propre skill ne le cite pas, si une skill cite un fichier de cas absent, ou si un fichier de cas contient `$ARGUMENTS`, `${user_config.` ou `${CLAUDE_PLUGIN_ROOT}`.
- AC-6 : Étant donné un renvoi d'une skill, d'un agent, d'un template ou d'un message de la CLI à une section d'une skill (« `/atelier:plan` §5 étape 4 »), quand on le suit après réécriture, alors il mène à la règle annoncée. Vérifié en revue.
- AC-7 : Étant donné les tests existants, quand `npm test` s'exécute, alors ils passent sans qu'aucune assertion soit retirée ni affaiblie ; seul le fichier lu change pour un texte déplacé, et une assertion qui interdit ou restreint un texte porte sur `SKILL.md` et tous les fichiers de cas de la skill (SD5).
- AC-8 : Étant donné un `SKILL.md` livré, quand on cherche une spécificité de la liste du §3, hors blocs communs, alors on n'y trouve que la condition et le renvoi au fichier de cas, ou une spécificité plus courte que ce renvoi. Vérifié en revue.
- AC-9 : Étant donné toutes les skills et tous les agents réécrits, quand la passe de couverture finale compare la version livrée à la référence du §4, alors elle ne relève aucun cas perdu hors des retraits consignés, ou chaque écart relevé est traité. Vérifié à la revue du chantier.
- AC-10 : Étant donné deux parcours complets, le cas courant et un enfant d'EPIC en compagnon, quand on mesure les mots chargés avant et après, fichiers de cas lus compris, alors aucun des deux n'en charge plus qu'avant. Vérifié par mesure au pilote, puis à la revue du chantier.
- AC-11 : Étant donné une règle passée de la prose à la CLI, quand `npm test` s'exécute, alors chacun de ses cas est couvert par un test, et la skill ou l'agent ne garde que l'appel à la commande.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
