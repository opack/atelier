# Revue : FEAT-98 Contrôles réduits en fin de tour

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : c030870
- Base : 899271c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commit f4cf7e9 hors convention (`[EPIC-97] amend spec` sur la branche de FEAT-98) | commit f4cf7e9 | exception acceptée (Didier, 2026-12-09) : amendement de l'EPIC parent validé par Didier, fait sur cette branche ; le commit ne se réécrit pas |

- Bilan de la revue : aucun bloquant ; AC-2, AC-3 (hors arrêt au premier échec, renvoyé en tranche 2), AC-5, AC-6, AC-7, AC-9, AC-10 (décision) tenus ; AC-15 : ADR 0027 conforme à la règle codée, ligne de portée présente. Comportement du hook inchangé tant que la tranche 2 n'est pas branchée.

## Revue 1 : tranche 2 : 2026-12-09
- Commit revu : a0c9c52
- Base : c030870 (diff propre à la tranche : 0119b38..a0c9c52, 0119b38 étant la fusion de main/TEC-95)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. Fichier de liste unique `.atelier/changed-files` partagé par des fins de tour simultanées | plugins/atelier/lib/cli/checks.mjs:31 | écarté (Didier, 2026-12-09) : pas de scénario réaliste (deux fins de tour simultanées dans le même dossier) ; même course déjà présente sur `gate.json`, rattrapée par le passage complet |
| RD3. Un nom de fichier contenant un saut de ligne casse le format « un chemin par ligne » | plugins/atelier/lib/cli/checks.mjs:33 | écarté (Didier, 2026-12-09) : pas de scénario réaliste ; le script de la tranche 4 lancerait alors toute la suite |
| RD4. `git diff` sans `--` après les deux identifiants d'arbre | plugins/atelier/lib/cli/checks.mjs:16 | écarté (Didier, 2026-12-09) : pas de scénario réaliste ; une ambiguïté ferait échouer git, donc niveau complet |
| RD5. `hookGate` dupliqué dans trois fichiers de test au lieu de `helpers.mjs` | plugins/atelier/test/checks-reduced.test.mjs:61 | reporté (Suites du bilan de FEAT-98 : factoriser `hookGate` dans `helpers.mjs` à la prochaine réouverture des tests du domaine) |

- Bilan de la revue : aucun bloquant ; AC-1, AC-4, AC-6, AC-8, AC-11 couverts et verts, test AC-3 « premier échec arrête la série » ajouté comme convenu en revue 1 ; `runChecksOnce` toujours au complet, `ATELIER_CHANGED_FILES` réservée aux commandes réduites (OB1), aucun chemin passé au shell ; ADR 0026 respecté ; `npm test` 1381/1381.

## Revue 1 : tranche 3 : 2026-12-09
- Commit revu : 94173ea
- Base : a0c9c52

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : aucun point ; AC-10 couvert de bout en bout et vert (`status` texte et JSON avec ou sans chantier, note de `check-spec` hors code 2, `sign` accepté, fin de tour au niveau complet) ; `reducedCommandProblems` réutilise `validReducedCommand` ; aucun test modifié depuis 856fb4d ; aucun fichier au-delà de 400 lignes ; ADR 0026 respecté ; `npm test` 1392/1392.

## Revue 1 : tranche 4 : 2026-12-09
- Commit revu : 54a1a07
- Base : 94173ea

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Script lancé par un chemin qui passe par un lien : `main` ne tourne pas, sortie 0 sans aucun test | scripts/affected-tests.mjs:74 | corrigé (6aa00f2) |
| RD7. La règle « fichier non reconnu : suite complète » n'est couverte par aucun test | scripts/affected-tests.mjs:46 | reporté (Suites du bilan de FEAT-98 : cas paramétré skill, template, autre script, plugin.json → `'all'`, à la prochaine réouverture des tests du domaine, avec RD5) |

- Bilan de la revue : aucun bloquant ; AC-12 couvert et vert (25/25), script lancé de bout en bout ; correspondance domaine, fichiers partagés, `architecture*`, isolation git, Windows et code de sortie sans remarque ; ADR 0026 respecté ; RD6 reproduit par un lien symbolique (exit 0, rien d'affiché).

## Revue 2 : tranche 4 : 2026-12-09
- Commit revu : 5daa3d9
- Base : 94173ea
- Corrections depuis la revue 1 : 7d569d5, 54c2ac8, f55d2a0 (test RD6), 6aa00f2 (RD6), 5daa3d9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD6 corrigé et vérifié (lancement par un lien vers le dépôt et vers le script : `main` tourne ; ancienne version 54a1a07 reproduite muette), chargement par `import()` sans exécution de `main`, 26/26 tests, gel respecté, aucun ADR contredit.
- Idée notée : `node --preserve-symlinks-main` garderait le chemin du lien dans `import.meta.url` et rendrait `isMain()` faux ; aucun lancement de ce type dans le dépôt.

## Revue 1 : tranche 5 : 2026-12-09
- Commit revu : 382e916
- Base : e77213c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Exemple go test : les paquets qui n'importent le module que dans leurs tests ne sont pas relancés (`Deps` ignore les `_test.go`) | site/guide/commande-reduite.md:160 | corrigé (15111a1) |
| RD9. « Lancez nx sans shell » échoue sous Windows (`nx.cmd`), sans forme ni repli donnés | site/guide/commande-reduite.md:140 | corrigé (b5bd497) |
| RD10. Formulations inexactes : vitest et imports dynamiques, « déclare » au lieu de « valide », « relancent tout », « comme avant » | site/guide/commande-reduite.md:3, site/reference/configuration.md:48, site/cycle/implementation.md:50 | corrigé (9a37f8a) |

- Bilan de la revue : aucun bloquant ; AC-13 et AC-14 couverts, vouvoiement et « valeur par défaut » respectés, ancres vérifiées, ADR 0027 non cité ; site non compilé (pas de `node_modules`). RD8 corrigé avec `go list -test`, essayé sur un module jetable (aide de test modifiée : le paquet qui ne l'importe que dans ses tests est relancé). Deux idées intégrées à RD8 et RD10 (ligne `reducedCommand` de l'exemple go et `sh` dans le `PATH` sous Windows ; « supprimé ou renommé » dans le script jest).
- Idées non retenues : code de sortie 5 de pytest-testmon quand aucun test n'est choisi (à vérifier) ; seuil de 300 fichiers du script jest (additionner les longueurs) ; paquet Go dont tous les fichiers sont supprimés mais le dossier reste.

## Revue 2 : tranche 5 : 2026-12-09
- Commit revu : 37f4aea
- Base : e77213c
- Corrections depuis la revue 1 : 15111a1 (RD8), b5bd497 (RD9), 9a37f8a (RD10), 37f4aea

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. Exemple go : sans paquet retenu, `xargs go test` teste le dossier courant et échoue (régression de RD8) | site/guide/commande-reduite.md:169 | corrigé (02a9bca) |

- Bilan de la revue : RD8, RD9 et RD10 réglés ; RD11 corrigé (liste en variable, sortie 0 si vide), essayé sur un module jetable (paquet sans tests touché : sortie 0 ; module et aide de test touchés : les bons paquets relancés). Idée intégrée au même commit : `nx.json` et `project.json` dans `SHARED` pour l'exemple nx.

## Revue 3 : tranche 5 : 2026-12-09
- Commit revu : 8f9fa26
- Base : e77213c
- Corrections depuis la revue 2 : 02a9bca (RD11), 8f9fa26

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. Exemple go : un paquet touché sans tests ni dépendant n'est plus compilé, faux vert (régression de RD11) | site/guide/commande-reduite.md:172 | corrigé (2fadcb6) |

- Bilan de la revue : RD11 réglé sur le dossier courant, mais `exit 0` crée RD12 ; corrigé par `exec go test $touched $pkgs`, essayé sur un module jetable (erreur de compilation dans `cmd/` : sortie 1 ; corrigée : 0 ; module touché : compilé, dépendants relancés). Idée intégrée au même commit : seul `nx.json` dans `SHARED`, nx retenant déjà le projet d'un `project.json` modifié.

## Revue 4 : tranche 5 : 2026-12-09
- Commit revu : a08e2ff
- Base : e77213c
- Corrections depuis la revue 3 : 2fadcb6 (RD12), a08e2ff

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD12 réglé et essayé (paquet sans tests ni dépendant qui ne compile pas : sortie 1 ; doublons sans effet ; dépendant relancé ; fichier à la racine du module) ; exemple go relu en entier ; nx : `project.json` déjà pris en compte par `--files`.
- Idée notée : un `.go` dans un dossier que `go list` refuse (`testdata/`, contraintes `//go:build`) sort de la liste en silence, sans conséquence réelle.

## Revue 1 : tranche 6 : 2026-12-09
- Commit revu : e726eac
- Base : a08e2ff

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : mesure AC-16 (ca6a785) conforme à l'AC (deux domaines, médiane de 3, sous 15 s, suite complète mesurée sur la même machine) ; fusion de main fd5d5cc sans conflit ni effet sur le code du chantier (seul `site/reference/commandes.md` touché des deux côtés, ligne `atelier checks` intacte ; fichiers apportés par main bien rangés par `selectTests`) ; version 0.27.0 (minor depuis 0.26.0) correcte.
- Note pour le bilan : la mesure a été faite sur 7937154, avant la fusion de main, qui ne fait que retirer des tests des domaines mesurés ; reporter mesure et conditions au bilan, comme l'exige l'AC-16.

## Revue 1 : chantier : 2026-12-09
- Commit revu : 94ca258
- Base : 802bfb0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Commande réduite du dépôt jamais déclarée | `.claude/atelier.json:13` | corrigé (54b6744) : `reducedCommand` « node scripts/affected-tests.mjs » sur le contrôle `tests`, choix de Didier |
| RD14. Référence de `check-spec` sans la note `reducedCommand` | `site/reference/commandes.md:49` | corrigé (54b6744) |
| RD15. Deux descriptions de `state` dans le commentaire de `decideStop`, une périmée | `plugins/atelier/lib/stop-hook.mjs:14` | corrigé (54b6744) |

- Bilan de la revue : AC-1 à AC-12 couverts par des tests étiquetés qui passent (1478/1478) ; AC-13 et AC-14 vérifiés en revue ; AC-15 par l'ADR 0027 proposé, à accepter par `/atelier:adr` avant la clôture ; AC-16 par la mesure consignée (ca6a785). Cohérence entre tranches, restes, taille des fichiers et ADR en vigueur : OK. RD5, RD7 et OD2 restent reportés aux Suites du bilan.

## Revue 2 : chantier : 2026-12-10
- Commit revu : 4bff512
- Base : 802bfb0
- Corrections depuis la revue 1 : 54b6744

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD13 (configuration valide, `checksProblems` vide, script essayé sur une liste réelle : 74/74), RD14 (phrase conforme à `commandCheckSpec`) et RD15 (liste de `state` conforme aux champs lus et écrits) réglés, sans régression ; 1478/1478.
