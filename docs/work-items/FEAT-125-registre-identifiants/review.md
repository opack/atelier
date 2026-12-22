# Revue : FEAT-125 Réserver identifiants et numéros d'ADR par une branche registre

## Revue 1 : tranche 1 : 2026-12-22
- Commit revu : 020a63e7e86d34bf13f2dee57a8141b634cb88a9
- Base : origin/main (base de fusion 360617cefc5f0758ebbba693a00f4f8348051f13)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `PUSH_LIMIT_MS` importé depuis `commit-docs` : cycle annoncé le jour où `commit-docs` déclenchera le rattrapage | `plugins/atelier/lib/cli/registry.mjs:14` | corrigé (2364df1) |
| RD2. `CLAUDE.md` ne cite pas les noms du registre dans `FIXED_NAMES`, ni que `atelier` et `reserve` échappent au balayage | `CLAUDE.md` | corrigé (2d84a8a), requalifié en décision (modification de `CLAUDE.md`), choix de l'utilisateur |
| RD3. Assertion `/titre/i` des tests de l'AC-16 satisfaite par la ligne d'usage | `plugins/atelier/test/registry-reserve.test.mjs` | exception acceptée (Opack : l'AC-16 ne porte pas sur le message ; code 1, aucun accès au remote, aucun commit ni écriture sont vérifiés ; voir `decisions.md`) |
| RD4. Titre avec tabulation accepté, alors que le fichier des numéros en attente est `<ID>\t<titre>` | `plugins/atelier/lib/registry.mjs:24` | reporté (tranche 2) : ligne coupée à la première tabulation, test sur un titre tabulé (choix d'Opack, `plan.md`) |

- Informations :
  - `update-ref` de la ref de suivi après un push réussi n'est pas contrôlé (`lib/cli/registry.mjs:93`).
  - Le `try/catch` large de `reserveNumber` transforme une erreur de programmation en code 3, message affiché.
  - Le type `ADR` et la clé du compteur dérivent de `FIXED_NAMES.adr` (nom de dossier) : un commentaire l'éclairerait.
  - Apostrophes droites et typographiques mêlées dans les messages du module.
  - Un compteur au-delà de `Number.MAX_SAFE_INTEGER` reçoit le message de format, légèrement trompeur.
  - `numberRegistryCallLimit` sans test pur, couvert de bout en bout par l'AC-5 en tranche 2.
  - `lib/pointer.mjs` à 399 lignes.
  - `npm run measure:tests` non lancé avant la revue ; les tests du registre durent environ 2 s.
  - Écarts transitoires de la tranche 2 confirmés et consignés.
- Bilan de la revue : aucun bloquant ; deux corrections, une exception acceptée, un report à la tranche 2.

## Revue 2 : tranche 1 : 2026-12-22
- Commit revu : a7b6edf7799ffb7dff81f6d4822ff37798dc1959
- Base : origin/main (base de fusion 360617cefc5f0758ebbba693a00f4f8348051f13) ; diff relu : 020a63e..a7b6edf
- Corrections depuis la revue 1 : 2364df1 (RD1), 2d84a8a (RD2)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD1 et RD2 vérifiés : `PUSH_LIMIT_MS` défini une seule fois dans `lib/cli/common.mjs`, plus aucun import depuis `commit-docs` ; la phrase de `CLAUDE.md` correspond à `FIXED_NAMES`, `CLOSED_LIST` et `UNSCANNED_NAMES`.
  - `npm test` : 2712 réussis, 3 ignorés, 0 échec ; `check-commits` sans remarque ; aucune taille de fichier signalée.
- Bilan de la revue : corrections conformes, aucun point nouveau.
