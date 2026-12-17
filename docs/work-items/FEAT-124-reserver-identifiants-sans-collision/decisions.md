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

## 2026-12-17 : en local, la branche lâchée déjà poussée est supprimée du remote, sur accord de l'utilisateur
- Contexte : sans suppression, son dossier garde l'identifiant lâché et `/atelier:list` le signale en double.
- Écarté : la laisser, pour cette raison.

## 2026-12-17 : trois tentatives au plus, délai aléatoire de 1 à 5 secondes entre deux
- Contexte : deux porteurs qui poussent avant que l'un vérifie lâchent tous les deux.
- Conséquence : au-delà de trois échecs, la skill s'arrête et l'utilisateur tranche.

## 2026-12-17 : TDD oui
- Contexte : la détection d'un autre porteur (références retenues, exclusion des ancêtres de `HEAD`) est une logique pure avec des pièges.
