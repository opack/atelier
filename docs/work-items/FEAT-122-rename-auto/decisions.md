# Décisions : FEAT-122 Rendre le titre de session à atelier par /rename auto

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-16 : le titre réservé `auto` est fixe, jamais traduit ni réglable
- Contexte : SD2 de la relecture de spec ; `/rename auto` est un geste appris, qu'un futur chantier de langue (FEAT-63) serait tenté de traduire.
- Écarté : mot traduit ou réglable, commande d'atelier, statu quo (voir l'ADR).
- Conséquence : une session ne peut pas s'appeler `auto`.
- Portée : projet, ADR 0051

## 2026-12-16 : retouches de l'ADR 0051 après sa relecture (AD1, AD2)
- AD1 : la conséquence négative dit que le titre `auto` n'est remplacé que hors des fils de Projet et quand atelier a un titre à poser, et que le mot est réservé même là où il est un mot courant.
- AD2 : le renommage annoncé comme une rupture (ADR 0037) est ajouté aux alternatives rejetées.
- Écarté : conditionner la règle à la transmission du titre courant par Claude Code (AD2) ; si Claude Code change, l'ADR sera remplacé.

## 2026-12-16 : ADR 0051 acceptée par Opack

## 2026-12-16 : deux tranches, la scission des tests au début de la tranche en TDD
- Contexte : le planner proposait trois tranches, dont une première pour la seule scission de `title.test.mjs` (déplacement sans changement).
- Écarté : une tranche à part pour la scission, parce qu'elle ajoute une revue pour un déplacement ; elle se fait au début de la tranche 1, dans un commit à part, lisible seul à la revue.
- Conséquence : la ligne du tableau `.atelier/` de `configuration.md` est aussi mise à jour à la tranche 2, par cohérence avec AC-7.

## 2026-12-16 : essai réel de `/rename auto` en session cloud (AC-8), avant la fusion
- Contexte : AC-8 ; le plugin actif sur ce dépôt est celui de `main` (ADR 0008), le hook de la branche est lancé à la main. Session cloud lancée depuis Desktop (`CLAUDE_CODE_ENTRYPOINT=remote_desktop`, `CLAUDE_CODE_REMOTE=true`), Claude Code 2.1.351 (version de la session ; le binaire du conteneur se dit 2.1.350).
- Départ : titre donné à la main « FIX-121 - Titre des sessions », protégé ; dernier titre écrit par atelier « FIX-121 review · … » ; titre attendu « FEAT-122 2/2 · Rendre le titre de session à atelier par /rename auto ».
- Renommage en `auto` par Opack, depuis l'app (pas par `/rename auto`) : le titre local reçu est exactement `auto` (entrée `custom-title` du transcript), sans guillemets ni autre transformation. Le hook de `main` (0.37.1, sans FEAT-122) s'est tu au prompt suivant, état inchangé : attendu.
- Hook de la branche lancé à la main avec le vrai `session_id` et `session_title: "auto"` : il rend `sessionTitle` et la phrase du cloud avec le titre attendu, et retient ce titre ; l'agent l'applique (`set_session_title`) et le titre côté serveur, celui des apps, devient le titre d'atelier.
- Geste : d'après FIX-121, `/rename` et un renommage dans l'app écrivent la même entrée `custom-title` que lit le hook ; `/rename auto` tapé tel quel n'a pas été essayé (RD2 de la revue 1 de la tranche 2).
- Limite de l'essai : lancé à la main, le `sessionTitle` n'est pas appliqué en local par Claude Code ; le titre local reste `auto` jusqu'au prochain prompt où le hook publié l'écrira. L'enchaînement par le hook publié (titre local remplacé au prompt qui suit `/rename auto`) reste à éprouver après la fusion.
