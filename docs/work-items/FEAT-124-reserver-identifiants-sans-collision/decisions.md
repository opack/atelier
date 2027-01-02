# Décisions : FEAT-124 Réserver identifiants et numéros d'ADR sans collision entre développeurs

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.
-->

## 2026-12-17 : réservation par push dès le choix du numéro, vérification après push, et abandon systématique par celui qui voit un autre porteur
- Scindé à la relecture de l'ADR (AD1) : numéros d'ADR dans l'ADR 0053, identifiants de chantier dans l'ADR 0054.
- Contexte : collisions possibles entre développeurs ; la réservation des identifiants de chantier n'a lieu qu'à la fin du cadrage, et rien ne vérifie après le push.
- Écarté : une ref git dédiée par numéro, parce qu'une session cloud ne peut pas la pousser (HTTP 403, essayé le 2026-12-17) et qu'elle ferait un second système de réservation ; les numéros d'un outil de tickets, parce que les petits chantiers de suite n'y sont pas ; départager par la date du commit, parce que deux porteurs pourraient garder le numéro.
- Portée : projet, ADR 0053
- Portée : projet, ADR 0054

## 2026-12-17 : un ADR réservé puis lâché aussitôt est supprimé
- Contexte : son numéro appartient à l'autre porteur ; le rejeter laisserait deux ADR du même numéro.
- Écarté : le rejeter sous son numéro (règle de l'ADR 0047), parce qu'il créerait un doublon permanent.
- Portée : projet, ADR 0053

## 2026-12-17 : en local, la branche lâchée déjà poussée est supprimée du remote
- Contexte : sans suppression, elle porte encore l'identifiant lâché.
- Écarté : la laisser, pour cette raison.
- Conséquence (relecture de la spec, SB2, SD7) : la suppression ne vise que la branche de réservation, vide, créée par ce passage ; la CLI refuse toute autre branche.

## 2026-12-17 : trois tentatives au plus, délai aléatoire de 1 à 5 secondes entre deux
- Contexte : deux porteurs qui poussent avant que l'un vérifie lâchent tous les deux.
- Conséquence : au-delà de trois échecs, la skill s'arrête et l'utilisateur tranche.

## 2026-12-17 : TDD oui
- Contexte : la détection d'un autre porteur (références retenues, exclusion des ancêtres de `HEAD`) est une logique pure avec des pièges.

## 2026-12-17 : relecture de la spec, tous les points corrigés
- SB1 : le conflit porte sur le numéro, tous préfixes confondus (AC-3).
- SB2 : un chantier se réserve par un commit vide avant tout dossier ; dossier, spec et `atelier use` après la vérification seulement. Écarté : renuméroter (ADR 0050, `commit-docs`, upstream de la branche renommée), et une commande qui recrée le squelette, plus coûteuse.
- SB3 : l'ADR 0053 réénonce le fetch de l'acceptation et les sous-dossiers.
- SD1 : questions du §3 avant `next-id`, puis aucune interaction jusqu'à la vérification.
- SD2 : mêmes sources que `next-id`, hors ancêtres de `HEAD` et branches qui contiennent `HEAD` ; branche distante calculée par la CLI.
- SD3 : pour un ADR, règle de porteur de `adr accept --check`.
- SD4 : réservation et vérification dans le compagnon (AC-13).
- SD5 : identifiant fourni signalé, jamais lâché (AC-10).
- SD6 : la CLI rend verdict, porteurs et délai (AC-8).
- SD8 : la suppression d'un ADR lâché est la recréation sous un numéro libre de l'ADR 0014.
- SD9 : limite des clones à refspec restreint documentée, pas codée (ce dépôt récupère `refs/heads/*`).
- SD10 : AC-9 (après trois échecs) et AC-14 (site, skills).

## 2026-12-17 : seconde relecture de la spec, tous les points corrigés
- SB4 : l'ADR 0053 réénonce « ne bloque jamais l'acceptation » de l'ADR 0047.
- SD11 : nouvelle commande `atelier reserve <ID>` pour le commit vide (AC-16). Écarté : `commit-docs`, qui exige le dossier du chantier.
- SD12 : branche créée par la skill (supprimée si lâchée) contre branche gardée (le commit reste), en local comme en cloud ; la CLI rend la branche de retour ; titre et modèle de nom de branche demandés avant `next-id`.
- SD13 : en compagnon, réservation sans vérification ni lâcher (compagnon non partagé, une seule branche).
- SD14 : après un push refusé, on vérifie quand même ; seul un fetch en échec y renonce.
- SD15 : un identifiant fourni est d'abord comparé aux sources de `next-id` (AC-15).
- SD16 : dossier et spec créés aussi sans réservation (signalée) ou après le choix de l'utilisateur.
- SD17 : nuance « numéro encore visible » de l'ADR 0047 rétablie ; conséquence du double abandon face au cloud.
- SD18 : AC-8 testé par tirage injecté, tirage réel vérifié par revue.
- Idée retenue : `git fetch --prune` avant numérotation et vérification (porteurs fantômes).

## 2026-12-17 : relecture de l'ADR 0053, tous les points corrigés
- AD1 : ADR scindé ; 0053 pour les numéros d'ADR (remplace 0047), 0054 pour les identifiants de chantier.
- AD2 : l'abandon ne vaut qu'à la vérification qui suit la réservation ; une collision découverte plus tard recrée l'ADR proposé sous un numéro libre.
- AD3 : la raison de la suppression d'un ADR lâché (doublon permanent sinon) est dans l'ADR.
- AD4 : raison corrigée pour « la CLI récupère et pousse ».
- AD5 : alternatives ajoutées : signaler sans lâcher, numéro provisoire.
- AD6 : seuls l'absence ou l'échec ne bloquent pas ; l'arrêt après la borne reste permis.
- AD7 : garantie nuancée pour l'identifiant fourni (ADR 0054).
- AD8 : sources du numéro de chantier précisées ; phrase de réservation réécrite.
- AD9 : nombre de tentatives borné par la CLI, le chiffre (trois) reste dans la spec.
- Rétabli : « sans remote choisi » dans les conséquences.
- À traiter au plan : un push refusé parce qu'une branche du même nom existe ne doit pas faire exclure cette branche distante comme « la sienne » (idée de la relecture) ; la branche distante n'est exclue que si elle contient `HEAD` ou en est un ancêtre.

## 2026-12-17 : ADR 0053 acceptée par Claude

## 2026-12-17 : relecture de l'ADR 0054, tous les points corrigés
- AD10 : « le protocole ne renomme jamais » ; une collision découverte plus tard ne lâche rien ; absence de sortie écrite en coût.
- AD11 : une branche n'est écartée comme celle du porteur que si elle contient sa réservation (ferme le cas du push refusé par une branche du même nom).
- AD12 : suppression locale et distante de la seule branche de réservation créée pour l'occasion ; jamais une autre branche.
- AD13 : double abandon pour toute branche gardée ; push en échec parmi les cas sans réservation ; commit vide étranger dans l'historique après fusion.
- AD14 : alternative « nom de branche seul, sans commit vide » écartée.
- AD15 : formulation en « doit » ; doublon retiré ; raison de « plus aucune interaction » écrite.
- À amender dans la spec au plan : §3 et AC-4 (exclusion de la branche distante sous condition de réservation, AD11) ; AC-9 (« rien en cloud » devient « branche gardée »).

## 2026-12-17 : ADR 0054 acceptée par Claude

## 2026-12-17 : plan validé en six tranches, sans nouvel ADR
- Contexte : proposition du planner ; tranches 2 (vérification) et 3 (lâcher, qui supprime des branches) gardées séparées pour une revue propre de la zone critique.
- Écarté : fusionner les tranches 2 et 3, parce que la suppression de branche mérite sa revue ligne à ligne.
- Conséquence : un `/atelier:amend` suit avant les tests : borne `--attempt` dans AC-8, AC-18 (tolérance de `check-commits`), refus quand `HEAD` n'est pas la réservation, AC-14 étendu à `ADR_CREATION_RECIPE` et `templates/decisions.md` ; AC-18 rejoint ensuite la tranche 1.
- Choix internes : réservation R = `HEAD` à la vérification ; branche créée reconnue à son nom qui porte le numéro ; nom de branche sans convention construit par la CLI ; gardes de `reserve` (HEAD détaché, branche par défaut).

## 2026-12-17 : branche officielle de FEAT-124 : claude/wonderful-cerf-wgd18m → feat/FEAT-124-reserver-identifiants-sans-collision
- Raison : branche nommée selon la convention d'atelier, à la demande de l'utilisateur
- Conséquence : claude/wonderful-cerf-wgd18m existe encore avec son en-tête périmé ; feat/FEAT-124-reserver-identifiants-sans-collision fait foi.

## 2026-12-17 : chantier abandonné au profit d'une branche de réservation unique
- Raison : le protocole « réserver, vérifier, lâcher » (ADR 0053, 0054) dépend de la vie des branches de chantier et pollue l'historique ; l'utilisateur retient une seule branche longue `atelier` (protégée : ni force push ni suppression), avec les fichiers `last-work-item-id` et `last-adr-id`. Réserver = lire le fichier sur `origin/atelier`, écrire +1 dans un commit `reserve <ID> · <titre>` construit sans checkout, pousser sans force, recommencer si le push est refusé. Le registre est `git log atelier`. Démarrage ou recréation : le max des sources actuelles.
- Conséquence : un nouveau chantier avec `rel_replaces: FEAT-124` reprend le sujet ; ses ADR remplaceront 0047 (voir l'entrée sur l'annulation de l'acceptation de 0053 et 0054). Aucun code écrit. Inexactitude à corriger là-bas : la spec et les ADR 0053 et 0054 disent qu'une session cloud ne pousse que sa propre branche ; en fait, elle pousse toute branche sous `refs/heads/` (seules les refs hors `refs/heads/` sont refusées).

## 2026-12-17 : ADR 0053 rejetée par Opack

## 2026-12-17 : ADR 0054 rejetée par Opack

## 2026-12-17 : acceptation des ADR 0053 et 0054 annulée avant la fusion
- Raison : les ADR 0053 et 0054 avaient été acceptés sur la branche du chantier, jamais sur la branche par défaut ; fusionner le chantier abandonné les aurait mis en vigueur pour un protocole jamais implémenté, et aurait remplacé l'ADR 0047, qui décrit ce qui tourne encore.
- Conséquence : l'ADR 0047 reste en vigueur (rendu à son état de la branche par défaut) ; 0053 et 0054 passent dans `adr/rejected/` du chantier, faute de chantier ouvert pour `atelier adr reject`. Leurs numéros restent pris. Le chantier qui remplace FEAT-124 proposera ses propres ADR, qui remplaceront 0047.
