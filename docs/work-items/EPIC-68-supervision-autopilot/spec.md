---
id: EPIC-68
type: EPIC
title: Supervision ajustable et autopilot
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-68-supervision-autopilot
integration_branch: no  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-03
signed_by:
signed_at:
---

# EPIC-68 Supervision ajustable et autopilot

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-68` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->

L'utilisateur règle, par projet et par chantier, la place qu'il prend dans le cycle : la **supervision**. Les revues indépendantes restent les mêmes. Ce qui change, c'est qui tranche ce qu'elles remontent :

| Valeur | Affiché | L'humain intervient sur |
|---|---|---|
| `full` | supervision complète | tout, comme aujourd'hui |
| `light` (défaut) | supervision légère | la spec, le plan, les décisions, la revue du chantier |
| `minimal` | supervision minimale | la spec et la revue du chantier, comme un product owner face à une équipe |

Dans tous les niveaux, chaque sollicitation est une **décision** : options, recommandation, conséquence. Jamais un « tu valides ? » qui appelle un « ok » sans relecture.

Une commande **`/atelier:autopilot`**, lancée par l'utilisateur, mène le chantier actif d'étape en étape (plan, tests, implémentation, revue, tranche suivante) jusqu'au prochain moment qui lui revient. Elle rend alors la main en disant pourquoi, et se débraye : l'utilisateur la relance quand il a fini. Le travail lourd passe par des sous-agents qui partent d'un contexte vierge ; la session ne fait que diriger. Les commandes d'étape restent utilisables une à une, dans une session neuve ou après `/clear`, comme aujourd'hui.

C'est fini quand un chantier en supervision légère, lancé par `/atelier:autopilot` après la validation de son plan, va jusqu'à la revue du chantier sans autre sollicitation que ses décisions réelles.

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

- AC-1 : Étant donné un projet dont `.claude/atelier.json` déclare `supervision: full` et un chantier dont la spec ne déclare rien, quand on lit `atelier status --json`, alors la supervision effective est `full` ; avec `supervision: minimal` dans la spec, elle est `minimal` ; sans déclaration nulle part, elle est `light`.
- AC-2 : Étant donné une spec signée, quand l'agent tente de modifier son champ `supervision` sans amendement, ou d'écrire `.claude/atelier.json`, alors la garde le refuse, comme pour tout autre champ de spec signée et comme aujourd'hui pour la configuration.
- AC-3 : Étant donné une revue de tranche en supervision `light` dont tous les points sont des corrections directes, quand la revue se termine, alors les points sont corrigés et consignés sans question à l'utilisateur, et la tranche suivante peut commencer sans validation humaine. Vérifié sur un chantier réel, consigné dans son bilan.
- AC-4 : Étant donné une supervision `light` ou `minimal`, quand une correction demande d'amender la spec, alors le chantier s'arrête pour l'utilisateur ; quand elle demande de modifier ou de retirer une assertion d'un test figé, alors il s'arrête pour l'utilisateur en `light` et la décision est inscrite au dossier de décisions en `minimal`.
- AC-5 : Étant donné un chantier dont le plan est validé, quand l'utilisateur lance `/atelier:autopilot`, alors les étapes s'enchaînent sans relance manuelle, et l'autopilot s'arrête à la première décision, signature, revue du chantier ou clôture, en disant pourquoi et comment le relancer. Vérifié sur un chantier réel, consigné dans son bilan.
- AC-6 : Étant donné un chantier en cours, quand l'utilisateur lance une commande d'étape à la main dans une session neuve, alors elle fait son étape et s'arrête, sans enchaîner la suivante.
- AC-7 : Étant donné un chantier en supervision `minimal` arrivé à la revue du chantier, quand l'utilisateur la lance, alors elle s'ouvre sur un dossier de toutes les décisions prises par l'IA à sa place, classées par importance, chacune avec sa raison et son commit.
- AC-8 : Étant donné un chantier en supervision `minimal` dont une tranche « TDD : non » ne modifie que de la documentation et une autre modifie du code, quand on construit le dossier de décisions, alors seule la seconde y figure.
- AC-9 : Étant donné la documentation, quand on lit le site et l'ADR de l'EPIC, alors les trois niveaux, la table « qui décide quoi » et l'autopilot y sont décrits.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

**Vocabulaire.** Clé `supervision`, valeurs `full`, `light`, `minimal`, en anglais dans l'en-tête de la spec et dans `.claude/atelier.json`. Les noms affichés (« supervision complète / légère / minimale ») suivent la langue de l'utilisateur (ADR 0009) et viennent du vocabulaire, jamais en dur.

**Résolution.** Le champ de la spec, sinon `.claude/atelier.json`, sinon `light`, par une seule règle de la CLI (ADR 0002), exposée par `atelier status --json`. Le champ est posé à `/atelier:new`, sans question (le défaut du projet), visible et modifiable avant signature, figé ensuite : il ne change que par amendement (ADR 0012). L'agent ne peut pas abaisser lui-même la supervision.

**Qui décide quoi.** Ce qui affaiblit une garantie ou change le contrat revient à l'humain ; ce qui la renforce ou la reformule revient à l'agent.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, clôture (ADR 0013) | humain | humain | humain |
| Amender la spec | humain | humain | humain (seul arrêt en cours de route) |
| Validation du plan, dont le TDD de chaque tranche | humain | humain | IA ; une tranche sans TDD qui modifie du code est inscrite au dossier de décisions |
| Modifier ou retirer une assertion figée | humain | humain | IA, inscrite au dossier de décisions |
| Ajouter un test, reformuler un test sans changer ses assertions | humain | IA | IA |
| Point de revue « à discuter » : correction directe | humain | IA | IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception) | humain | humain | IA, inscrite au dossier de décisions |
| Point bloquant | humain | humain | IA décide comment le corriger ; l'écarter ou l'accepter en exception est inscrit au dossier de décisions |
| Validation d'une revue de tranche | humain | IA si aucun point n'attend l'humain | IA |
| Validation de la revue du chantier | humain | humain | humain, sur le dossier de décisions |

Le reviewer classe chaque point (correction directe, décision, information) ; la skill applique la table. Une décision prise par l'IA se consigne avec son auteur, dans le format existant (`exception acceptée (Claude, pourquoi)`).

**TDD en `minimal` (ADR 0006).** Le plan n'est pas validé par l'humain et l'IA fixe le TDD de chaque tranche. Une tranche « TDD : non » qui ne modifie aucun fichier de code (doc, site, templates, configuration) n'est pas une décision ; une tranche « TDD : non » qui modifie du code est inscrite au dossier de décisions, avec la raison donnée dans le plan. Le classement se fait sur les fichiers réellement modifiés (comme la tranche sans code de FIX-48), pas sur la déclaration du plan. L'ADR 0006 est complété, pas contredit : le seul cas risqué, du code sans tests écrits d'abord, n'est jamais silencieux.

**Communs à tous les niveaux.**
- Une revue relancée porte sur le diff des corrections et ne remonte que les bloquants et les décisions ; ses remarques de forme sont corrigées sans nouvelle relance. Au-delà de deux passages sur la même portée, le reste est présenté à l'humain.
- `plan.md` décrit ce qui a été fait : il est mis à jour dans le commit qui s'écarte du plan, la raison va dans `decisions.md`.
- Une catégorie de point qui revient devient un contrôle automatique plutôt qu'un point de revue ; chaque enfant le note dans son bilan quand il en voit une.

**Coût en code.** La supervision vit surtout dans le texte des skills et des agents. Le code se limite à la lecture et la validation de la clé, à sa résolution et au dossier de décisions, construit à partir de `review.md`, `decisions.md` et des tranches du plan. Aucun contrôle existant de `review.md` (`set-reviewed`, `close-check`) ne change de forme.

**Autopilot.** Skill lancée par l'utilisateur, qui invoque les skills d'étape (`plan`, `write-tests`, `build`, `review`) d'après `atelier status`. Elle ne franchit jamais `sign` ni `close`, réservées à l'utilisateur (ADR 0013). Elle se débraye à chaque arrêt, et l'état étant sur le disque, elle reprend dans la même session ou dans une neuve. L'écriture des tests passe à un nouveau sous-agent `test-writer`, pour que tout le travail lourd parte d'un contexte vierge. Les briefs des sous-agents ne portent que des chemins et les points à traiter, jamais un résumé de la conversation.

**ADR.** Le premier enfant écrit l'ADR de la supervision (niveaux, résolution, table « qui décide quoi ») et le confronte à ADR 0006 et 0013.

**Découpage proposé** (le plan le fixe) :
1. FEAT `supervision` : clé, résolution, niveaux `full` et `light`, tri des points par le reviewer, règle des tests et de la spec, limite des relances, plan tenu à jour, ADR, site.
2. FEAT autopilot : sous-agent `test-writer`, `/atelier:autopilot`, validation des revues de tranche par l'IA en `light`, site.
3. FEAT `minimal` : délégation des décisions et des bloquants, dossier de décisions de la revue du chantier, site.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->

- Une commande qui lance des sessions Claude Code sans l'utilisateur (`claude -p` en boucle) : rejetée, l'autopilot tourne dans une session visible.
- Piloter les sous-chantiers d'un EPIC depuis une seule session : l'autopilot porte sur un chantier.
- Une file de décisions commune à plusieurs chantiers.
- Une notification propre à atelier quand l'autopilot rend la main : celle de l'hôte (Claude Code, Orca) suffit.
- Un niveau sans aucune intervention humaine : signature et clôture restent humaines dans tous les niveaux.
- Changer les revues elles-mêmes (agents, critères) au-delà du classement des points et de la portée des relances.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
