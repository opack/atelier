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
