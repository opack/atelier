# Revue : FIX-123 atelier use récupère le remote quand le chantier est introuvable

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-17
- Commit revu : 44025096e626c0e4d83acfc743784fe66dc01079
- Base : origin/main (base de fusion 360617cefc5f0758ebbba693a00f4f8348051f13)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Délai de 60 s (point imposé par l'utilisateur) relu ligne à ligne : `fetchPlan` rend `timeout: FETCH_LIMIT_MS`, `fetchRemote` (`lib/cli/remote.mjs:69`) le passe à `runGit`, qui le donne à `spawnSync` (`killSignal: 'SIGKILL'`) ; `fetchFailure` reconnaît `ETIMEDOUT`.
  - Des tests figés de FEAT-119 récupèrent désormais le remote (trace de git) : `pointer-use-remote` (6, depuis le dépôt lui-même), `pointer-official` (2), `pointer-companion` (3, depuis le dépôt nu de U3) ; leur force est intacte, la récupération ne suit qu'une première décision « introuvable ». Dans `pointer-official` (suivi upstream), la récupération depuis soi rembobine `origin/feat/x` sur `feat/x`.
  - Hors compagnon, un `branch: b` présent dans l'arbre fait récupérer le remote de la branche par défaut (SD5 de la spec), pas celui que la règle donne à `b` : un `b` qui suit un autre remote n'est pas récupéré (cas rare, refus avec les refs écartées).
  - Après un échec de git, le refus ne conseille plus « git fetch » et cite l'erreur ; seul le délai dépassé garde le remède (§4).
  - Un fetch tué au délai peut laisser un verrou `.lock` (même schéma que `CLONE_LIMIT_MS` et le push de `commit-docs`).
  - Le test pur « `branch:` vide (premier rattachement) » porte `[FIX-123 AC-7]` alors qu'il couvre l'exception du §4 ; écart d'étiquette sur un test figé.
  - `use X --here` sur la branche par défaut refuse avant toute récupération ; ce n'est pas un refus « introuvable », hors de la règle.
- Bilan de la revue : aucun point ; AC-1 à AC-10 couverts par des tests qui passent ; zones critiques du plan (boucle, environnement et délai, règle du remote, compagnon, masquage) relues ligne à ligne ; conforme aux ADR 0018, 0026, 0028, 0029, 0033, 0050, 0052.

## Revue 1 : tranche 2 : 2026-12-17
- Commit revu : c07a89527d4fdf40fe422f4d7e22465224943aee
- Base : slice_base 44025096e626c0e4d83acfc743784fe66dc01079

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Ré-export `unknownRefusal` devenu inutile | `plugins/atelier/lib/pointer.mjs:10` | corrigé (4b2b128) |
| RD2. La skill `move` dit à tort que le déplacement a lieu quand la récupération échoue pour une cible | `plugins/atelier/skills/move/SKILL.md:17` | corrigé (4b2b128) |
| RD3. Conseil `--unshallow` en deux textes, constante partagée du plan non faite et écart non consigné | `plugins/atelier/lib/pointer-fetch.mjs:45`, `plugins/atelier/lib/integration.mjs:180`, `plan.md` | corrigé (écart consigné dans `plan.md` et `decisions.md` par décision de l'utilisateur, option a : les deux messages servent des actions différentes) |

- Informations :
  - `isShallow` (`lib/cli/pointer-fetch.mjs`) refait l'appel écrit en ligne dans `lib/cli/integration.mjs` et `lib/cli/merge-commit.mjs` ; un utilitaire commun pourrait servir aux trois.
  - `isShallow` coûte un processus git à chaque `use` et `move`, chemin courant compris (choix consigné).
  - Sur le chemin de récupération, la seconde décision relit `uncommittedFiles` et `git worktree list`, que le fetch ne change pas.
  - `decideUnfoundMove` récupère le remote de la branche par défaut (ou de la branche déclarée en compagnon) même avec une cible nommée ; diffère de l'ADR 0052 seulement pour une cible locale qui suit un autre remote, sans besoin de fetch.
  - Refus divergé en compagnon + conseil écrit deux fois (`lib/pointer.mjs`, `lib/pointer-move.mjs`) : consigné (OD3, cycle d'import).
  - Garde `fetched?.message ? [fetchWarning(fetched)] : []` redondant avec le `null` de `fetchWarning`.
  - Tests figés de FEAT-119 retouchés (D1 à D3) conformes à `decisions.md`, assertions intactes.
  - AC-14 conforme (skills, `commandes.md`, `limites.md`, `compagnon.md`), RD2 mis à part ; l'ADR 0050 n'est pas modifié.
- Bilan de la revue : aucun bloquant ; AC-11 à AC-13 couverts par des tests étiquetés qui passent, AC-14 vérifié à la revue ; conforme aux ADR 0018, 0026, 0028, 0050, 0052.

## Revue 1 : chantier : 2026-12-17
- Commit revu : 142d075a591a07da34c7bc6529aaf2da0bf8d113
- Base : origin/main (base de fusion 360617cefc5f0758ebbba693a00f4f8348051f13)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Mode `fetched` indéfini resté de la tranche 1 : conseil « git fetch » mort dans `unknownRefusal` | `plugins/atelier/lib/pointer-fetch.mjs:17`, `plugins/atelier/lib/pointer.mjs:261` | corrigé (cf4da37) |

- Informations :
  - La spec (§4) cite `lib/cli/pointer-official.mjs` et le plan `lib/pointer-companion.mjs` parmi les fichiers touchés ; aucun des deux n'est modifié (OD3 a mis le conseil chez les appelants) : écart de liste sans effet.
  - Durée en CI Windows (risque du plan) : les quatre nouveaux fichiers de test prennent environ 5,8 s ensemble, mesuré en local.
  - Version : `plugin.json` à 0.39.0, `npm run version:patch` à faire avant la fusion sur `main` ; aucun format lu par atelier ne change.
  - `site/fondations/chantier.md:40` ne mentionne pas la récupération préalable (hors liste d'AC-14, pas faux).
  - `lib/pointer.mjs` à 397 lignes : le prochain ajout devra le scinder.
  - Cohérence entre tranches vérifiée : même contrat `{ fetch: { branch } }`, même boucle `decideWithFetch`, `isShallow` lu une fois par commande, `fetchNote` et `fetchWarning` seules sources des causes, caches traités.
  - Règle « pas de récupération sur un `branch:` vide » écrite différemment dans `use` et dans `move` en compagnon, conforme à la spec.
- Bilan de la revue : aucun bloquant ; AC-1 à AC-13 couverts par des tests étiquetés qui passent, AC-14 vérifié à la revue ; conforme aux ADR 0018, 0026, 0028, 0029, 0033, 0037, 0050, 0052.

## Revue 2 : chantier : 2026-12-17
- Commit revu : 3604872fa8d5d7fe29ec742be035596b55c67bf8
- Base : origin/main (base de fusion 360617cefc5f0758ebbba693a00f4f8348051f13)
- Corrections depuis la revue 1 : 3604872 (montée de version 0.39.1, demandée par l'utilisateur ; revue enregistrée au commit b778357 devenue obsolète)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Seule ligne de code du diff : `"version"` de 0.39.0 à 0.39.1 dans `plugins/atelier/.claude-plugin/plugin.json` ; le reste est documentaire (`report.md`, `reviewed_commit` de la spec).
  - Branche à jour par rapport à `main` (base de fusion 360617c, `origin/main` inchangée).
  - Patch suffisant : aucun format lu par atelier ne change (`{ fetch }` reste interne à `decideWithFetch`, absent de la sortie `--json`).
- Bilan de la revue : aucun point ; montée de version conforme à `CLAUDE.md`.
