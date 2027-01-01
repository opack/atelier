---
id: EPIC-68
type: EPIC
title: Supervision ajustable et autopilot
status: done
branch: epic/EPIC-68-supervision-autopilot
integration_branch: no  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-03
signed_by: Opack
signed_at: 2026-12-04
done_at: 2027-01-01
---

# EPIC-68 Supervision ajustable et autopilot

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-68` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->

L'utilisateur règle, par projet, à la conception de chaque chantier et tranche par tranche, la place qu'il prend dans le cycle : la **supervision**. Les revues indépendantes restent les mêmes, sauf la relecture humaine des tests, confiée en `light` et `minimal` à un relecteur de tests (SB3, SD20). Ce qui change, c'est qui tranche ce qu'elles remontent :

| Valeur | Affiché | L'humain intervient sur |
|---|---|---|
| `full` (défaut) | supervision complète | tout, comme avant la supervision réglable, aux règles communes près (§4, SD1) |
| `light` | supervision légère | la spec, le plan, les décisions, la revue du chantier |
| `minimal` | supervision minimale | la spec et la revue du chantier, comme un product owner face à une équipe |

Dans tous les niveaux, chaque sollicitation est une **décision** : options, recommandation, conséquence. Jamais un « tu valides ? » qui appelle un « ok » sans relecture. Les accords réservés à l'utilisateur (signature, amendement, acceptation d'un ADR, clôture) restent un « oui » explicite, précédé des options, de la recommandation et de la conséquence (SD12).

Une commande **`/atelier:autopilot`**, lancée par l'utilisateur, mène le chantier actif d'étape en étape (plan, tests, implémentation, revue, tranche suivante) jusqu'au prochain moment qui lui revient. Elle lui pose alors la décision, en disant pourquoi, puis reprend seule avec sa réponse ; elle ne rend vraiment la main qu'aux accords réservés à l'utilisateur (signature, amendement, acceptation d'un ADR, clôture) ou quand il demande à débrayer, et il la relance quand il a fini. Chaque étape, et le travail lourd qu'elle lance, passe par des sous-agents qui partent d'un contexte vierge ; la session ne fait que diriger et garde l'historique du chantier. Les commandes d'étape restent utilisables une à une, dans une session neuve ou après `/clear`, comme aujourd'hui.

C'est fini quand un chantier en supervision légère, lancé par `/atelier:autopilot` après la validation de son plan, va jusqu'à la clôture sans autre sollicitation que ses décisions réelles et la validation de la revue du chantier.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->

Mesure sur les `review.md` des chantiers de ce dépôt au 2026-12-03 : 427 points de revue, dont 14 bloquants (3 %). 336 sont traités par « corrigé » (79 %) et 37 sont écartés ou acceptés en exception (9 %). 57 premières revues sur 77 (74 %) sont relancées, et plus de la moitié des passages du reviewer sont des relances.

Les revues trouvent de vrais défauts et doivent rester. Mais chaque point passe par l'utilisateur, alors que dans 4 cas sur 5 il ne fait que relayer « corrige ». Deux conséquences :
- **la vigilance s'use** : à force de dire « ok », on finit par valider sans relire, y compris les rares points qui demandent une vraie décision ;
- **les chantiers en parallèle deviennent impossibles** : un chantier de 11 tranches demande une trentaine de relances d'étape et une validation par tranche.

Si on ne fait rien, la méthode garde sa qualité sur le papier et la perd dans les faits.

Plusieurs chantiers plutôt qu'un : le réglage et son tri des points, l'enchaînement automatique et la délégation complète sont livrables et utiles séparément, et chacun touche des skills différents.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné un projet dont `.claude/atelier.json` déclare `supervision: minimal`, quand on lance `/atelier:plan` sans argument, alors le niveau souhaité est `minimal` ; avec l'argument `light`, il est `light` ; sans déclaration nulle part, il est `full`. Étant donné un plan accepté dont la tranche en cours déclare « Supervision : light », quand on lit `atelier status --json`, alors le niveau en vigueur est `light`. Une valeur hors des trois est une erreur, jamais un repli (SD8).
- AC-2 : Étant donné une spec signée, quand l'agent tente d'écrire avec ses outils d'édition le niveau en vigueur (`slice_supervision`) ou `.claude/atelier.json`, alors la garde le refuse, comme pour tout autre champ écrit par les commandes et comme aujourd'hui pour la configuration.
- AC-3 : Étant donné une revue de tranche en supervision `light` sans bloquant, dont tous les points à discuter sont des corrections directes (SD2), quand la revue se termine, alors les points sont corrigés et consignés sans question à l'utilisateur, et la tranche suivante peut commencer sans validation humaine. Vérifié sur un chantier réel, consigné dans son bilan.
- AC-4 : Étant donné une supervision `light` ou `minimal`, quand une correction demande d'amender la spec, alors le chantier s'arrête pour l'utilisateur ; quand elle demande de modifier ou de retirer une assertion d'un test figé, alors il s'arrête pour l'utilisateur en `light` et la décision est inscrite au dossier de décisions en `minimal`.
- AC-5 : Étant donné un chantier dont le plan est validé, quand l'utilisateur lance `/atelier:autopilot`, alors les étapes s'enchaînent sans relance manuelle ; à chaque décision qui revient à l'humain au niveau effectif, l'autopilot la lui pose et reprend avec sa réponse, sauf s'il demande à débrayer ; il lance aussi la revue du chantier, dont il pose la validation à l'humain, et s'arrête à l'acceptation d'un ADR ou à la clôture, en disant pourquoi et comment le relancer (SD9, SD10). Vérifié sur un chantier réel, consigné dans son bilan.
- AC-6 : Étant donné un chantier en cours, quand l'utilisateur lance une commande d'étape à la main, dans une session neuve ou dans la même session après un arrêt de l'autopilot, alors elle fait son étape et s'arrête, sans enchaîner la suivante. Vérifié sur un chantier réel, consigné dans son bilan (SD15).
- AC-7 : Étant donné un chantier arrivé à la revue du chantier, en supervision `minimal`, ou à tout niveau si une décision est attribuée à l'IA ou si une entrée est illisible (ADR 0073), y compris la revue unique d'un chantier à tranche unique (SB1), quand l'utilisateur la lance, alors elle présente avant sa validation un dossier de toutes les décisions prises par l'IA à sa place, y compris celles prises pendant cette revue (SB4), dans l'ordre d'importance du §4, chacune avec sa raison et le commit qui l'a consignée (SD6).
- AC-8 : Étant donné un chantier en supervision `minimal` dont une tranche « TDD : non » ne modifie que de la documentation et une autre modifie du code, quand on construit le dossier de décisions, alors seule la seconde y figure.
- AC-9 : Étant donné la documentation, quand on lit le site et l'ADR de l'EPIC, alors les trois niveaux, la table « qui décide quoi » et l'autopilot y sont décrits.
- AC-10 : Étant donné une spec signée dans un projet dont le défaut est `minimal`, quand l'utilisateur lance `/atelier:autopilot`, alors le plan est conçu et validé par l'IA et le chantier va jusqu'à la clôture sans autre arrêt qu'un amendement, l'acceptation d'un ADR, un écart ou un changement de niveau, ou un écart au plan qui touche une tranche plus stricte, la validation de la revue du chantier lui étant posée sur le dossier de décisions. Vérifié sur un chantier réel, consigné dans son bilan (SD10).
- AC-11 : Étant donné les skills modifiées par l'EPIC, quand on les relit, alors chaque sollicitation de l'utilisateur présente options, recommandation et conséquence, et aucune n'attend un simple « ok » (SD12).
- AC-12 : Étant donné un chantier en supervision `light` ou `minimal`, quand ses tests sont figés, alors le relecteur de tests les a relus avant le gel, et l'humain n'a pas été sollicité pour cette relecture (SB5).

« Vérifié sur un chantier réel » (AC-3, AC-5, AC-6, AC-10) : sur un chantier mené après la fusion du lot qui livre le comportement, le plugin actif de ce dépôt étant celui de la branche par défaut (ADR 0008), au plus tard avant la clôture de l'EPIC ; le bilan de l'EPIC cite le bilan de ce chantier.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

**Vocabulaire.** Clé `supervision`, valeurs `full`, `light`, `minimal`, en anglais dans `.claude/atelier.json`, au plan (« Supervision : light ») et dans l'en-tête de la spec (`slice_supervision`, écrit par les commandes). Les noms affichés (« supervision complète / légère / minimale ») viennent de `VOCABULARY` tant que le catalogue des messages de l'utilisateur (ADR 0009) n'existe pas, jamais en dur ; ils s'affichent dans `atelier status` et dans le bandeau d'état (SD14).

**Résolution.** Le niveau souhaité : l'argument de `/atelier:plan`, sinon `.claude/atelier.json`, sinon `full`, par une seule règle de la CLI ; il règle la conception et n'est écrit nulle part. Le plan déclare ensuite le niveau de chaque tranche, et tout écart au niveau souhaité demande l'accord de l'utilisateur. Le niveau en vigueur est celui de la tranche en cours, ou le plus strict du plan à la revue du chantier ; `atelier status --json` l'expose. En cours de route, il ne change que par `atelier set-supervision`, sur décision de l'utilisateur (ADR 0071). Une valeur hors des trois est une erreur, jamais un repli (SD8). Le niveau ne s'applique pas à un EPIC et ses enfants n'en héritent pas (SD13) : un EPIC se traite comme en `full`, sans dossier de décisions, `atelier status --json` expose pour lui une supervision vide et l'autopilot le refuse avec un message clair (SD17).

**Qui décide quoi.** Ce qui affaiblit une garantie ou change le contrat revient à l'humain ; ce qui la renforce ou la reformule revient à l'agent. La table ci-dessous est celle du cadrage ; l'ADR 0073 porte la table en vigueur, et l'ADR 0074 le relecteur de tests.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, acceptation d'un ADR, clôture (ADR 0013, SD9) | humain | humain | humain |
| Amender la spec | humain | humain | humain (avec l'acceptation d'un ADR, seuls arrêts en cours de route) |
| Validation du plan, dont le TDD de chaque tranche | humain | humain | IA ; une tranche sans TDD qui modifie du code est inscrite au dossier de décisions |
| Modifier ou retirer une assertion figée | humain | humain | IA, inscrite au dossier de décisions |
| Ajouter un test, reformuler un test sans changer ses assertions | humain | IA | IA |
| Relecture des tests avant leur gel (SB2, SB3) | humain, seul, sans relecteur de tests | relecteur de tests ; ses points suivent les lignes des points de revue | relecteur de tests ; ses points suivent les lignes des points de revue |
| Point de l'overfit-checker (SB2, SD18) | humain | comme un point de revue (lignes ci-dessous) | comme un point de revue (lignes ci-dessous) |
| Validation du commit d'une tranche, `build` (SB2, SD18) | humain | IA si aucun point n'attend l'humain | IA |
| Écart au plan en cours de tranche (SB2) | humain | IA, consigné (voir « Communs ») ; humain s'il touche le périmètre ou le TDD d'une tranche | IA, inscrit au dossier de décisions |
| Point de revue « à discuter » : correction directe | humain | IA | IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception, écarté) (SD19) | humain | humain | IA, inscrite au dossier de décisions |
| Point bloquant | humain | humain | IA décide comment le corriger ; tout autre traitement (écarté, exception, reporté, requalifié) est inscrit au dossier de décisions (SD6) |
| Validation d'une revue de tranche | humain | IA si aucun point n'attend l'humain | IA |
| Validation de la revue du chantier | humain | humain | humain, sur le dossier de décisions présenté avant la validation, décisions de cette revue comprises (SB4) |

« Revue du chantier » désigne aussi la revue unique d'un chantier à tranche unique et la revue d'ensemble d'un EPIC à branche d'intégration : validation humaine, sur le dossier de décisions en `minimal` (SB1) ; un EPIC n'ayant pas de niveau, sa revue d'ensemble suit `full` (SD17).

En `light` et `minimal`, l'humain ne relit plus les tests avant leur gel : un nouveau sous-agent, le relecteur de tests, le remplace ; il juge si les tests vérifient vraiment chaque AC (assertions, cas limites), pas seulement leur présence. En `full`, il n'intervient pas : l'humain reste le seul relecteur, comme dans le fonctionnement précédent. À chaque niveau, les tests ont une seule relecture : le relecteur remplace l'humain, il ne s'y ajoute pas (SB3). À chaque réouverture de tests figés, le reviewer vérifie qu'ils n'ont perdu ni assertion ni cas (SB2, SD5).

Le reviewer, le relecteur de tests et l'overfit-checker classent chaque point (correction directe, décision, information) ; la skill applique la table (SB3, SD18). Elle peut relever un point vers « décision », jamais l'abaisser ; une correction qui touche la spec, un test figé ou une interface publique est d'office une décision ; requalifier un bloquant revient à l'humain en `light` ; une information se consigne sans traitement ni arrêt (SD4). Une décision prise par l'IA se consigne dans le format existant, l'auteur `Claude` en tête de la parenthèse pour tout traitement autre que `corrigé` ou `test ajouté` (`écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`…) (SD6). Une entrée de `decisions.md` écrite par l'IA sans accord humain porte de même l'auteur `Claude` dans son titre (`## AAAA-MM-JJ (Claude) : …`), terme pris dans `VOCABULARY` ; une entrée sans ce marqueur porte un accord humain.

**TDD en `minimal` (ADR 0071).** Le plan n'est pas validé par l'humain et l'IA fixe le TDD de chaque tranche. Une tranche « TDD : non » qui ne modifie aucun fichier de code, selon la règle existante de la revue (`reviewCodeFiles`), n'est pas une décision (SD7) ; une tranche « TDD : non » qui modifie du code est inscrite au dossier de décisions, avec la raison donnée dans le plan. Le classement se fait sur les fichiers réellement modifiés (comme la tranche sans code de FIX-48), pas sur la déclaration du plan. Le cas risqué, du code sans tests écrits d'abord, n'est jamais silencieux.

**Communs à tous les niveaux.**
- Une revue relancée porte sur le diff des corrections et ne remonte que les bloquants et les décisions ; ses remarques de forme sont corrigées sans nouvelle relance, `atelier checks` au vert. Au-delà de deux passages sur la même portée, le reste est présenté à l'humain en `full` et `light` ; en `minimal`, l'IA tranche et l'inscrit au dossier de décisions (SD1).
- `plan.md` décrit ce qui a été fait : il est mis à jour dans le commit qui s'écarte du plan, la raison va dans `decisions.md`.
- Une catégorie de point qui revient devient un contrôle automatique plutôt qu'un point de revue ; chaque enfant le note dans son bilan quand il en voit une.

**Coût en code.** La supervision vit surtout dans le texte des skills et des agents. Le code se limite à la lecture et au contrôle du niveau que déclare chaque tranche du plan, au niveau en vigueur écrit dans l'en-tête, aux commandes qui le changent en cours de route (`atelier set-supervision`, `atelier set-tdd`), à la prochaine étape exposée sous forme structurée par `atelier status --json` (champ `nextCommand`, la commande d'étape à lancer, à côté du libellé `nextStep`) et au dossier de décisions, construit à partir de `review.md`, `decisions.md`, des tranches du plan et de git (fichiers modifiés par tranche). Ordre : traitements d'un bloquant autres qu'une correction, puis assertions figées modifiées ou retirées, puis tranches sans TDD qui modifient du code, puis le reste ; chaque entrée porte le commit qui l'a consignée (SD6). Aucun contrôle existant de `review.md` (`set-reviewed`, `close-check`) ne change de forme.

**Autopilot.** Skill lancée par l'utilisateur, qui fait exécuter les skills d'étape (`plan`, `write-tests`, `build`, `review`), chacune par un sous-agent d'étape neuf, d'après le champ `nextCommand` de `atelier status --json`, jamais d'après le libellé `nextStep`. Un sous-agent ne pouvant pas interroger l'utilisateur, il rend la sollicitation à la session principale, qui la pose puis le reprend avec la réponse ; l'enchaînement continue ensuite, sauf si l'utilisateur demande à débrayer (langage naturel ou `/atelier:autopilot stop`). Elle ne franchit jamais `sign`, l'acceptation d'un ADR ni `close`, réservées à l'utilisateur (ADR 0013) ; elle lance la revue du chantier comme les autres étapes, et en pose la validation à l'utilisateur. Elle se débraye à chaque arrêt (accord réservé, débrayage demandé), et l'état étant sur le disque, elle reprend dans la même session ou dans une neuve. Elle ne garde aucun état en mémoire : avant chaque étape, elle relit `atelier status --json` et réinvoque la skill d'étape, pour que ses règles survivent à une compaction ; la limite de contexte d'un long chantier est documentée, avec `/clear` puis relance comme parade (SD11). L'écriture des tests passe à un nouveau sous-agent `test-writer`, pour que tout le travail lourd parte d'un contexte vierge. Les briefs des sous-agents ne portent que des chemins et les points à traiter, jamais un résumé de la conversation.

**ADR.** L'ADR 0071 porte la conduite déclarée au plan, l'ADR 0073 les niveaux et la table « qui décide quoi » ; l'ADR 0013 réserve à l'utilisateur la signature, le verdict et l'acceptation d'un ADR.

**Découpage proposé** (le plan le fixe) :
1. FEAT `supervision` : clé, résolution, niveaux `full` et `light`, tri des points par le reviewer, règle des tests et de la spec, relecteur de tests livré avec la règle qui retire la relecture humaine (SB5), limite des relances, plan tenu à jour, ADR, site.
2. FEAT autopilot : sous-agent `test-writer`, `/atelier:autopilot`, validation des revues de tranche par l'IA en `light`, site.
3. FEAT `minimal` : délégation des décisions et des bloquants, dossier de décisions de la revue du chantier, site.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->

- Une commande qui lance des sessions Claude Code sans l'utilisateur (`claude -p` en boucle) : rejetée, l'autopilot tourne dans une session visible.
- Piloter les sous-chantiers d'un EPIC depuis une seule session : l'autopilot porte sur un chantier.
- Une file de décisions commune à plusieurs chantiers.
- Une notification propre à atelier quand l'autopilot rend la main : celle de l'hôte (Claude Code, Orca) suffit.
- Un niveau sans aucune intervention humaine : signature et clôture restent humaines dans tous les niveaux.
- Changer les revues elles-mêmes (agents, critères) au-delà du classement des points, de la portée des relances et du relecteur de tests qui remplace la relecture humaine des tests (SB3, SD20).
- La supervision d'un EPIC : aucun niveau ne s'y applique et ses enfants n'en héritent pas (SD13).
- Suites possibles, hors de cet EPIC : un contrôle automatique des assertions retirées au regel des tests, que le reviewer vérifie en attendant (SD5) ; un seuil de contexte qui arrête l'autopilot (SD11).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->

- 2026-12-04 : trois ajouts issus de la conception (/atelier:plan). La prochaine étape est exposée sous forme structurée par `atelier status --json` (champ `nextCommand`), pour que l'autopilot ne dépende pas d'un libellé en français. « Vérifié sur un chantier réel » désigne un chantier mené après la fusion du lot qui livre le comportement, au plus tard avant la clôture de l'EPIC : avec l'ADR 0008, un lot ne peut s'éprouver lui-même. Les entrées de `decisions.md` écrites par l'IA portent le marqueur `Claude`, comme les traitements de `review.md`, pour que le dossier de décisions les distingue des entrées qui portent un accord humain.
- 2026-12-07 : niveau par défaut `full` au lieu de `light` (table du §1, « Résolution » du §4), parce que le défaut doit être celui qui met le plus l'humain dans la boucle et ne rien changer à la mise à jour : l'allègement se choisit, par projet (`.claude/atelier.json`) ou par chantier. Décision de l'utilisateur pendant la revue du chantier FEAT-74 (RD42).
- 2026-12-08 : AC-1 « sans déclaration nulle part, elle est `full` », oublié par l'amendement du 2026-12-07 (FEAT-74, RB2 de la revue 2 du chantier).
- 2026-12-08 : AC-1, cas du projet `minimal` et de la spec `light`, pour que le niveau du projet reste distinct du défaut `full` (FEAT-74, RD45 de la revue 3 du chantier).
- 2026-12-10 : l'autopilot pose les décisions et reprend seul (§1, AC-5, « Autopilot » du §4), au lieu de se débrayer à chaque arrêt : chaque étape tourne dans un sous-agent d'étape neuf, qui rend la sollicitation à la session principale ; l'autopilot la pose à l'utilisateur, reprend le sous-agent avec sa réponse et continue, comme une équipe qui a posé sa question au product owner ; l'utilisateur peut débrayer dans sa réponse (langage naturel ou `/atelier:autopilot stop`). Décision de l'utilisateur pendant le cadrage de FEAT-79 (lot 3) : le débrayage à chaque arrêt lui coûtait une relance par décision, et la session principale garde ainsi l'historique du chantier.
- 2026-12-11 : l'autopilot lance aussi la revue du chantier et va jusqu'à la clôture (§1, AC-5, AC-10, « Autopilot » du §4) : il ne s'arrête plus avant elle ; sa validation reste humaine et lui est posée comme toute décision. Décision de l'utilisateur pendant la relecture de l'ADR 0046 (FEAT-79) : l'autopilot gère tout sauf la signature, l'acceptation d'un ADR et la clôture ; s'arrêter avant un lancement qui n'engage aucune décision ne protège rien, depuis que chaque étape tourne dans un sous-agent neuf.
- 2026-12-30 : le niveau de supervision se déclare au plan, tranche par tranche, et non plus dans la spec (§1, AC-1, AC-2, AC-10, « Vocabulaire », « Résolution » et « Qui décide quoi » du §4, §5), parce que les tranches d'un même chantier ne demandent pas toutes la même présence de l'utilisateur, et que ce choix se fait mieux une fois le découpage connu (FEAT-147, ADR 0071 et 0073).
- 2026-12-31 : clé `tdd` retirée de l'en-tête, parce que la spec ne porte plus aucun réglage de conduite (FEAT-147, ADR 0071).
- 2026-12-31 : le dossier de décisions se présente aussi hors `minimal` (AC-7), le coût en code et les renvois aux ADR 0006 et 0013 suivent ce que FEAT-147 a livré (« TDD en `minimal` », « Coût en code » et « ADR » du §4), parce que l'amendement du 2026-12-30 ne les couvrait pas (FEAT-147/F6).
