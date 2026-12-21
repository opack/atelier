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

## 2026-12-21 : relecture de la spec, tous les points corrigés
- Preuve (SD7) : le 2026-12-17, cette session cloud, imposée sur `claude/nice-lovelace-3nucqg`, a poussé `refs/heads/feat/FEAT-125-registre-identifiants` (`git push -u origin feat/FEAT-125-registre-identifiants`, branche vue par `git ls-remote --heads origin`).
- SB1 : filet des noms de branche du remote (`ls-remote --heads`) au calcul du numéro candidat ; un numéro donné sans réservation est rattrapé dès que sa branche est poussée. Écarté : une réservation de rattrapage au push du brouillon, plus lourde, avec renumérotation si le numéro est déjà pris.
- SB2 : l'amorçage récupère toutes les branches et lit les dossiers de chantier de toutes les branches.
- SD1 : format `<entier>\n`, lecture stricte ; une branche `atelier` qui n'est pas un registre n'est jamais poussée (AC-15).
- SD2 : `reserve` pousse sans demander ; exception à la raison de l'ADR 0026, écrite dans l'ADR 0055 ; le premier amorçage annonce la création de la branche.
- SD3 : remote de la branche par défaut, indépendant de la branche courante.
- SD4 : codes 0, 3 et 1 ; arguments validés avant tout accès réseau (AC-17) ; `adr new` crée l'ADR même sans réservation.
- SD5 : push sans invite, délai borné, classement par `--porcelain` (AC-18), durée totale bornée.
- SD6 : `atelier reserve --check <ID>`, dossiers de toutes les branches ; sans registre lisible, accepté avec l'avertissement « non vérifié ».
- SD8 : récupération au début de l'acceptation d'un ADR et « ni un trou comblé » gardés dans l'ADR 0055.
- SD9 : nom de la branche après la réservation.
- SD10 : pages du site complétées ; protection limitée au force push et à la suppression ; exclusion de la CI.
- SD11 : concurrence provoquée par un hook `pre-push` dans le clone A.
- Portée : projet, ADR 0055
