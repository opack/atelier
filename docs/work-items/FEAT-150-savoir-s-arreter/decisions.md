# Décisions : FEAT-150 Savoir s'arrêter : relectures bornées et objectifs en ratio

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ».
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture. L'ADR porte le détail : l'entrée y renvoie en une ligne, sans recopier options ni conséquences.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain. -->

## 2026-12-28 : relecture de la spec, SD2 et SD9 écartés
- SD2, faire du cas improbable une simple information : écarté, il reste un point numéroté pour être tracé comme les autres.
- SD9, un ADR pour le cas improbable : écarté, l'ADR 0061 dit déjà qu'un besoin supposé ne justifie pas un ajout.

## 2026-12-28 (Claude) : une seule tranche, sans TDD
- Contexte : le planner proposait deux tranches, la limite puis les deux règles de texte.
- Écarté : deux tranches, parce qu'elles demanderaient trois revues au lieu d'une pour une dizaine de lignes de code et quelques phrases par fichier.
- Conséquence : la revue unique porte sur une vingtaine de fichiers, et l'utilisateur la valide.

## 2026-12-28 (Claude) : pas d'ADR pour la limite de passages
- Contexte : le planner proposait un ADR, parce que la règle vaudra pour tout futur relecteur.
- Écarté : l'ADR, parce que la limite existe depuis FEAT-77 sans en avoir eu besoin et que la clé de configuration et sa page la portent.

## 2026-12-28 (Claude) : une réouverture des tests à la limite n'impose pas de nouveau passage d'`overfit-checker`
- Contexte : ajouter un test après le dernier passage rouvre le gel et efface la trace du passage, que `set-reviewed` exige.
- Écarté : relancer le relecteur à chaque réouverture, parce que c'est la boucle vécue sur TEC-95.
- Conséquence : `build` enregistre la trace à la fin de son étape 3, comme aujourd'hui, et cite les corrections non relues dans `decisions.md` en `minimal`.

## 2026-12-28 (Claude) : la clé vit dans `DEFAULT_CONFIG`
- Écarté : un défaut dans `review-points.mjs`, parce qu'il faudrait distinguer l'absence de la clé d'un `null` déclaré, et que le test qui exige la documentation de chaque clé ne la verrait pas.

## 2026-12-28 (Claude) : décisions d'implémentation
- `test-reviewer` dit où se lit l'usage réel (`CLAUDE.md`, `README`), parce que sa consigne ne le disait nulle part. Écarté : le laisser implicite, il jugerait l'improbable sans source.
- Site : « Cas improbable » est une sous-section de `cycle/revue.md`, vers laquelle les autres pages renvoient. Écarté : répéter les exceptions sur chaque page (ADR 0070).
