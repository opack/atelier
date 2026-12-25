# Décisions : FIX-142 /atelier:overview récupère le remote avant d'écrire la page

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-24 : `atelier overview` récupère le remote elle-même, dans ses trois modes, sans élaguer
- Contexte : la page était fausse, sans avertissement, dans un clone qui ne connaît que `main`.
- Écarté : le fetch dans la skill, comme `/atelier:list`, parce que la page ne montre que ce que porte le modèle (ADR 0024) et que `--prune` efface les refs qui servent de preuve à `/atelier:branches` (ADR 0029) ; le fetch pour `--open` seul, parce que `--json` et `--html` resteraient en retard.
- Conséquence : `--json` et `--html` dépendent du réseau, y compris pour la publication (lot 8 d'EPIC-73). L'ADR 0026 n'est pas contredit : ce fetch ne touche que les refs distantes et n'attend aucun accord (SD1). Pas d'ADR : la règle ne concerne qu'une commande.

## 2026-12-24 : chantier mené en TDD, en supervision light
- Contexte : décisions obligatoires avant signature.
- Écarté : la supervision `full`, défaut du projet, au choix de l'utilisateur.
- Conséquence : `test-reviewer` relit les tests à la place de l'utilisateur, sollicité seulement pour les décisions.

## 2026-12-24 : la clé `fetch` est ajoutée à deux tests figés de chantiers clos
- Contexte : `overview-command.test.mjs` (FEAT-87 AC-1) et `overview-follow-ups.test.mjs` (FEAT-88 AC-1) comparent la liste exacte des clés du modèle ; la spec ne citait que le premier.
- Écarté : ajouter `fetch` hors de `overviewModel` pour laisser intact le second, parce que le modèle se construirait à deux endroits.
- Conséquence : dans le modèle, `fetch` vient juste après `referenceBranch`.

## 2026-12-24 (Claude) : sans `fetch` fourni, le modèle porte `no-remote`
- Contexte : des tests construisent le modèle par `overviewModel` sans passer par la commande.
- Écarté : `done`, parce qu'il affirmerait une récupération qui n'a pas eu lieu.
- Conséquence : aucun avertissement dans ce cas ; la commande, elle, donne toujours l'issue réelle.

## 2026-12-24 (Claude) : la cause d'un échec reprend la phrase de `use` et `move`
- Contexte : la sortie d'erreur doit donner la cause (AC-2, AC-3).
- Écarté : un second format propre à `overview`, parce que `fetchWarning` dit déjà « Récupération du remote impossible : … ».
- Conséquence : une seule phrase pour les trois commandes.

## 2026-12-24 (Claude) : points de surapprentissage OD1 et OD2 corrigés
- Contexte : OD1, des commentaires de `identifiers.mjs`, `remote.mjs` et `pointer-fetch.mjs` disent encore que seuls `use` et `move` récupèrent le remote ; OD2, `commandes.md` laisse croire qu'un dépôt sans remote écrit une cause sur la sortie d'erreur.
- Écarté : ne rien faire, parce que ce chantier rend ces textes faux et que la correction tient en quelques lignes.
- Conséquence : textes seulement, aucun changement de comportement ni de test.
