# Revue : FEAT-145 Documents de chantier courts

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-27
- Commit revu : 04c7c8f
- Base : fe03b95 (base de fusion avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Aucun test ne fixe la mesure des documents quand la spec est absente du disque ; une régression ne ferait perdre qu'un avertissement.
  - Nommer le dossier du chantier au lieu de ses fichiers commite sans mesurer : conforme à la spec, et aucune skill lue ne le fait.
  - `spec.md` (1 723 mots) et `plan.md` (751) dépassent leur seuil : à justifier au bilan, ou à élaguer pour le plan.
- Bilan de la revue : aucun point ; médianes et seuils retrouvés à l'identique en relançant la mesure (AC-6).
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-27
- Commit revu : 4e832fe
- Base : 04c7c8f (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Un SPIKE sans TDD mais relu perdrait ses points de revue au bilan | skills/close/SKILL.md:53 | corrigé (c7e6815) |
| RD2. Une correction demandée à la relecture du bilan peut rester non commitée | skills/close/SKILL.md:66 | corrigé (c7e6815) |

- Informations :
  - Une spec modifiée que l'utilisateur a refusé de commiter au §1 part avec le bilan ; le commit `close` le faisait déjà.
  - Un point reporté vers un chantier déjà ouvert n'est cité que dans `review.md` : conforme à la spec (SD9, un point reporté ne figure pas au verdict).
  - Mots des skills et des agents : 57 168 après la tranche, contre 57 161 avant.
- Bilan de la revue : aucun verdict commité avant l'accord, aucune règle perdue ; deux corrections directes faites.

## Revue 2 : tranche 2 : 2026-12-27
- Commit revu : 7eb6f0a
- Base : 04c7c8f (`slice_base`)
- Corrections depuis la revue 1 : c7e6815

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Les mots des skills sont à remesurer à la fin du chantier : c7e6815 en ajoute 16.
- Bilan de la revue : RD1 et RD2 réglés, sans régression.
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 3 : 2026-12-27
- Commit revu : d83864d
- Base : 7eb6f0a (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. La consigne de `sign` se lit mal et peut allonger les specs | skills/sign/SKILL.md:37 | corrigé (4c469a5) |
| RD4. Le modèle d'entrée de `decisions.md` contredit la règle de l'ADR écrite au-dessus | templates/decisions.md:12, templates/en/decisions.md | corrigé (4c469a5) |
| RD5. `review` fait encore écrire des identifiants nus en `minimal` | skills/review/SKILL.md:65 | corrigé (4c469a5) |
| RD6. Le plan ne cite pas la skill `adr`, modifiée par la tranche | plan.md:16 | corrigé (5c18d9a) |
| RD7. Les templates de spec demandent les fichiers touchés, que la spec attribue à `plan.md` | templates/spec-feat.md:25 | corrigé (fa133e4) |

- Informations :
  - Un changement de TDD s'écrit dans l'amendement, au plan et dans `decisions.md` : l'ADR 0063 l'impose, exception admise par l'ADR 0070.
  - Le site décrit encore l'ancien contenu : tranche 4.

## Revue 2 : tranche 3 : 2026-12-27
- Commit revu : 146d376
- Base : 7eb6f0a (`slice_base`)
- Corrections depuis la revue 1 : 4c469a5, 5c18d9a, fa133e4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. La raison consignée pour laisser les REF hors de la règle de RD7 est fausse : un REF a toujours un plan | decisions.md:111 | corrigé (9371ff8) : règle étendue à tous les types, la raison ne vaut plus |

- Informations :
  - Les corrections ajoutent 11 mots aux skills : à remesurer pour le bilan.
  - Trois documents dépassent leur seuil (spec, plan, decisions) : à raccourcir ou à justifier au bilan.
- Bilan de la revue : RD3 à RD7 réglés ; la correction de RD8, six lignes de commentaire, n'a pas été relue par un tiers.
- Validée par : utilisateur (sans troisième revue pour la correction de RD8)

## Revue 1 : tranche 4 : 2026-12-27
- Commit revu : 7f605a5
- Base : b773aa8 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. La nomenclature dit encore qu'un identifiant « se cite seul » | site/reference/nomenclature.md:11 | corrigé (4f4fb84) |
| RD10. Le tableau de répartition oublie la cause réelle d'un FIX et la réponse d'un SPIKE | site/fondations/trace.md:41 | corrigé (4f4fb84) |
| RD11. La page de clôture laisse croire que la justification s'écrit dans le document trop long | site/cycle/cloture.md:61 | corrigé (4f4fb84) |

- Informations :
  - La page de clôture ne décrit pas le bilan propre à un EPIC : déjà vrai avant ce lot.

## Revue 2 : tranche 4 : 2026-12-27
- Commit revu : 006b9a2
- Base : b773aa8 (`slice_base`)
- Corrections depuis la revue 1 : 4f4fb84, 006b9a2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune
- Bilan de la revue : RD9 à RD11 réglés, sans régression.
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : chantier : 2026-12-27
- Commit revu : f35da97
- Base : fe03b95 (base de fusion avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - La correction de RD8 (9371ff8), pas encore relue par un tiers, est conforme.
  - Mots des skills et des agents : 57 238, contre 57 161 avant la tranche 2.
  - Recopies à retirer de `plan.md` à la clôture : texte du message, paragraphes « Bilan » et « Clôture », conduite sur « Rien à commiter ».
- Bilan de la revue : AC-1 à AC-9 couverts, tranches cohérentes entre elles, aucun écart non consigné.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
