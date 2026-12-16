# Revue : FIX-121 Titre de session appliqué en session cloud

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->
## Revue 1 : chantier : 2026-12-16
- Commit revu : 6ffe68271e9ddf27c84540fbc30dbcf908c52b62
- Base : origin/main (ef105f73c860d792d08eb7f37fce0c28572c4490)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. AC-6 non atteint : la page des limites attend l'essai d'AC-7 et la sonde SD4 | `site/reference/limites.md:116-124` | corrigé (e18d65d) : essai fait en session cloud (Claude Code 2.1.348) sur ce qui est observable avant la fusion (canal de l'agent vers le serveur, renommage dans l'app, reprise de session), résultats dans `decisions.md` et sur la page ; l'enchaînement complet avec le plugin publié passe en suite du bilan par amendement d'AC-7 (choix d'Opack) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commentaires du hook à compléter pour la session cloud | `plugins/atelier/lib/cli/title-hook.mjs:1-2`, `plugins/atelier/lib/title.mjs:253` | corrigé (246f511) |
| RD2. SD5 : vérifier si Claude Code documente `CLAUDE_CODE_REMOTE` | `site/reference/limites.md:122` | corrigé (246f511) : documentée (pages env-vars et hooks de Claude Code), nommée sur la page (choix d'Opack) |
| RD3. La page de configuration ne renvoie aux limites que pour les fils de Projet | `site/reference/configuration.md:346` | corrigé (fdd3732) : spec amendée (5f93451) |
| RD4. Utilitaires de test du hook dupliqués entre deux fichiers | `plugins/atelier/test/title-hook-cloud.test.mjs:24-35`, `plugins/atelier/test/title-hook.test.mjs:22-36` | exception acceptée (Opack, 2026-12-16) : copie d'une quinzaine de lignes, un oubli de mise à jour se voit aussitôt (tests rouges) ; factoriser toucherait encore un fichier figé de FEAT-107 |

- Informations :
  - La suite complète passe dans une vraie session cloud (`CLAUDE_CODE_REMOTE=true`) : seconde moitié d'AC-4 vérifiée en pratique.
  - `npm run build` n'a pas pu tourner dans le conteneur (vitepress absent) ; aucune PR ne construit le site.
  - La nouvelle branche de `titleHookAnswer` n'est couverte que de bout en bout (ADR 0033 l'admet pour `hook-title`) ; `title.test.mjs` n'est pas touché, contrairement au §4.
  - Suite à créer à la clôture : retirer l'`additionalContext` du cloud quand anthropics/claude-code#104473 sera corrigé.
- Bilan de la revue : AC-1 à AC-5 tenus par les tests ; AC-6 tenu sur ce qui est observable ; RD3 corrigé après l'amendement de la spec (5f93451).

## Revue 2 : chantier : 2026-12-16
- Commit revu : 6320df341853033f1a0710dd7e35682877bf5f99
- Base : origin/main (ef105f73c860d792d08eb7f37fce0c28572c4490)
- Corrections depuis la revue 1 : e18d65d (RB1), 246f511 (RD1, RD2), 5f93451 (amendement de la spec), fdd3732 (RD3)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Corrections RB1, RD1, RD2 et RD3 vérifiées ; amendement cohérent, l'essai d'AC-7 avant fusion dans `decisions.md` couvre chacune de ses clauses.
  - `limites.md` : « seul un conteneur neuf […] le perd » est déduit du `.gitignore`, non observé ; au pire, la page est pessimiste.
  - Lors de la sonde SD1, c'est le hook de `main` qui s'est tu ; le résultat vaut pour la branche, `shouldWriteTitle` n'ayant pas changé.
  - `npm run build` toujours impossible dans le conteneur (vitepress absent).
  - Remote Control : écarté de la détection d'après la documentation de Claude Code, non sondé sur un poste (§6 de la spec).
  - Suites à créer à la clôture : enchaînement complet d'AC-7 avec le plugin publié après la fusion (ADR 0008) ; retrait de l'`additionalContext` quand anthropics/claude-code#104473 sera corrigé. Le bilan reprend l'essai d'AC-7 (Claude Code 2.1.348).
