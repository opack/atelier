# 0014. Une règle qui s'impose aux autres chantiers ne s'impose qu'une fois son ADR accepté par l'utilisateur

- Date : 2026-12-07
- Chantiers d'origine : EPIC-50, FEAT-53

## Contexte
Jusqu'à EPIC-50, la seule incitation à écrire un ADR était une ligne en fin de `/atelier:close`, au pire moment, sans critère ni contrôle (règle sans ADR, citée ici parce qu'elle est remplacée). Douze décisions qui s'imposaient aux chantiers suivants sont restées dans des bilans, des journaux et la mémoire de l'assistant, jusqu'à leur rattrapage en ADR 0002 à 0013 par TEC-51.

Le modèle d'alors avait d'autres failles : le statut d'un ADR était écrit dans le fichier, dans un dossier que l'agent pouvait écrire librement, si bien qu'il pouvait déclarer « acceptée » une règle qu'il venait de rédiger, ou réécrire une règle acceptée ; pour savoir quelles règles s'appliquaient, il fallait ouvrir chaque fichier ; et le numéro se choisissait à la main (sa règle relève de l'ADR 0019).

La spec d'EPIC-50, signée et amendée le 2026-12-02 (§4), a fixé le cadre ; FEAT-53 l'a précisé. L'accord de l'utilisateur sur un ADR relève de l'ADR 0013, que cette décision ne remplace pas.

## Décision
- Une règle qui s'impose aux chantiers suivants doit être consignée dans un ADR. Elle l'est quand deux questions reçoivent un oui : un autre chantier devra-t-il la respecter ? La défaire coûterait-elle plus qu'un chantier, ou rouvrirait-elle un débat tranché ? Ne doivent jamais devenir des ADR : un choix d'implémentation interne, le traitement d'un point de revue, l'ordonnancement d'un EPIC, une convention mécanique sans alternative débattue (elle va dans `CLAUDE.md`), une règle qu'un test d'architecture garde déjà et dont le pourquoi est évident.
- L'ADR doit être rédigé au moment où la décision se prend, en général au plan, et jamais après coup pour cocher une case ; l'entrée du journal du chantier qui prend la décision doit porter la ligne « Portée : projet, ADR NNNN ».
- L'état d'un ADR doit être donné par l'emplacement de son fichier, jamais par un statut écrit : proposé dans le dossier `adr/` du chantier qui le rédige, rejeté dans son `adr/rejected/`, en vigueur à la racine du dossier des ADR, remplacé dans le sous-dossier `superseded/` de ce dossier. La racine du dossier des ADR ne doit contenir que des règles en vigueur.
- Un ADR ne doit entrer dans le dossier des ADR, ou dans un `adr/rejected/`, que par `/atelier:adr`, sur l'accord explicite de l'utilisateur (ADR 0013), après une relecture indépendante de son contenu quand il s'agit d'une acceptation. Un ADR proposé ne doit quitter le dossier `adr/` de son chantier que par l'acceptation, le rejet ou sa recréation sous un numéro libre ; un ADR dont on ne veut plus se rejette, il ne se supprime pas.
- Un ADR en vigueur, remplacé ou rejeté ne doit jamais être modifié, sauf par la commande d'acceptation d'un nouvel ADR qui le remplace : elle y ajoute « Remplacée par : NNNN », retire une éventuelle ligne de statut et le passe dans `superseded/`. Un changement d'un ADR en vigueur, même partiel, est un nouvel ADR qui réénonce toute la règle et porte « Remplace : NNNN » ; un ADR rejeté ou remplacé se reprend par un nouvel ADR, sans « Remplace ».
- Un ADR doit porter une seule décision (un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR), écarter au moins deux options dont le statu quo, nommer au moins une conséquence négative, et se formuler en « doit / ne doit jamais » en énonçant la règle voulue. Il ne doit jamais contenir de contenu de chantier (écart du code, plan d'action, liste de corrections) : ce qui n'est pas encore appliqué est une suite du chantier qui l'écrit.

## Alternatives rejetées
- Le statu quo : un ADR proposé en fin de `/atelier:close`, un statut écrit dans le fichier, un dossier que l'agent écrit librement. C'est ce modèle qui a laissé douze décisions sans ADR et permettait à l'agent d'accepter ses propres règles.
- Garder un statut écrit dans le fichier, protégé par la garde et contrôlé par la CLI : il faut toujours ouvrir chaque fichier pour savoir ce qui s'applique, la garde devrait analyser le contenu d'une édition au lieu de son chemin, et les ADR proposés se mêlent aux règles en vigueur.
- Amender un ADR en vigueur par une entrée datée, comme une spec signée (ADR 0012) : la règle devient la somme d'un texte et de ses retouches, elle ne se lit plus d'un bloc, et un remplacement partiel cache ce qui a été défait.
- Un fichier registre unique des ADR et de leur statut : chaque chantier le modifierait, source de conflits de fusion entre branches, et l'état y serait encore écrit au lieu d'être vu.

## Conséquences
- La racine du dossier des ADR se lit comme la liste des règles en vigueur ; un relecteur la reçoit d'une commande, sans ouvrir les fichiers.
- Coût : chaque décision de portée projet attend l'utilisateur (relecture, accord), et un chantier ne se clôt pas tant qu'un de ses ADR reste proposé.
- Coût : changer une phrase d'une règle oblige à réécrire tout l'ADR et à repasser par une acceptation.
- Limite : la protection du dossier des ADR est un garde-fou, pas une barrière (ADR 0004) ; par le shell, l'agent peut déplacer un ADR, le commiter ou lancer la commande d'acceptation sans accord, et seuls la fin de tour, la revue et l'utilisateur le voient.
- Les ADR rédigés avant cette règle gardent leur ligne de statut, inerte, jusqu'à leur remplacement.
