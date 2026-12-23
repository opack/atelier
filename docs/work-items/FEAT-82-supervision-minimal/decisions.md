# Décisions : FEAT-82 Supervision minimal

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : chantier mené en supervision `light`
- Contexte : le défaut du projet est `full`, mais le plan d'EPIC-68 fait de ce lot la preuve réelle de ses AC-3, AC-5 et AC-6.
- Écarté : `full`, parce que l'AC-3 de l'EPIC demanderait un autre chantier.
- Conséquence : le bilan doit dire qui a validé chaque revue de tranche, et comment l'autopilot s'est conduit.

## 2026-12-23 : un chantier signé `tdd: no` n'inscrit pas ses tranches de code au dossier de décisions
- Contexte : le cadre d'EPIC-68 (§4) inscrit toute tranche « TDD : non » qui modifie du code, sans distinguer qui a écarté le TDD.
- Écarté : l'inscrire toujours, parce que l'utilisateur a lui-même décidé `tdd: no` à la signature : ce n'est pas une décision de l'IA.
- Conséquence : seules les tranches que l'IA sort du TDD dans un chantier `tdd: yes` y figurent ; écart de lecture à rapporter au bilan de l'EPIC.

## 2026-12-23 : les assertions figées modifiées ou retirées sont détectées par la CLI
- Contexte : en `minimal`, l'IA peut modifier une assertion figée ; le dossier doit le montrer.
- Écarté : une mention écrite par l'IA dans la raison de la réouverture, parce qu'un oubli resterait invisible là où la garantie baisse.
- Conséquence : comparaison git entre deux gels ; une reformulation sans effet apparaît aussi au dossier.

## 2026-12-23 : SB1, un chantier signé `tdd: no` inscrit ses tranches de code en une ligne groupée
- Contexte : remplace l'entrée « un chantier signé `tdd: no` n'inscrit pas ses tranches de code au dossier de décisions », qui contredisait l'ADR 0036 et EPIC-68 (§4) ; le TDD par tranche reste d'ailleurs un choix de l'IA en `minimal`.
- Écarté : garder l'exclusion, parce qu'il faudrait remplacer l'ADR 0036 et amender l'EPIC.
- Conséquence : plus d'écart à rapporter au bilan de l'EPIC.

## 2026-12-23 : dossier calculé à la demande, sans fichier (SD13)
- Contexte : question laissée ouverte au cadrage.
- Écarté : un fichier du chantier, parce qu'il doublerait `review.md`, `decisions.md` et git, et pourrait s'en écarter.
- Conséquence : la commande répond à tous les niveaux ; la skill `review` ne présente le dossier qu'en `minimal`.

## 2026-12-23 : relecture de la spec, SB1 à SB3 et SD1 à SD15 retenus
- Contexte : premier passage de `spec-critic` ; l'utilisateur a retenu les 18 points.
- Écarté : ne corriger que les bloquants, parce que SD2, SD5, SD9 et SD10 laisseraient des décisions mal attribuées ou du code non relu.
- Conséquence : chaque point est cité dans la spec là où il change quelque chose ; l'assertion neutralisée par des ajouts (SD15) reste une limite documentée.
