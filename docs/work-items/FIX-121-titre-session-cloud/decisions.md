# Décisions : FIX-121 Titre de session appliqué en session cloud

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-15 : en session cloud, deux canaux pour le titre (sessionTitle et additionalContext)
- Contexte : FEAT-107 avait retenu « un seul canal par session » (`sessionTitle` hors Projet, `additionalContext` en Projet) et écarté le doublon des deux. En session cloud, `sessionTitle` est appliqué en local mais n'atteint pas le titre côté serveur (anthropics/claude-code#104473), alors que le titre local reste lu par le hook (`session_title`) et protège un `/rename`. SD6 de la relecture de spec.
- Écarté : `additionalContext` seul, comme en Projet, parce que `sessionTitle` reste le canal nominal qui suffira quand Claude Code poussera ce titre, et que le titre local qu'il pose est ce qui permet au hook de reconnaître son dernier titre ; la décision de FEAT-107 reste vraie hors cloud.
- Conséquence : en cloud seulement, le hook rend les deux canaux quand il écrit ; le retrait de l'`additionalContext` est une suite du bilan liée à #104473. Ne pas « corriger » ce doublon en revenant à FEAT-107.

## 2026-12-15 : les tests du hook de FEAT-107 retirent CLAUDE_CODE_REMOTE de la machine (D1)
- Contexte : l'utilitaire `hookTitle` de `title-hook.test.mjs` (figé, FEAT-107) héritait de tout l'environnement ; en session cloud (`CLAUDE_CODE_REMOTE=true`), ses tests hors Projet deviendraient rouges après le correctif (seconde moitié d'AC-4, SD3).
- Écarté : retirer la variable dans `scripts/git-test-env.mjs` (script dédié à git, un fichier lancé sans `--import` resterait exposé) ; ne rien faire (suite rouge en cloud).
- Conséquence : seule la ligne qui construit `env` dans `hookTitle` change (`CLAUDE_CODE_REMOTE: undefined`), aucune assertion touchée ; son commentaire n'est pas complété (hors de la décision).
