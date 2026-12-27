# Décisions : FIX-116 /atelier:new crée toujours la branche du chantier, sauf demande explicite de rester

## 2026-12-26 : « reste sur cette branche » n'est jamais lu comme `--switch`
- Contexte : le §1 de la skill accepte un équivalent en langage naturel de `--switch`, qui veut dire rester sur la branche créée.
- Écarté : ne rien dire au §3, parce que la demande pourrait être comprise à l'envers et une branche créée malgré elle.
- Conséquence : la phrase garde la branche courante, et le §3 dit qu'elle n'est pas un `--switch`.

## 2026-12-26 : le déroulé du site cite aussi l'accord de push
- Contexte : la spec ne nomme que l'étape 1 de `site/cycle/intention.md` ; l'étape 8 y dit que le brouillon est poussé sauf refus.
- Écarté : s'en tenir à l'étape 1, parce que l'étape 8 devenait incomplète en session cloud.
- Conséquence : une demi-phrase à l'étape 8, avec un lien vers la page d'installation.

## 2026-12-26 : pas d'entrée dans la page des mises à jour
- Contexte : le comportement par défaut de `/atelier:new` change.
- Écarté : l'annoncer dans `site/reference/mises-a-jour.md`, parce qu'aucun format lu par atelier ne change (ADR 0037) et qu'il n'y a rien à faire après la mise à jour.
- Conséquence : le changement se signale au bilan.

## 2026-12-27 : les skills `init` et `sign` sont corrigées aussi
- Contexte : la revue 1 (RD1, RD3) relève deux textes hors de la liste de la spec : `/atelier:init` disait qu'atelier ne crée aucune branche sans convention, et `/atelier:sign` rappelait les règles de push sans l'accord.
- Écarté : les laisser à une suite, parce que c'est ce chantier qui les rend faux ou incomplets.
- Conséquence : une phrase changée dans chaque skill, sans autre changement de comportement.

## 2026-12-27 : le `CLAUDE.md` d'atelier donne d'avance l'accord de pousser la branche d'un chantier
- Contexte : `/atelier:new` accepte un accord écrit dans le `CLAUDE.md` du projet, mais celui d'atelier n'en portait pas ; la question serait revenue à chaque chantier ouvert en session cloud. La ligne prévue par FEAT-144 ne couvre que la branche `atelier`.
- Écarté : la faire proposer par `/atelier:init` dans ce chantier, parce que c'est une décision à part, à laisser en suite au bilan.
- Conséquence : l'autorisation vaut pour toutes les skills sur ce dépôt, `/atelier:use` et `/atelier:move` compris ; `main`, le push forcé et la suppression d'une branche distante en sont exclus.
