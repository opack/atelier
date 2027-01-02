# 0085. atelier ne rattache aucun nouveau chantier à une branche protégée (branche par défaut ou base déclarée), et n'y pousse jamais

- Date : 2026-12-29
- Chantiers d'origine : FEAT-152

## Contexte
atelier refusait de pousser vers la branche par défaut et d'y rattacher un chantier par erreur, parce que c'est là que le travail revu se livre. Une base déclarée (`branchBase` du projet, `branch_base` d'un chantier) joue le même rôle : `dev` ou `release/1.x` reçoivent des chantiers clos par fusion, jamais du travail en cours. Sans règle, atelier pousserait dessus sans rien dire.

La branche d'un EPIC livré d'un bloc est elle aussi la base de ses enfants, mais l'EPIC y est mené : elle doit rester ouverte au push.

## Décision
- Une branche protégée est la branche par défaut de git, la base du projet, ou une base déclarée par un chantier connu. Seule exception, pour cette dernière : la branche où un chantier ouvert est mené. Un EPIC livré lot par lot n'est mené sur aucune branche et ne compte pas.
- Cette règle porte sur le dépôt du projet. La branche d'un compagnon n'est jamais protégée : ses documents s'y commitent et s'y poussent (ADR 0018).
- atelier ne doit jamais pousser vers une branche protégée, même depuis une branche locale d'un autre nom qui la suit.
- atelier ne doit rattacher aucun nouveau chantier à une branche protégée, ni y écrire la fermeture d'une suite. Deux cas restent admis : un EPIC livré lot par lot, qui se rattache à la branche courante, et un chantier déjà déclaré sur la branche par défaut.
- Quitter une branche protégée pour rejoindre celle d'un chantier doit toujours rester possible.
- Quand la branche par défaut est inconnue mais que la base du projet est lisible, le push d'une branche de chantier ne doit pas être refusé pour cette raison.

## Alternatives rejetées
- Le statu quo, la seule branche par défaut protégée : un push direct sur `dev` ou `release/1.x` contournerait la revue, sans avertissement.
- Une liste de branches protégées dans la configuration : une seconde déclaration, à tenir en accord avec les bases, sans cas réel qui la demande.
- Lire les protections de l'hébergeur : propre à chaque hébergeur, inaccessible hors ligne, et atelier n'a aucune dépendance.
- Protéger toute base, branche d'EPIC comprise : l'EPIC ne pourrait plus être mené sur sa propre branche.
- Admettre aussi un chantier déjà déclaré sur une base autre que la branche par défaut : une tolérance sans cas réel (ADR 0037), qui percerait la règle.

## Conséquences
- Une base déclarée est protégée sans réglage de plus.
- Il reste un garde-fou contre l'oubli (ADR 0004) : les protections de l'hébergeur font foi.
- Coût : préparer un push demande de lire les en-têtes des chantiers connus, pour savoir quelles bases ils déclarent.
- Coût : une erreur de frappe dans un `branch_base` peut protéger une branche qui n'est pas une base, jusqu'à sa correction, qui demande un amendement si la spec est signée.
- Coût : une branche locale créée depuis `origin/dev` avec son suivi est traitée comme `dev` ; il faut la créer sans suivi, ou le retirer.
- Coût : une base déclarée par un chantier clos reste protégée tant que sa spec existe ; une branche de version en fin de vie se supprime à la main.
- Coût : déclarer `branchBase: "dev"` interdit d'ouvrir un chantier mené directement sur `dev`.
- Coût : quand la branche par défaut est inconnue, atelier peut pousser vers elle sans le savoir.
