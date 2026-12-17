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
