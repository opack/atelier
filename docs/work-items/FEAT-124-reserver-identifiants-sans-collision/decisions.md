# Décisions : FEAT-124 Réserver identifiants et numéros d'ADR sans collision entre développeurs

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.
-->

## 2026-12-17 : réservation par push dès le choix du numéro, vérification après push, et abandon systématique par celui qui voit un autre porteur
- Contexte : collisions possibles entre développeurs ; la réservation des identifiants de chantier n'a lieu qu'à la fin du cadrage, et rien ne vérifie après le push.
- Écarté : une ref git dédiée par numéro, parce qu'une session cloud ne peut pas la pousser (HTTP 403, essayé le 2026-12-17) et qu'elle ferait un second système de réservation ; les numéros d'un outil de tickets, parce que les petits chantiers de suite n'y sont pas ; départager par la date du commit, parce que deux porteurs pourraient garder le numéro.
- Portée : projet, ADR 0053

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
