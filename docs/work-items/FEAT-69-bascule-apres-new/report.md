# Bilan : FEAT-69 Bascule réglable sur la branche créée par /atelier:new

## 1. Résumé
`/atelier:new` peut maintenant revenir sur la branche d'origine une fois la spec commitée, au lieu de rester sur la branche créée. Un worktree dédié peut alors s'ouvrir sur la branche du chantier sans manipulation préalable.
Le choix se règle une fois pour toutes par l'option `switch_after_new` du plugin (`rester`, `revenir`, `demander`), ou pour un appel par `--switch` et `--no-switch`. Sans réglage, rien ne change.
Deux tranches. `npm test` : 3 579 réussis, 0 échec, 3 ignorés ; `claude plugin validate` et `npm run build` du site réussis.

### Essai de la supervision `minimal` (FEAT-82/F1, AC-10 d'EPIC-68)
FEAT-69 est le premier chantier réel mené en `minimal`, par `/atelier:autopilot`, du plan à la revue du chantier.
- Aucune question n'a été posée entre le lancement de l'autopilot et la validation de la revue du chantier : rien n'est sorti de « Ce qui arrête encore en `minimal` ».
- L'IA a validé le plan, les tests, les commits et les deux revues de tranche.
- L'utilisateur a validé la revue du chantier sur le dossier de décisions : une tranche sans TDD et sept décisions, aucune contestée.
- Limites de l'essai : l'autopilot a tourné en mode `direct`, sans `step-runner`. Aucune revue n'a relevé de point : le dossier n'a montré ni bloquant écarté, ni assertion figée modifiée, ni entrée contestée.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Tenu | `switch-after-new.test.mjs` |
| AC-2 | Tenu | `switch-after-new.test.mjs` |
| AC-3 | Tenu | `switch-after-new.test.mjs` |
| AC-4 | Tenu | `switch-after-new.test.mjs` |
| AC-5 | Tenu | `switch-after-new.test.mjs` |
| AC-6 | Tenu | Revue de la skill et essai manuel consigné dans `review.md` (retour normal, push refusé) |
| AC-7 | Tenu | Revue de la skill ; mode `ask` non essayé |
| AC-8 | Tenu | Revue de la skill |
| AC-9 | Tenu | Revue de la skill |
| AC-10 | Tenu | Revue de la skill et essai manuel (HEAD détachée) |
| AC-11 | Tenu | Revue de la skill ; échec de `git switch --no-guess` vérifié sur une branche disparue |
| AC-12 | Tenu | Revue de la skill |
| AC-13 | Tenu | `switch-after-new-docs.test.mjs` (appel exact) et revue de la skill |
| AC-14 | Tenu | `switch-after-new-docs.test.mjs` (manifeste), revue et `claude plugin validate` |

Écarts par rapport à la spec, sans effet sur les critères :
- la branche d'origine est lue au §3 de la skill et non au §1, toujours avant la création de la branche ;
- le retour suit la tentative de push, ordre que la spec ne fixait pas.

Amendement de la spec : supervision `minimal` et `rel_origin: FEAT-82/F1`, avant la conception.

## 3. Choix techniques
- La règle vit dans la CLI (ADR 0026 : une CLI Node sans dépendance porte toutes les règles d'atelier) : `atelier switch-after-new` rend le mode, la skill l'applique.
- Le réglage est une option du plugin (ADR 0032 : un réglage propre à l'utilisateur vit dans les options du plugin).
- La branche d'origine est le `project.branch` d'`atelier remote --json`, jamais déduite de git par la skill.
- Le retour vient après le push, parce que `project.push` dépend de la branche courante.
- `git switch --no-guess` : une branche d'origine disparue fait échouer le retour, au lieu d'être recréée depuis le remote.
- En compagnon, seul le dépôt du projet change de branche.
- Une valeur d'option inconnue est signalée même quand un paramètre l'emporte.
- Pas de retour tant que la spec n'est pas commitée.

## 4. Éléments de code principaux
- `plugins/atelier/skills/new/SKILL.md` : §1 (résolution du mode), §3 (branche d'origine), §7 (retour et message de fin). À lire en premier.
- `plugins/atelier/lib/switch-after-new.mjs` : table des valeurs de l'option (`SWITCH_MODES`) et résolution pure.
- `plugins/atelier/lib/cli/switch-after-new.mjs` : arguments, sortie JSON et codes de sortie.
- `plugins/atelier/lib/common.mjs` : `isUnsetOption`, détection d'une option non réglée, partagée avec `agent-settings`.
- `site/reference/configuration.md` : section « Branche après `/atelier:new` ».

## 5. Pistes écartées
- Exporter `isUnset` d'`agent-settings` tel quel : « recommandé (x) » serait passé pour non réglé, sans avertissement.
- Copier la détection du placeholder : deux définitions à tenir.
- Revenir avant le push : le push aurait visé la branche d'origine.
- Mener la tranche 2 en TDD : un test sur la formulation d'une skill ne protège aucun comportement (ADR 0058).

## 6. Dette assumée
- Le mode `demander`, le mode compagnon et l'option réglée par `/plugin configure atelier` n'ont été vérifiés que par lecture et par les tests de la commande.
- `lib/common.mjs` atteint 396 lignes, pour une limite de 400 : le prochain ajout au socle demandera sans doute une scission.

## 7. Suites
Aucune.

## 8. Verdict de revue
Une revue par tranche, validées par l'IA, puis une revue du chantier, validée par l'utilisateur. Aucun point relevé.

| Point | Traitement |
|---|---|
| Aucun | |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-26
