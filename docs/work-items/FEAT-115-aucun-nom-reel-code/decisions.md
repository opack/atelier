# Décisions : FEAT-115 Aucun nom de personne réelle dans le code

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-10 : aucun nom de personne réelle dans le code, règle de méthode portée par l'implementer et contrôlée par la revue
- Contexte : un nom réel s'est retrouvé dans une skill et dans un test de ce dépôt ; la règle ne vivait que dans une mémoire de session. Décision de l'utilisateur (« pourquoi on autoriserait atelier à mettre le nom de l'utilisateur dans le code ? »).
- Écarté : laisser la règle à chaque projet, parce que le risque est le même partout où l'agent connaît un nom.
- Conséquence : exceptions limitées aux traces de validation des documents de chantier et aux logins de dépôt employés comme identifiants techniques.
- Portée : projet, ADR 0042

## 2026-12-10 : les auteurs et committers git sont une source de noms réels, hors bots, GitHub et l'agent
- Contexte : proposé de s'en tenir aux signataires et aux traces pour éviter « Claude » et « GitHub » ; l'utilisateur préfère inclure les auteurs git et exclure ces valeurs.
- Écarté : signataires et traces seulement, parce que sur un projet d'équipe les auteurs des commits sont justement les noms réels les plus probables.
- Conséquence : exclusion des noms terminés par `[bot]`, de `GitHub` et de `Claude` ; la lecture de git se fait dans la CLI (ADR 0026).

## 2026-12-10 : TDD oui, manquement bloquant, exception pour un nom demandé explicitement
- Contexte : questions ouvertes du cadrage, tranchées par l'utilisateur selon les propositions.
- Écarté : une règle sans exception de demande explicite, parce que l'agent refuserait une demande légitime (licence, crédits) ; un manquement « à discuter », parce qu'un nom publié se retire mal.
- Conséquence : la commande des noms se construit en TDD ; consignes des agents et site en tranche « TDD : non ».

## 2026-12-10 : relecture de la spec, traitements acceptés par l'utilisateur
- SB1 (nom d'une trace en prose sans limite définie) : la prose des traces n'est plus lue ; sources = auteurs et committers git, `user.name`, `signed_by`. Le réglage du nom de celui qui décide (FIX-104) s'ajoutera aux sources dans FIX-104, qui en porte le critère (option 1, sans dépendance entre les chantiers).
- Écarté : des délimiteurs autour des noms dans les traces, parce que les traces passées sont en prose et qu'un nom de trace a toujours une source qu'on peut lire directement ; `rel_depends_on: FIX-104`, parce qu'il bloquerait ce chantier.
- SB2 : un login employé pour désigner une personne compte comme un nom ; signataires, `user.name` et traces simulés reçoivent un nom fictif (tests et site de ce dépôt corrigés). Écarté : admettre le login public.
- SD1 documents de chantier couverts, hors traces ; SD2 le relecteur cite l'emplacement, pas le nom ; SD3 demande explicite consignée dans `decisions.md` ; SD4 `user.name` en source, valeur de repli écartée, dépôt sans commit vide, skills qui poursuivent sans la liste ; SD5 exclusion exacte, casses distinctes, `localeCompare` ; SD6 compagnon : commits du code et du compagnon, sans limite ; SD7 coquilles.
