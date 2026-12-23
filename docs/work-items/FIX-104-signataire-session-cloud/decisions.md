# Décisions : FIX-104 Signataire juste en session cloud

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : le nom de l'humain qui décide vient d'`ATELIER_USER`, partout
- Contexte : en cloud, `git config user.name` est le nom de l'agent, et les options du plugin n'atteignent pas les commandes lancées par Bash (ADR 0032)
- Écarté : `ATELIER_USER` avec repli sur `user.name` en local, parce que la règle différerait entre local et cloud ; une option du plugin passée en argument par les skills, parce qu'elle ne vaut pas pour une commande lancée seule
- Conséquence : sans la variable, signature et acceptation ou rejet d'un ADR sont refusés ; `/atelier:init` aide à la régler
- Portée : projet, ADR 0065

## 2026-12-23 : nommer chaque décideur se fait dans un autre chantier
- Contexte : le périmètre élargi noté le 2026-12-10 visait toute trace de décision ; amendements, validations de revue et entrées de `decisions.md` ne nomment aujourd'hui aucun humain
- Écarté : tout faire dans FIX-104, parce que la correction des signatures attendrait une rupture de format
- Conséquence : FIX-104 couvre `signed_by`, la trace d'un ADR et « Validé par » du bilan ; une FEAT suivra pour le reste
