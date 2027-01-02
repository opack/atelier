# 0047. Le numéro d'un ADR est le plus grand vu après récupération du remote, plus un, et se réserve par un push dès la création

- Date : 2026-12-13
- Chantiers d'origine : EPIC-50, FEAT-53, FIX-113
- Remplace : 0023
- Remplacée par : 0055

## Contexte
Le numéro d'un ADR se calcule sur le dossier des ADR et sur les dossiers `adr/` des chantiers, dans l'arbre courant et dans toutes les branches connues (ADR 0023). Un ADR ne se modifie plus une fois en vigueur, remplacé ou rejeté (ADR 0014) : un numéro en double ne se corrige pas après coup, et seul le numéro d'un ADR reste stable quand son chemin change avec son état.

L'ADR 0023 acceptait que la numérotation ne voie que les branches déjà récupérées. Le 2026-12-09, FEAT-107 et FEAT-89 ont pris tous deux le numéro 0032 : ils ont très probablement créé chacun leur ADR au début de la discussion de leur plan, et ne l'ont poussé qu'avec le plan, à quatorze minutes d'intervalle ; FEAT-89 a dû le renuméroter. Les identifiants de chantier, calculés de la même façon, ne se heurtent plus depuis que `/atelier:new` récupère le remote avant de numéroter et pousse aussitôt le brouillon qui porte l'identifiant. Cet ADR réénonce toute la règle de l'ADR 0023 et y ajoute la récupération et la réservation.

## Décision
- Le numéro d'un nouvel ADR doit être le plus grand numéro trouvé dans le dossier des ADR et dans les dossiers `adr/` des chantiers, sous-dossiers compris, dans l'arbre courant et toutes les branches connues, plus un.
- Le remote du dépôt qui porte les ADR doit être récupéré juste avant de prendre un numéro, et une fois au début de l'acceptation d'un ADR, avant le premier contrôle de son numéro.
- Un ADR proposé doit être commité seul et poussé dès sa création, avant toute rédaction de son contenu : c'est ce push qui réserve son numéro.
- Ni la récupération ni le push ne doivent jamais bloquer la création ou l'acceptation d'un ADR ; leur absence ou leur échec doit être signalé : le numéro n'est alors pas réservé.
- Un numéro ne doit jamais être réutilisé, ni un trou comblé : un ADR réservé dont on ne veut plus se rejette, il ne se supprime jamais.
- Un ADR doit se citer par son numéro, jamais par son chemin.

## Alternatives rejetées
- Le statu quo de l'ADR 0023 (branches connues seulement, ADR poussé avec le commit de l'étape) : la fenêtre entre la création et le push dure toute une discussion, et la collision du 2026-12-09 s'y est produite.
- Récupérer le remote sans réserver : un ADR encore local reste invisible aux autres chantiers ; le cas observé n'aurait sans doute pas été évité.
- Attribuer le numéro à l'acceptation, avec un numéro provisoire avant : les citations faites pendant le chantier (journal, plan, spec) changeraient de numéro.
- Un fichier registre des numéros : chaque chantier le modifierait, source de conflits de fusion entre branches.
- Faire récupérer et pousser par `atelier adr new` lui-même : l'ADR 0026 a écarté de confier à la CLI les commandes git qui agissent : le push suit un accord que la skill recueille (l'utilisateur peut le refuser), et une commande de numérotation deviendrait dépendante du réseau.

## Conséquences
- Un numéro se lit sans ambiguïté dans un journal, un plan ou une spec, d'une branche à l'autre, et, quand la récupération et le push ont lieu, une collision ne peut plus naître que dans les quelques secondes entre la récupération et le push d'un autre chantier.
- Coût : un ou deux commits et pushs de plus par ADR (la réservation, puis son contenu quand l'étape ne le commite pas avec ses documents), et un ADR vide visible sur la branche jusqu'à ce que son contenu soit rédigé.
- Coût : un ADR pris trop vite ne s'efface plus ; il se rejette et laisse un trou dans la numérotation.
- Coût : sans remote, sans remote choisi, sur une branche qui ne se pousse pas (branche par défaut, HEAD détaché) ou quand la récupération ou le push échoue, rien n'est réservé : la collision redevient possible, et elle apparaît à l'acceptation ou au plus tard quand les deux ADR se retrouvent dans un même arbre ; l'ADR encore proposé se recrée alors sous un numéro libre.
- Coût : si deux ADR en double sont déjà en vigueur, la règle ne prévoit aucune sortie, puisqu'un ADR en vigueur ne se modifie pas et qu'un numéro ne se réutilise pas.
- Une branche supprimée sans avoir été fusionnée libère ses numéros, qui peuvent être redonnés : « jamais réutilisé » ne vaut que pour les numéros encore visibles.
