# Décisions : TEC-39 Noms de fichiers et de dossiers des chantiers en anglais

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-27 : TEC plutôt que REF
- Contexte : Didier hésitait entre les deux types.
- Écarté : REF, parce qu'un REF garde le comportement intact, alors qu'ici ce que l'utilisateur voit, tape et configure change (même famille que TEC-37).
- Conséquence : les identifiants JS en français (`chantier`, `revueOf`…) font l'objet d'un REF séparé sous EPIC-17, après TEC-39.

## 2026-11-27 : dossier `docs/work-items/`
- Contexte : choix du nom anglais du dossier des chantiers (carte de décision, choix de Didier).
- Écarté : `docs/workstreams/`, parce qu'il évoque une piste longue, trompeur pour un FIX ; garder `docs/chantiers/` comme terme de marque, parce qu'il reste opaque pour une équipe anglophone.
- Conséquence : « work item » est aussi le mot anglais de « chantier » pour le lot 4 d'EPIC-14 ; clé `workItemsDir`, scope `docs(work-items)`.

## 2026-11-27 : migration sans repli
- Contexte : SD11, une configuration qui porte encore `chantiersDir`.
- Écarté : lecture des anciens noms ou message d'erreur dédié, parce qu'aucun autre projet n'utilise atelier aujourd'hui (préférence de Didier : pas de code pour l'ancien).
- Conséquence : la rupture est documentée sur le site (note « mise à jour depuis 0.8 »).

## 2026-11-27 : plan en 5 tranches, migration en dernier
- Contexte : SB1, le chantier ne peut pas se mener lui-même une fois le dépôt migré.
- Écarté : migrer le dépôt en première tranche, parce que le plugin de `main` ne verrait plus le chantier pendant tout le build.
- Conséquence : tranches 1 à 3 sur dépôts jetables, version 0.9.0 montée dans la tranche 5 pour ne pas périmer une revue antérieure.

## 2026-11-28 : CLI de `main` pour piloter le chantier jusqu'à la migration
- Contexte : dès que le code de la tranche 1 est dans l'arbre de travail, la CLI de la branche lit `workItemsDir` (absent de `.claude/atelier.json` du dépôt, encore en `chantiersDir`) et cherche `docs/work-items/`, vide : « aucun chantier actif ». Cas non prévu par SB1, qui ne parlait que des hooks.
- Écarté : passer `.claude/atelier.json` et le dossier dès maintenant, parce que le plugin de `main` (hooks des sessions) ne verrait plus le chantier pendant tout le build (SB1).
- Conséquence : jusqu'au commit de migration (tranche 5), les commandes `atelier` du process se lancent avec la CLI de `main` (un worktree d'`origin/main`, `CLAUDE_PROJECT_DIR` sur le dépôt) ; la CLI de la branche ne sert qu'aux tests, sur dépôts jetables.

## 2026-11-28 : points du contrôle de surapprentissage de la tranche 1
- OD1 (stop-hook et revue sans test avec un `workItemsDir` déclaré hors de `docs/`) : reporté à la tranche 2, deux assertions ajoutées lors de la réouverture prévue pour les fixtures `revue.md`.
- OD2 (un `workItemsDir` avec `/` final ou `./` en tête désactive la garde des specs, défaut antérieur à TEC-39) : écarté du chantier, hors sujet ; noté comme suite au bilan pour un petit FIX.
- OD3 (template `process.md` à jour, skill `init` pas encore) : couvert par la tranche 3, sans oublier la ligne de `init` qui parle du remplacement dans le template.
- OD4 (`FIXED_NAMES` modifiable à l'exécution) : corrigé, `Object.freeze`.

## 2026-11-28 : point du contrôle de surapprentissage de la tranche 2
- OD5 (l'ancien nom voisin n'est testé de bout en bout que pour `review-ids`, pas pour un `revue.md` non commité vu par `close-check`) : non corrigé, accepté par Didier ; le test AC-5 de la tranche 3 refusera tout ancien nom dans `lib/`, une régression échouerait bruyamment.
- `templates/plan-epic.md` : sa mention de `bilan.md` (commentaire) passe à `report.md` dès cette tranche, rendue obsolète par le renommage.

## 2026-11-28 : points du contrôle de surapprentissage de la tranche 3
- OD6 (la convention `FIXED_NAMES` de CLAUDE.md disait « jamais en dur » sans préciser « dans le code ») : corrigé, « lus ou écrits par le code … jamais en dur dans `lib/` ».
- OD7 (le test AC-5 cherche les noms tels quels et ne couvre ni `CLAUDE.md` ni `.claude/atelier.json`) : pas de réouverture ; la vérification du commit de migration (tranche 5) ajoute `grep -rniE 'chantiersDir|docs/chantiers|docs\(chantiers|revue\\?\.md|bilan\\?\.md' CLAUDE.md .claude/`, qui doit être vide.
- Skills `list` et `open` (FEAT-35) : aucun ancien nom, rien à reprendre (le plan les annonçait à reprendre en tranche 3).

## 2026-11-28 : tranche 4, note de mise à jour vers 0.11

La note de rupture des pages Configuration et Installation s'intitule « Mise à jour vers 0.11 » (projets en 0.10 ou avant), et non « depuis 0.8 » comme le dit la spec : `main` est déjà en 0.10.0 (TEC-37). Écarté : garder « 0.8 », qui annoncerait une version déjà dépassée. L'AC-8 et le bloc « Site » de la spec sont à amender (0.9.0 → 0.11.0) avant la tranche 5. Le numéro de la note est un titre, il n'est pas lu dans `plugin.json`.

## 2026-11-28 : tranche 4, RD10

La note de mise à jour gagne un préalable « Avant de commencer », au-delà du contenu fixé par SD20 : migrer quand aucun chantier ouvert n'a de revue enregistrée (sinon refaire sa revue), et, pour une branche ouverte avant la migration, fusionner d'abord la branche par défaut, puis déplacer son propre dossier et ses fichiers par `git mv` (RD12 de la revue 3 ; RB2 de la revue 2 : la fusion de la branche par défaut ne le déplace pas, vérifié avec git 2.43). Écarté : ne rien dire, défendable faute de projet tiers (SD11), mais le message « Revue obsolète : la spec a été amendée » tromperait sur sa cause.

## 2026-11-28 : tranche 5, commit de migration

- Commit de migration 272147a, précédé de a4f02dd (RD7, version 0.11.0). `.claude/atelier.json` : ligne `chantiersDir` retirée par l'agent, sur accord explicite de Didier (carte « Oui, retire la ligne chantiersDir »), `docs/work-items` étant la valeur par défaut ; écarté : écrire `workItemsDir` (redondant).
- AC-6 : 32 specs, sortie de `check-spec` identique avant (CLI de `main` sur a4f02dd) et après (CLI de la branche) ; `git show -M --summary` : 142 renommages à 100 %, seuls la spec (96 %) et le plan (98 %) d'EPIC-14 diffèrent. Liste des identifiants identique, hormis SPIKE-38 (brouillon sur sa propre branche, que Didier supprime : sans objet).
- `migration.test.mjs` (RD6) est modifié dans ce commit sans être renommé : `--summary` ne l'affiche pas, l'AC-6 tient.
- Grep OD7 sur `CLAUDE.md` et `.claude/` : vide.
