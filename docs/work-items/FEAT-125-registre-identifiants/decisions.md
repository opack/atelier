# Décisions : FEAT-125 Réserver identifiants et numéros d'ADR par une branche registre

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## 2026-12-17 : registre des numéros sur une branche `atelier`, réservation par la CLI
- Contexte : FEAT-124 abandonné ; sa conception (fin de son `decisions.md`) est reprise : branche longue `atelier`, fichiers `last-work-item-id` et `last-adr-id`, commit `reserve <ID> · <titre>` construit sans checkout, push sans force, nouvelle tentative si refusé, amorçage au maximum des sources actuelles.
- La CLI (`atelier reserve`) fait toute la boucle. Écarté : la skill enchaîne les commandes git avec des valeurs de la CLI, parce que chaque tentative ferait un aller-retour.
- Une fois amorcé, le registre est la seule source. Écarté : max(registre, sources), deux sources de vérité et une lecture coûteuse à chaque fois.
- En compagnon, la branche vit dans le compagnon, jamais dans le dépôt du code (ADR 0021).
- L'ADR remplace 0047, seul en vigueur sur `main` ; 0053 et 0054, jamais fusionnés, vont dans ses alternatives rejetées.
- Portée : projet, ADR 0055

## 2026-12-17 : un identifiant fourni n'est accepté que s'il est déjà réservé
- Contexte : un identifiant fourni sert à reprendre une réservation sans chantier (session interrompue, chantier perdu). Accepté si un commit `reserve <ID> · …` existe sur la branche `atelier` distante et qu'aucun dossier ne le porte ; sinon refusé.
- Écarté : le réserver s'il dépasse le dernier numéro, parce qu'il ferait de gros trous dans le compteur ; un identifiant calqué sur un ticket relève de TEC-64/F2.
- Portée : projet, ADR 0055

## 2026-12-17 : `atelier conventions reserves-id` retiré, push du brouillon gardé
- Contexte : le push du brouillon ne réserve plus rien ; il reste comme sauvegarde du brouillon et pour en faire une PR avant la réalisation.

## 2026-12-17 : TDD oui
- Contexte : lecture du registre, amorçage, nouvelle tentative après un push refusé : des paires entrée / sortie testables sur deux clones d'un dépôt nu.
