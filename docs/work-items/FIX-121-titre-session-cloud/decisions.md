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

## 2026-12-15 (Claude) : constats de l'implémentation sur les points à vérifier de la spec
- SD5 : non vérifié si Claude Code documente `CLAUDE_CODE_REMOTE` (pas de doc accessible depuis le conteneur) ; la page des limites ne nomme pas la variable, conformément à la règle de la spec. À nommer si la vérification montre qu'elle est documentée.
- Jeton de session (§3) : le conteneur expose des variables d'accès aux sessions (fichier de jeton d'ingress, URL d'ingress, jeton de messagerie), sans qu'on ait vérifié qu'un hook les voie ni qu'elles ouvrent l'API des sessions. Écarté : appeler cette API depuis le hook, chemin non documenté ; le passage par l'agent reste le contournement.
- SD4, état perdu en conteneur neuf : non sondé ; `.atelier/` est ignoré par git (`.gitignore`), donc absent d'un conteneur neuf qui reclone le dépôt ; la page le dit avec la réserve « pas encore confirmé par un essai ».
- AC-7 et SD1 (essai réel, renommage dans l'app) : à faire après le commit ; la page dit « pas encore éprouvé » en cloud, à mettre à jour avec la version de Claude Code observée.

## 2026-12-15 (Claude) : points de l'overfit-checker
- OD1 (correction directe) : corrigé, apostrophes typographiques dans les lignes ajoutées à la page des limites.
- OD2 (correction directe) : corrigé, la page ne dit plus que le signal n'est pas documenté, seulement que sa documentation n'est pas établie (SD5 non vérifié).

## 2026-12-16 : essai en session cloud (AC-7, SD1, SD4, SD5), avant la fusion
- Contexte : RB1 de la revue 1 ; le plugin actif sur ce dépôt est celui de `main` (ADR 0008), donc l'enchaînement complet ne peut s'éprouver qu'après la fusion. Essai fait dans la session de ce chantier, Claude Code 2.1.348, `CLAUDE_CODE_ENTRYPOINT=remote_desktop`.
- Canal de l'agent : le hook de la branche, lancé à la main, rend `sessionTitle` et la phrase du cloud ; `set_session_title` applique le titre, que le serveur affiche aussitôt ; le titre local n'en est pas modifié (pas de blocage du hook au prompt suivant, risque de SD2).
- SD1 : un renommage fait dans l'app (« sonde SD1 ») arrive dans le titre local (entrée `custom-title` du transcript) ; au prompt suivant, le hook s'est tu (état inchangé) : ce renommage est protégé comme `/rename`.
- SD4 : la session a repris sur une autre machine (noyau et date de démarrage différents) et `.atelier/session-titles.json` a été conservé ; seul un conteneur neuf, dépôt recloné, le perdrait (non observé, `.atelier/` étant ignoré par git).
- SD5 : `CLAUDE_CODE_REMOTE` est documentée (https://code.claude.com/docs/en/env-vars : posée à `true` en session cloud, à lire depuis un hook ; https://code.claude.com/docs/en/hooks : absente du CLI local, Remote Control a `CLAUDE_CODE_BRIDGE_SESSION_ID`). Remote Control n'est donc pas concerné par la détection.
- Écarté : tout l'essai après la fusion (la page resterait floue sur SD1 alors qu'il se tranchait aujourd'hui).
- Conséquence : AC-7 amendé (enchaînement complet en suite du bilan) ; RD4 : duplication des utilitaires de test acceptée (Opack).
