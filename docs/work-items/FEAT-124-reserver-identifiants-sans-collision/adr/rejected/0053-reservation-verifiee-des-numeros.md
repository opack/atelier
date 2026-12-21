# 0053. Le numéro d'un ADR se réserve par un push dès sa création, se vérifie aussitôt après, et se lâche s'il est porté ailleurs

- Date : 2026-12-17
- Chantiers d'origine : FEAT-124
- Remplace : 0047
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Le numéro d'un ADR est le plus grand numéro visible plus un, calculé après récupération du remote, et se réserve par un push de l'ADR seul dès sa création (ADR 0047). Cette réservation réduit la fenêtre de collision sans la fermer : rien ne vérifie, après le push, qu'un autre chantier n'a pas pris le même numéro dans les secondes qui séparent la récupération du push, et une collision ne se découvre qu'à l'acceptation ou au plus tard quand les deux ADR se retrouvent dans un même arbre. Le cas déjà vécu : l'ADR 0032, pris à la fois par FEAT-107 et FEAT-89.

Une source de numéros centrale et atomique, une ref git dédiée créée à condition qu'elle n'existe pas, a été essayée : une session cloud ne peut pousser que sa propre branche, et la ref y est refusée (push et API GitHub, le 2026-12-17). Cet ADR réénonce toute la règle de l'ADR 0047 et y ajoute la vérification après le push et la règle d'abandon. L'identifiant d'un chantier, numéroté de façon semblable, suit l'ADR 0054.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Le numéro d'un nouvel ADR doit être le plus grand numéro trouvé dans le dossier des ADR et dans les dossiers `adr/` des chantiers, sous-dossiers compris, dans l'arbre courant et toutes les branches connues, plus un.
- Le remote du dépôt qui porte les ADR doit être récupéré juste avant de prendre un numéro, et une fois au début de l'acceptation d'un ADR, avant le premier contrôle de son numéro.
- Un ADR proposé doit être commité seul et poussé dès sa création, avant toute rédaction de son contenu, sans interaction entre la création et la vérification qui suit : c'est ce push qui réserve son numéro.
- À la vérification qui suit sa réservation, après une nouvelle récupération du remote, une commande de la CLI doit dire si un autre ADR porte le même numéro, selon la règle de porteur de l'acceptation. Si oui, l'ADR doit être lâché : encore vide, il est supprimé et recréé sous un numéro libre (la recréation que permet l'ADR 0014), après un délai aléatoire tiré par la CLI, un nombre de tentatives borné par la CLI, puis l'utilisateur tranche. Il est supprimé plutôt que rejeté, parce qu'un rejet laisserait pour toujours deux ADR du même numéro.
- Une collision découverte plus tard (à l'acceptation, à la fusion) ne lâche rien automatiquement : l'ADR encore proposé se recrée sous un numéro libre.
- Hors ces cas, un ADR réservé dont on ne veut plus se rejette et ne se supprime jamais, et un numéro encore visible ne doit jamais être réutilisé ni un trou comblé.
- Ni l'absence ni l'échec de la récupération, du push ou de la vérification ne doivent bloquer la création ou l'acceptation d'un ADR ; ils doivent être signalés : le numéro n'est alors pas réservé.
- Un ADR doit se citer par son numéro, jamais par son chemin.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo de l'ADR 0047 (réservation sans vérification) : la collision reste possible dans l'intervalle entre récupération et push, et ne se découvre qu'à l'acceptation.
- Signaler une collision sans lâcher, l'utilisateur tranchant : une interaction au milieu du protocole rouvre la fenêtre, et les deux porteurs peuvent garder le numéro.
- Rejeter l'ADR lâché au lieu de le supprimer : deux ADR du même numéro pour toujours, l'un dans `rejected/`.
- Départager deux porteurs par la date de leur commit : un porteur qui a déjà vérifié sans rien voir peut perdre ensuite face à un commit plus ancien poussé plus tard, et deux porteurs garderaient le numéro.
- Une ref git dédiée par numéro (`refs/atelier/...`), créée à condition qu'elle n'existe pas : atomique, mais une session cloud ne peut pas la pousser ; la garder à côté de cette règle ferait deux systèmes de réservation qui peuvent diverger.
- Un fichier registre des numéros : chaque chantier le modifierait, source de conflits de fusion entre branches.
- Attribuer le numéro à l'acceptation, avec un numéro provisoire avant : les citations faites pendant le chantier (journal, plan, spec) changeraient de numéro.
- Faire récupérer et pousser par la CLI elle-même : rouvrirait la décision de l'ADR 0026, qui a écarté de confier à la CLI les commandes git qui agissent, et rendrait une commande de numérotation dépendante du réseau.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Deux ADR ne peuvent plus garder le même numéro tant que la récupération, le push et la vérification ont lieu : celui qui garde n'a vu personne, l'autre a poussé après lui et le voit.
- La collision se règle à la création de l'ADR, quand rien ne cite encore le numéro.
- Coût : une récupération du remote de plus par ADR créé.
- Coût : si deux porteurs poussent avant que l'un vérifie, les deux lâchent et réessaient ; au-delà de la borne, l'utilisateur tranche.
- Coût : un ADR pris trop vite, une fois rédigé, ne s'efface plus ; il se rejette et laisse un trou dans la numérotation.
- Coût : sans remote, sans remote choisi, sur une branche qui ne se pousse pas (branche par défaut, HEAD détaché), dans un clone qui ne récupère pas toutes les branches, ou quand la récupération ou le push échoue, rien n'est réservé : la collision redevient possible et apparaît à l'acceptation ou au plus tard quand les deux ADR se retrouvent dans un même arbre.
- Coût : si deux ADR en double sont déjà en vigueur, la règle ne prévoit aucune sortie, puisqu'un ADR en vigueur ne se modifie pas et qu'un numéro ne se réutilise pas.
- Une branche supprimée sans avoir été fusionnée libère ses numéros, qui peuvent être redonnés : « jamais réutilisé » ne vaut que pour les numéros encore visibles.
