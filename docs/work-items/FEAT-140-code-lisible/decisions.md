# Décisions : FEAT-140 Code lisible : fichiers de référence et relecture de la clarté

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-24 : branche officielle de FEAT-140 : claude/elegant-johnson-tyfkq3 → feat/FEAT-140-code-lisible
- Raison : suivre la convention de nommage des branches plutôt que la branche imposée par la session
- Conséquence : claude/elegant-johnson-tyfkq3 existe encore avec son en-tête périmé ; feat/FEAT-140-code-lisible fait foi.

## 2026-12-24 : une référence est une copie figée, pas un fichier vivant
- Contexte : où les agents trouvent le style à imiter.
- Écarté : nommer dans `CLAUDE.md` des fichiers du code, parce qu'ils évoluent et donneraient leur propre dérive en exemple.
- Conséquence : des copies versionnées à part, que l'utilisateur fait évoluer quand il le décide.

## 2026-12-24 : les agents lisent les références, l'utilisateur seul les écrit
- Contexte : un agent qui renomme une fonction partout modifierait les copies au passage.
- Écarté : laisser le dossier libre en s'en remettant à la consigne ; permettre la création seule, parce que l'utilisateur pose les copies lui-même.
- Conséquence : la garde refuse à un agent de créer ou modifier un fichier du dossier ; `reviewer` signale ce qui y a changé par le shell. Un signalement en fin de tour est écarté : plus de code, et il se déclencherait aussi quand l'utilisateur pose ses copies (SD14).

## 2026-12-24 : dossier fixe `docs/code-references/`, sans réglage (SD1)
- Contexte : l'utilisateur proposait un réglage, avec `.claude/references` par défaut, en vue d'autres agents que Claude Code (EPIC-135).
- Écarté : `.atelier/`, état local ignoré par git ; `.claude/`, lié à un agent et compté comme du code par la revue ; un réglage, parce qu'aucun projet n'a besoin d'un autre dossier et qu'EPIC-135 garde les emplacements actuels.
- Conséquence : une clé s'ajoutera sans rupture si un projet en a besoin.

## 2026-12-24 : un point de clarté n'est jamais bloquant
- Contexte : classement des remarques de `reviewer`.
- Écarté : un bloquant, parce qu'un code peu clair n'échoue pas ; une simple information, parce que rien ne serait corrigé.
- Conséquence : correction directe ou décision ; un retrait de code garde la preuve de l'ADR 0066 (SB1).
