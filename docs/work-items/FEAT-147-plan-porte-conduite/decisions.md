# Décisions : FEAT-147 Le plan porte la conduite du chantier

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-27 : un seul chantier, qui remplace FEAT-132
- Contexte : plan obligatoire, TDD et supervision au plan touchent les mêmes skills, le même format et les mêmes pages du site.
- Écarté : trois chantiers, parce que chacun réécrirait les mêmes textes et que le format changerait trois fois ; amender FEAT-132, parce que le périmètre triple.
- Conséquence : FEAT-132 (spec signée, sans code) est à abandonner.

## 2026-12-27 : plan obligatoire pour tous les types, sans plan allégé
- Contexte : sans plan, le TDD et la supervision n'ont pas d'autre place que la spec.
- Écarté : un plan court écrit sans le planner pour les petits chantiers, parce qu'un second chemin contournerait un défaut du planner au lieu de le corriger.
- Conséquence : deux règles de découpage pour le planner, effort faible pour un changement microscopique.

## 2026-12-27 : tout écart au niveau souhaité demande l'accord de l'utilisateur
- Contexte : en `minimal`, l'IA valide le plan et fixerait donc seule sa supervision.
- Écarté : un plafond de souplesse, plus compliqué à expliquer ; laisser l'IA durcir seule (FEAT-132), parce qu'un seul principe suffit.
- Conséquence : l'IA ne change jamais un niveau seule ; `set-supervision` n'a pas d'option `--ai`.

## 2026-12-27 : le niveau souhaité n'est pas conservé
- Contexte : la revue du chantier n'appartient à aucune tranche ; il lui faut un niveau.
- Écarté : garder l'intention au plan, parce qu'elle y est déjà traduite tranche par tranche.
- Conséquence : la revue du chantier suit le niveau le plus strict déclaré au plan.

## 2026-12-27 : l'IA peut écarter le TDD sur tout le chantier en `minimal`
- Contexte : l'ADR 0063 l'écartait, pour ne pas vider la signature d'une garantie.
- Écarté : garder le TDD du chantier dans la spec, parce que c'est un choix de réalisation.
- Conséquence : chaque tranche de code sans TDD est motivée et figure au dossier de décisions ; l'ADR 0063 est à remplacer.

## 2026-12-27 : le `SPIKE` suit le cycle commun
- Contexte : sans TDD, il a aujourd'hui un parcours à part et une revue facultative.
- Écarté : garder cette exception, parce qu'un plan minimal suffit à le faire entrer dans le cycle.
- Conséquence : sa revue devient obligatoire.

## 2026-12-27 : branche officielle de FEAT-147 : claude/gifted-edison-wd9dvg → feat/FEAT-147-plan-porte-conduite
- Raison : branche nommée selon la convention d’atelier, à la demande de l’utilisateur
- Conséquence : claude/gifted-edison-wd9dvg existe encore avec son en-tête périmé ; feat/FEAT-147-plan-porte-conduite fait foi.

## 2026-12-27 : relecture de la spec, SB1 à SB6 et SD1 à SD12 retenus
- Contexte : premier passage de `spec-critic` ; l'utilisateur a retenu les 18 points, avec une variante pour SB3 et SD2.
- Écarté : pour SB3, contrôler aussi les chantiers clos, qui portent tous les anciennes clés ; pour SD2, garder dans la spec la trace des tranches menées en `minimal`, parce que le dossier de décisions suffit à dire s'il est à présenter.
- Conséquence : chaque point est cité dans la spec là où il change quelque chose. Les numéros des ADR et leur ligne de portée s'ajoutent à la conception, quand ils sont réservés (SD7).
