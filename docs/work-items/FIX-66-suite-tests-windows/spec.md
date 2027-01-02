---
id: FIX-66
type: FIX
title: Suite de tests en échec sous Windows
status: done
branch: fix/FIX-66-suite-tests-windows
created_at: 2026-12-03
source: bilan de TEC-56 (suite F1)
rel_origin: TEC-56/F1
signed_by: Opack
signed_at: 2026-12-03
reviewed_commit: 4c956c2667eceaf28e8fa6ae6fd0a4d6db8d3692
slice: 1
done_at: 2026-12-03
---

# FIX-66 Suite de tests en échec sous Windows

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : sous Windows, `npm test` sort en échec sur 17 tests (860 tests, 843 réussis). Ce sont `band-mod.test.mjs` (FEAT-44 AC-9 à AC-12, 15 tests), `pointer.test.mjs` (FEAT-46 AC-5, 1 test) et `docs-follow-ups.test.mjs`, « le skill existe, avec une description et une demande en argument [FEAT-45 AC-11] » (1 test).
- Attendu : `npm test` vert sous Windows comme sous Linux.
- Impact : le hook de fin lance `npm test`, ce qui bloque la fin de tout chantier mené sous Windows. TEC-56 a dû débrayer la garde pour finir.
- Source : bilan de TEC-56 (suite F1). Sous Linux, dans un conteneur node:20, les mêmes tests passent (vérifié à la clôture de TEC-56). Plateforme : Windows 11, Node ≥ 20, `core.autocrlf=true`.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Sous Windows, avec un checkout fait par git avec `core.autocrlf=true` (réglage par défaut de Git for Windows) : `npm test` à la racine. Reproduit en local : oui, le 2026-12-03, sur `main` (206d2f1) : 17 échecs.

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Trois causes, toutes dans les tests, toutes confirmées par l'erreur obtenue. Confiance : forte.

1. `test/band-mod.test.mjs:32` passe à `import()` un chemin absolu (`join(...)`) au lieu d'une URL `file://`. Sous Windows, le chargeur ESM lit `C:` comme un schéma d'URL : `ERR_UNSUPPORTED_ESM_URL_SCHEME … Received protocol 'c:'` (15 tests).
2. `test/pointer.test.mjs:13` prend `new URL('../lib/', import.meta.url).pathname` comme chemin. Sous Windows, cela donne `/C:/…/lib/`, que `readdirSync` résout en `C:\C:\…\lib\` : `ENOENT … scandir 'C:\C:\data\…\lib\'` (1 test).
3. `test/docs-follow-ups.test.mjs:83` cherche l'en-tête par `/^---\n([\s\S]*?)\n---/`. L'index stocke `SKILL.md` en LF, mais le checkout Windows l'écrit en CRLF : `git ls-files --eol` donne `i/lf w/crlf` pour tous les `skills/*/SKILL.md`. Sans `* text=… eol=lf` dans `.gitattributes`, `core.autocrlf=true` convertit les fichiers texte. La regex ne trouve donc pas l'en-tête (1 test).

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
On corrige la cause de chaque échec :

1. `test/band-mod.test.mjs` : importer le mod par `pathToFileURL(modulePath).href`, en gardant le paramètre `?instance=` qui donne une instance neuve par import.
2. `test/pointer.test.mjs` : `fileURLToPath(new URL('../lib/', import.meta.url))` au lieu de `.pathname`.
3. `.gitattributes` : ajouter en tête `* text=auto eol=lf`. Tout fichier texte du dépôt est alors en LF au checkout, quel que soit l'OS. Les règles existantes (`*.cmd` en CRLF, `bin/atelier` en LF) restent après, et donc prioritaires. L'index est déjà en LF : le 2026-12-03, `git ls-files --eol` donne 415 fichiers en `i/lf`, 1 en `i/none` (binaire), aucun en `i/crlf` ni `i/mixed` (SD2). Aucun fichier ne change donc dans le commit. Seuls les checkouts Windows existants sont à renormaliser (SD1) :
   - sur un arbre propre (commit ou `git stash` avant) : la commande suivante jette toute modification non commitée ;
   - `git rm --cached -r .`, puis `git reset --hard`, deux commandes séparées (`&&` n'existe pas sous Windows PowerShell 5.1) ;
   - dans chaque worktree ; un nouveau clone fait aussi l'affaire.

   La règle couvre aussi les autres lectures de fichiers des tests qui supposent LF, pour les fichiers extraits par git, et les copies du plugin installées par git sous Windows.
4. `.claude/atelier.json` : `checkTimeoutSeconds` passe de 120 à 300. Mesuré le 2026-12-03 sous Windows après les points 1 à 3 : `npm test` prend environ 2 min 35 s, ce qui dépasse 120 s. La durée de la suite elle-même reste l'affaire d'EPIC-55 (suite TEC-23/F1).

Recherche du même schéma ailleurs (`lib/`, `bin/`, `hooks/`, `test/`), le 2026-12-03 :
- `URL.pathname` : seulement `test/pointer.test.mjs:13`.
- `import()` d'un chemin brut : seulement `test/band-mod.test.mjs:32`. `bin/atelier:3` et `test/list-open.test.mjs:94` importent un spécificateur relatif, ce qui est correct.
- Fins de ligne : `lib/` lit déjà l'en-tête des documents en `\r?\n` (`lib/common.mjs:66`, `95`, `100`, `113`, `118`, `lib/pointer.mjs:185`). Les `split('\n')` de `lib/cli/` découpent la sortie de git, sans CR.

Aucune donnée à réparer.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné un checkout Windows de la branche fait avec `core.autocrlf=true` (nouveau clone, ou checkout renormalisé), quand on lance `npm test`, alors la suite sort sans échec (0 `fail`). Vérifié hors test : exécution sous Windows, résumé `# tests / # pass / # fail` consigné dans la revue.
- [ ] AC-2 : Étant donné la même branche sous Linux (conteneur `node:20`), quand on lance `npm test`, alors la suite sort sans échec. Vérifié hors test : exécution dans le conteneur, résumé consigné dans la revue.
- [ ] AC-3 : Étant donné un checkout Windows avec `core.autocrlf=true` après la correction, quand on lance `git ls-files --eol`, alors seuls les fichiers `*.cmd` sont en `w/crlf`, tous les autres fichiers texte en `w/lf` (SD2). Vérifié hors test : sortie de la commande consignée dans la revue.
- [ ] AC-4 : Étant donné `plugins/atelier/lib`, `plugins/atelier/bin`, `plugins/atelier/hooks` et `plugins/atelier/test` après la correction, quand on y cherche les motifs `\.pathname` et `import\(`, chaque occurrence de `import(` étant examinée, alors on ne trouve aucun `.pathname` appliqué à une URL de fichier ni aucun `import()` d'un chemin absolu (SD3). Vérifié hors test : recherche refaite à la revue (pas de test d'architecture, choix du 2026-12-03).
- [ ] AC-5 : Étant donné un checkout Windows de la branche dans le même état qu'en AC-1, quand on lance `atelier checks`, alors le contrôle `tests` réussit sans dépasser le délai (code de sortie 0). Vérifié hors test : exécution sous Windows, sortie consignée dans la revue.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Les tests eux-mêmes sont en tort : ils servent de preuve de non-régression, d'où `tdd: no`.
- Hors périmètre : garde automatique (test d'architecture) contre le retour de ces schémas, écartée le 2026-12-03 ; CI de tests sous Windows (voir la suite FIX-25/F1, CI de tests à ouvrir).
- Contournement d'ici là : débrayer la garde de fin sous Windows, comme dans TEC-56.
- Limite (SD4) : `eol=lf` ne joue qu'à l'extraction par git. Un fichier texte créé ou réécrit en CRLF dans le checkout reste en CRLF, et un test qui suppose LF peut alors échouer en local. On le règle en réenregistrant le fichier en LF ou en renormalisant.
- Communication (SD5) : la description de la PR et le bilan rappellent de renormaliser les checkouts Windows existants (§4, point 3). Sans cela, le checkout principal reste en CRLF et le hook de fin bloque toujours après la fusion.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-03 : ajout du point 4 de la solution (`checkTimeoutSeconds` de 120 à 300 s) et de l'AC-5. Pourquoi : une fois les 17 échecs corrigés, `npm test` passe sous Windows (860/860) mais prend environ 2 min 35 s. `atelier checks` échoue alors par délai dépassé (`spawnSync … ETIMEDOUT`), et le hook de fin bloque toujours.
- 2027-01-01 : `tdd: no` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
