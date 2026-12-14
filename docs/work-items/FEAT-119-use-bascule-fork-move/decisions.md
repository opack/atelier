# Décisions : FEAT-119 /atelier:use bascule sur la branche du chantier, use --here pour un fork, /atelier:move pour changer sa branche officielle

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.
-->

## 2026-12-13 : trois commandes pour trois intentions : use (bascule), use --here (fork), move [branche] (branche officielle)
- Contexte : `use` refuse un chantier absent de l'arbre courant et réécrit `branch:` à chaque rattachement ; l'utilisateur veut surtout basculer sur la branche du chantier, pour collaborer sur une seule branche au nom clair.
- Écarté : une commande `/atelier:switch` à côté de `use`, parce que c'est la même intention ; amener le chantier sur la branche courante par défaut, parce que ça multiplie les branches d'un chantier ; changer `branch:` par `use --here`, parce que le fork n'aurait plus de commande.
- Conséquence : `move` agit depuis la branche courante ; une branche cible donnée y amène d'abord (créée depuis la branche officielle si elle manque).
- Portée : projet, ADR 0048

## 2026-12-13 : branche locale en retard lors d'une bascule : avertir, sans fast-forward automatique
- Contexte : question ouverte de la spec (§4) ; `use` bascule sur une branche locale qui peut être en retard sur sa branche distante.
- Écarté : fast-forward automatique, parce que `use` ne doit pas modifier une branche sans que l'utilisateur le voie.
- Conséquence : AC-6.

## 2026-12-13 : raison d'un move : demandée par la skill, facultative pour la CLI
- Contexte : question ouverte de la spec (§4) ; l'entrée de `decisions.md` écrite par `move` porte une raison.
- Écarté : raison obligatoire dans la CLI, parce qu'un appel hors skill (script) n'a personne à qui la demander.
- Conséquence : AC-20.

## 2026-12-13 : plan en 9 tranches, tranches 8 (skills) et 9 (site) sans TDD
- Contexte : 32 critères autour d'une seule règle (ADR 0048) ; le planner signale la limite d'un EPIC.
- Écarté : un EPIC en quatre lots (`use`, `--here`, `move`, compagnon), parce que tout repose sur une seule règle et un seul ADR ; TDD sur les tranches de texte, parce qu'elles se vérifient à la revue et par `npm run build`.
- Conséquence : tranches 1 à 7 en TDD, 8 et 9 sans.

## 2026-12-13 : retard d'une branche locale (AC-6) lu sur les pointes de branche
- Contexte : manque 5 de la conception ; AC-6 ne disait pas s'il compare des pointes ou des versions.
- Écarté : comparer les versions de X, parce qu'un retard qui ne touche pas X reste un retard à signaler avant de travailler.
- Conséquence : `b` est en retard si sa pointe est ancêtre de celle de `r/b` et en diffère.

## 2026-12-13 : en compagnon, `move X t` vers une `t` absente avec une branche officielle introuvable est refusé
- Contexte : manque 7 de la conception, tranché par l'amendement du 2026-12-13.
- Écarté : créer `t` depuis HEAD, parce que ce serait déplacer le chantier vers un code que rien ne vérifie, ce que l'ADR 0048 interdit ailleurs.
- Conséquence : AC-28.

## 2026-12-13 : pas d'ADR pour « actions git non destructives »
- Contexte : candidate de la conception.
- Écarté : un ADR, parce que seules `use` et `move` rendent des actions, et que la règle est dans la spec (§6) et dans l'ADR 0048 (`move` depuis un HEAD qui contient la version officielle).
- Conséquence : à reconsidérer si une autre commande rend des actions git.

## 2026-12-13 : l'orientation vers `/atelier:branches` après un `move` est gardée
- Contexte : `judgeBranch` jugera l'ancienne branche « gardée » (chantier ouvert dans la branche de référence), donc l'orientation n'aboutira pas toujours à une suppression.
- Écarté : retirer l'orientation, parce que la spec signée la prévoit et que `/atelier:branches` reste le lieu où l'on juge une branche.
- Conséquence : une suite au bilan pour rendre `branches` conscient de `move`, avec `list` et `overview` (conséquence de l'ADR 0048).

## 2026-12-14 (Claude) : un seul remote pour regrouper `b` et `r/b`
- Contexte : tranche 1, regroupement des versions locales et distantes d'une branche (ADR 0048).
- Écarté : le remote propre à chaque branche (`remoteOfBranch`), parce qu'il coûte un `git config` par branche sans cas réel de remotes multiples.
- Conséquence : le remote est celui de la branche par défaut (règle du remote, ADR 0028) ; les refs des autres remotes sont ignorées.

## 2026-12-14 (Claude) : la règle de la branche officielle interroge la contenance par fonctions injectées
- Contexte : tranche 1, `officialBranch` (`lib/pointer-official.mjs`) doit rester pure.
- Écarté : précalculer toutes les contenances, parce que ça coûte un appel git par paire de versions.
- Conséquence : la CLI fournit `contains` et `independent`, appelées seulement si nécessaire ; `merge-base --independent` n'est lancé que si plusieurs commits distincts sont en concurrence.

## 2026-12-14 (Claude) : version locale et distante d'une même branche
- Contexte : tranche 1, une branche `b` et `r/b` forment une seule branche.
- Écarté : préférer toujours la locale, parce qu'elle peut être en retard (AC-6, AC-32).
- Conséquence : la ref qui contient l'autre est gardée, la locale à égalité ; sinon, si l'une est auto-déclarée, `diverged`. Les commits des deux côtés sont calculés dès qu'un côté est auto-déclaré ; `localBehind` est calculé pour la tranche 2.

## 2026-12-14 (Claude) : EPIC sans branche d'intégration hors de la règle
- Contexte : tranche 1, AC-15.
- Écarté : passer l'EPIC par la règle de la branche officielle, parce qu'il n'est jamais mené sur une branche à lui.
- Conséquence : présent dans l'arbre, chemin actuel sans lecture des autres branches ; absent, l'en-tête lu ailleurs décide : sans intégration, refus « absent de l'arbre courant », à intégration, traité comme un chantier.

## 2026-12-14 (Claude) : tranche 1, refus sobres et contrôles de bascule laissés aux tranches suivantes
- Contexte : tranche 1 ; les refus détaillés et les garde-fous de la bascule relèvent de la tranche 2, le compagnon de la tranche 7.
- Écarté : les implémenter dès la tranche 1, parce que leurs tests sont ceux de la tranche 2.
- Conséquence : jusqu'à la tranche 2, une bascule peut être rendue sur un arbre sale, et ambiguë, divergée, introuvable, remote seul et identifiant inconnu donnent un refus sobre ; les garde-fous d'AC-1 ne jouent qu'au rattachement (donc à la relance sur la branche d'arrivée) ; en compagnon, `use` rattache à la branche courante en n'écrivant `branch:` que s'il est vide.

## 2026-12-14 (Claude) : OD1, commentaire de `readOfficialBranch` corrigé
- Contexte : overfit-checker de la tranche 1 ; le commentaire annonçait un champ `known` inexistant au lieu de `header`.
- Écarté : laisser le commentaire, parce que les tranches 2 à 7 consomment ce résultat.
- Conséquence : correction directe, faite.

## 2026-12-14 : contrat des champs `local` et `localBehind`, corrigé en tranche 2 (revue 1, RD4)
- Contexte : le champ `local` de la règle de la branche officielle vaut « la branche locale porte une version de X », et non « la branche existe en local » ; `localBehind` compare les versions de X, alors que l'entrée du 2026-12-13 demande les pointes de branche pour AC-6.
- Retenu : reporté en tranche 2. Contrat : `local` dit que `refs/heads/b` existe (avec ou sans X) ; le retard d'AC-6 se lit sur les pointes de `b` et `r/b`. Les tests d'AC-3 et AC-6 couvrent une branche `b` locale sans X.
- Écarté : corriger en tranche 1 (le test toucherait AC-6) ; ne rien faire (AC-3 et AC-6 bâtis sur un contrat faux).

## 2026-12-14 : utilitaires de test partagés au commit des tests de la tranche 3 (revue 1, RD5)
- Contexte : `pointerOf`, `specOf` et `useJson` sont copiés entre `pointer-use.test.mjs` et `pointer-use-switch.test.mjs`, et divergent déjà.
- Retenu : les déplacer dans `test/helpers.mjs` au commit des tests de la tranche 3, sans toucher au gel de la tranche 1.
- Écarté : les laisser locaux (une copie de plus par fichier des tranches 3 à 7).

## 2026-12-14 : le remote de chaque branche, selon son suivi, pour regrouper `b` et `r/b` (revue 1, RB1)
- Contexte : tranche 1, regroupement des versions locales et distantes d'une branche (ADR 0048). La revue 1 a relevé que le remote unique de la branche par défaut contredisait l'ADR 0028 (« une branche lue prend son propre remote »).
- Retenu : `r/b` rejoint le groupe `b` seulement si `r` est le remote de `b` selon la règle du remote (suivi s'il est un remote du dépôt, sinon `origin`, sinon l'unique remote), quelles que soient les refs présentes. Le suivi de toutes les branches est lu en un seul `git config --get-regexp`. Une ref seulement distante prend le remote d'une branche sans suivi.
- Remplace l'entrée « un seul remote pour regrouper `b` et `r/b` » du même jour. Écarté : le remote unique, contraire à l'ADR 0028, il ignorait silencieusement la version d'un fork.
- Détail (Claude) : un nom de ref distante `r/b` est découpé à chaque `/` (un remote peut en contenir) ; le premier découpage où `r` est le remote de `b` l'emporte.

## 2026-12-14 : le test de RD1 étiqueté AC-32 ne couvre que l'absence de plantage (revue 2, RD6)
- Contexte : le test « X absent de l’arbre courant mais déclaré sur origin/<branche courante> » (`pointer-use-switch.test.mjs`), ajouté pour RD1 et figé en tranche 1, porte l'étiquette AC-32 (tranche 2) mais ne vérifie qu'un refus propre, sans écriture.
- Retenu : garder le test tel quel ; la tranche 2 écrit le test complet d'AC-32 (refus qui propose de fusionner `r/b` dans `b`, et la variante de X présent dans l'arbre mais en retard sur `r/b`). La revue du chantier ne tient pas AC-32 pour couvert par ce seul test.
- Écarté : changer l'étiquette (troisième réouverture pour un nom de test) ; ne rien faire (AC-32 jugé couvert à tort).
