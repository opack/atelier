# Décisions : FEAT-74 Niveau de supervision

## 2026-12-06 : `nextCommand` calculé par `nextAction` qui rend `{ step, command }`
- Contexte : AC-6 demande `nextCommand` calculé par la même logique que `nextStep`, sans analyse du libellé.
- Écarté : une fonction `nextCommand` parallèle qui recopie les branches de `nextStep`, parce qu'elle divergera au premier ajout de branche.
- Conséquence : `nextStep(...)` devient `nextAction(...).step`, et ses appelants et tests ne changent pas ; les libellés se construisent à partir des constantes `STEP_COMMANDS`.

## 2026-12-06 : 6 tranches au lieu de 8
- Contexte : le planner proposait 8 tranches, dont « `sign` fige le niveau » à part et « exposition JSON » séparée de « affichage ».
- Écarté : 8 tranches, parce qu'il y a deux cycles tests, build et revue de trop pour des changements qui touchent les mêmes fichiers (`updateSpec` de `sign`) ou la même donnée (l'exposer sans l'afficher ne se relit pas utilement seul).
- Conséquence : `sign` qui fige le niveau rejoint la tranche 1, l'exposition et l'affichage forment la tranche 2.

## 2026-12-06 : tranches 5 (skills) et 6 (ADR, site) sans TDD, malgré `tdd: yes`
- Contexte : la spec est en `tdd: yes`, mais ces tranches ne contiennent que du texte de skill et de la documentation.
- Écarté : des tests sur le texte des skills, parce que le lot 4 d'EPIC-55 les retire ; ces critères se vérifient par revue (AC-9, AC-10, AC-11, AC-12).
- Conséquence : AC-8 (volet skill), AC-9, AC-10, AC-11 et AC-12 se vérifient en revue.

## 2026-12-06 : manques de la spec amendés avant le plan
- Contexte : le planner a relevé trois manques : où vit `supervisionProblem`, l'affichage d'une spec valide avec une configuration invalide, `supervisionProblem` d'un EPIC ou d'un chantier sans spec.
- Écarté : les trancher à la tranche 2, parce qu'ils fixent la forme de `status --json`, une interface publique, et qu'ils risquaient de faire reconcevoir ce qui serait déjà construit.
- Conséquence : amendement du 2026-12-06 (AC-2, AC-3, AC-4, AC-6), en suivant les recommandations du planner.

## 2026-12-06 : modification ciblée de deux tests figés d'autres chantiers à la tranche 2
- Contexte : `vocabulary.test.mjs` [REF-34 AC-3] et `band.test.mjs:55` [FEAT-44 AC-1] font un `deepEqual` que cassent `VOCABULARY.supervision` et le nouveau segment du bandeau.
- Écarté : contourner (pas de clé dans `VOCABULARY`, segment caché dans ce cas), parce que cela violerait l'ADR 0009 ou AC-5.
- Conséquence : à l'écriture des tests de la tranche 2, ces deux assertions s'étendent à la nouvelle clé et au nouveau segment, sans rien changer d'autre.
