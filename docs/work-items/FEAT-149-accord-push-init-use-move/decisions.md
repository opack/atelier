# Décisions : FEAT-149 Accord de push proposé par /atelier:init, respecté par /atelier:use et /atelier:move

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-27 (Claude) : l'autorisation de push vit dans la section Process du `CLAUDE.md`
- Contexte : il fallait un endroit que toute session lit et que `/atelier:init` sait déjà apporter, aux projets neufs comme installés.
- Écarté : une clé de `.claude/atelier.json` ou une option du plugin, parce que la restriction vient des consignes de la session, que seul un accord écrit lève ; les règles `permissions`, parce que ce n'est pas l'outil qui refuse le push.
- Conséquence : même mécanisme que FEAT-144 ; aucun ADR, car revenir en arrière coûte une ligne de template.
