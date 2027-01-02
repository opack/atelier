---
id: FIX-163
type: FIX
title: Le compte de mots des documents compte la ponctuation isolée
status: done
branch: fix/FIX-163-compte-mots-ponctuation
created_at: 2027-01-01
source: FEAT-134 bilan, suite F3
rel_parent: EPIC-131
rel_origin: FEAT-134/F3
signed_by: Opack
signed_at: 2027-01-02
spec_reviewed_at: 2027-01-02
slice_tdd: yes
slice_supervision: light
tests_reviewed_at: 2027-01-02
tests_commit: 08b8405
slice: 1
overfit_checked_at: 2027-01-02
reviewed_commit: 12bbb20e1af826dd36bbdc66c6651eeb257ea4b1
done_at: 2027-01-02
---

# FIX-163 Le compte de mots des documents compte la ponctuation isolée

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : `countWords` (`plugins/atelier/lib/document-length.mjs`, FEAT-145) compte pour un mot toute suite de caractères entre deux espaces, ponctuation isolée comprise (`|`, `-`, `##`, `:`, `;`, `«`, `|---|---|`). Sur FEAT-134 :

  | Document | Compte actuel | Dont faux mots |
  |---|---|---|
  | `spec.md` | 3 800 | 429 |
  | `plan.md` | 774 | 117 |
  | `decisions.md` | 3 483 | 417 |
  | `review.md` | 2 402 | 663 |
  | `report.md` | 836 | 152 |

- Attendu : seuls comptent les éléments qui contiennent une lettre ou un chiffre.
- Impact : un document est jugé sur sa mise en forme autant que sur son texte. Un tableau ou une liste le rapproche de son seuil sans rien ajouter à lire, et les tableaux de tranches de la 0.60 aggravent l'effet. Les seuils (`WORD_LIMITS`) ont été calculés avec ce compte. Gravité faible : l'avertissement d'`atelier commit-docs` ne bloque rien ; seule la limite des ADR (`lib/adr.mjs`) refuse.
- Source : suite F3 du bilan de FEAT-134, atelier 0.60.0.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit en local : oui. `countWords('| a | b |\n|---|---|\n- mot : « oui »')` rend 12 au lieu de 4 (`a`, `b`, `mot`, `oui`).


## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
`countWords` découpe le texte aux espaces (`split(/\s+/)`) et n'écarte que les éléments vides (`filter(Boolean)`). Confiance : forte, le découpage rejoué donne les faux mots du §1.


## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés : leur liste va dans plan.md.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Correction de la cause, dans `document-length.mjs` seul (`countWords`, `WORD_LIMITS` et son commentaire, qui citera la nouvelle mesure) (SD4) :

- **Un mot est un élément entre deux espaces qui contient au moins une lettre ou un chiffre**, de n'importe quelle écriture (« é », « ß » et « 日 » comptent). Le découpage aux espaces ne change pas : `l'arrondi`, `docs/adr/0070.md` et `a|b` valent toujours un mot. L'en-tête et les commentaires restent exclus.
- **Seuils mesurés de nouveau** avec la méthode de FEAT-145 (`decisions.md` de FEAT-145, « seuils mesurés sur `main` ») : 30 % de moins que la médiane des chantiers clos, arrondi à la cinquantaine, hors plans d'EPIC. Choix de l'utilisateur : garder le commit de cette mesure, `fe03b95c491fc6da3814dee7c563a8bb59e754e4`, pour que seul le compteur change. Le `main` actuel mêlerait la correction et l'évolution des documents depuis les seuils. Mesure faite au cadrage avec la règle ci-dessus, à titre indicatif (SD2) :

  | Document | Mesurés | Médiane avant | Médiane après | Moins 30 % | Seuil avant | Seuil après |
  |---|---|---|---|---|---|---|
  | `spec.md` | 102 | 1 899,5 | 1 715 | 1 200,5 | 1 350 | 1 200 |
  | `plan.md` | 68 | 730,5 | 637,5 | 446,25 | 500 | 450 |
  | `decisions.md` | 96 | 1 394,5 | 1 235,5 | 864,85 | 1 000 | 850 |
  | `review.md` | 94 | 1 177 | 881,5 | 617,05 | 800 | 600 |
  | `report.md` | 100 | 1 121 | 926,5 | 648,55 | 800 | 650 |

  La mesure est relancée avec le `countWords` corrigé et consignée dans `decisions.md` ; en cas d'écart, elle fait foi.

  Les documents riches en tableaux y gagnent, ceux en prose sont jugés plus strictement ; c'est voulu, le ratio de 30 % ne change pas (SD3).
- **Limite des ADR gardée à 1 500 mots**, choix de l'utilisateur. Elle se desserre de 6 à 8 % (SD1) : l'ADR médian passe de 590,5 à 545,5 mots, et le plus long accepté sous cette limite, de 1 499 à 1 408. Aucun texte ni template ne change pour elle.
- **Site** : dans `site/reference/commandes.md`, section « Longueur des documents », le tableau des seuils et la définition d'un mot.

Aucune donnée à réparer : les longueurs citées dans les bilans clos restent celles de leur date. Aucun format lu par atelier ne change.


## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné un document fait de mots et de ponctuation isolée (barres et ligne de séparation d'un tableau, tirets de liste, `##`, `:`, `;`, guillemets), quand on compte ses mots, alors seuls comptent les éléments qui contiennent une lettre ou un chiffre, lettres accentuées ou non latines et nombres seuls compris ; un document fait de la seule ponctuation vaut 0 (vérifié par test).
- [ ] AC-2 : Étant donné un document exactement à son seuil, auquel on ajoute de la ponctuation isolée, quand `atelier commit-docs` le commite, alors elle n'avertit pas ; avec un mot de plus, elle avertit et donne la longueur sans la ponctuation (vérifié par test).
- [ ] AC-3 : Étant donné un ADR proposé de 1 500 mots ou moins, que la ponctuation isolée ferait passer au-dessus, quand on lance `atelier adr accept <NNNN> --check`, alors il n'est pas refusé pour sa longueur ; au-dessus de 1 500 mots, il l'est toujours (vérifié par test).
- [ ] AC-4 : Étant donné la mesure consignée dans `decisions.md` avec son commit et sa commande, ou un renvoi vers celle de FEAT-145 (SD2), quand on lit `WORD_LIMITS`, alors chaque seuil vaut 30 % de moins que la médiane mesurée avec le nouveau compte, à l'arrondi près (vérifié par revue, en relançant la commande).
- [ ] AC-5 : Étant donné `site/reference/commandes.md`, quand on lit « Longueur des documents », alors le tableau donne les valeurs de `WORD_LIMITS`, le texte dit ce qui compte pour un mot, et `npm run build` passe dans `site/` (vérifié par revue et par la CI).


## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
Hors périmètre :
- retirer les mots que forment les balises ou les adresses (`<br>`, une URL) : ils contiennent des lettres et comptent toujours ;
- changer le ratio de 30 %, l'arrondi, ou rendre les seuils réglables ;
- le décompte des mots des skills et des agents (EPIC-131, AC-6), fait par `wc -w`.

Autre usage du compteur : aucun hors `lengthWarnings` et `checkAdrForm`.


## Amendements
<!-- Après signature : une entrée datée par modification de la spec. Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
