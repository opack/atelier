# Décisions : FEAT-62 Langue du projet

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : la langue des documents se fixe par chantier, avec un défaut par projet
- Contexte : une langue unique par projet (ADR 0009) rend l'historique illisible dès qu'elle change. L'utilisateur propose une langue par chantier, sans ajouter une clé partout.
- Écarté : signaler sans bloquer les documents de l'autre langue, parce que l'historique resterait à traduire ; refuser le changement, parce qu'un seul document mal formé bloquerait le projet.
- Conséquence : ADR 0009 à remplacer, cadre d'EPIC-14 à amender.
- Portée : projet, ADR 0056

## 2026-12-23 (Claude) : une spec sans `language` est en français, et ne suit pas la langue du projet
- Contexte : pour éviter la clé partout, il faut donner un sens à son absence.
- Écarté : suivre la langue du projet, parce que changer ce réglage ferait relire toutes les anciennes specs dans la mauvaise langue.
- Conséquence : seules les specs dans une autre langue portent la clé, posée par le template.
- Portée : projet, ADR 0056

## 2026-12-23 : les valeurs d'en-tête sont techniques et toujours en anglais
- Contexte : `slice: chantier` et `chantier-review` (REF-41/F1). Règle posée par l'utilisateur, sauf `title` et éventuellement `branch`.
- Écarté : des valeurs traduites, parce qu'une valeur machine changerait avec la langue ; un REF séparé, parce que le sujet est le même.
- Conséquence : rupture annoncée, specs du dépôt corrigées dans ce chantier.
- Portée : projet, ADR 0057

## 2026-12-23 : FEAT-62 livre une consigne de langue, sans réécrire les skills
- Contexte : les skills citent des titres français jusqu'au lot 6 d'EPIC-14.
- Écarté : la CLI seule, parce qu'un projet anglais resterait inutilisable jusqu'au lot 6.
- Conséquence : la consigne disparaît avec le lot 6.

## 2026-12-23 (Claude) : la suite FEAT-119/F8 est reprise ici
- Contexte : `atelier move` écrit des textes français en dur dans `decisions.md`, ce qui contredit l'AC-5.
- Écarté : la laisser ouverte, parce qu'un chantier anglais recevrait une entrée française.
- Conséquence : `rel_origin` la cite, elle se ferme à la clôture.
