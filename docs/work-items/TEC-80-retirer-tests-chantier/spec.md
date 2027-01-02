---
id: TEC-80
type: TEC
title: Retirer les tests de chantier restants
status: done
branch: tec/TEC-80-retirer-tests-chantier
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-08
rel_parent: EPIC-55
rel_depends_on: TEC-78
slice_tdd: 
slice: work-item
slice_base: 5db427d217f710d287ee77c94015c8ed79791f37
tests_commit: 
last_slice: 4
reviewed_commit: 7c320a4e94d188b31fd316b5f2ba197585de4a46
done_at: 2026-12-09
---

# TEC-80 Retirer les tests de chantier restants

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Retirer de `plugins/atelier/test/` les tests restants des catégories A (preuves de migration, moitiés négatives) et D (instantanés du vocabulaire) d'EPIC-55, hors fichiers du lot 4, et renommer les tests et `describe` nommés par l'histoire d'un chantier. C'est le lot 6 d'EPIC-55 : il solde l'AC-1 de l'EPIC.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Ces tests ne protègent aucun comportement : ils prouvent qu'une migration passée (TEC-37, TEC-39, REF-41) a été faite, ou recopient les valeurs du vocabulaire au moment de REF-34 et FEAT-53. Ils obligent la suite à connaître des formes mortes, ce que l'ADR 0011 refuse, et cassent à chaque évolution du vocabulaire (FIX-42 l'a déjà subi, EPIC-14 le subira avec la langue du projet). Sans ce chantier, l'AC-1 d'EPIC-55 reste ouvert et l'EPIC ne peut pas être clos.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
Recensement fait sur `main` `ca63391` le 2026-12-08, complété après la relecture de spec (SB1), à refaire au début de la dernière tranche (AC-4).

**A. Preuves de migration, à retirer.**
- `migration.test.mjs` entier (3 tests, TEC-37) et `architecture-old-names.test.mjs` entier (2 tests, TEC-39).
- `review-names.test.mjs` : « template revue et template bilan échouent » est réécrit sur un nom de template inconnu quelconque, sous un nom par le comportement (« un template inconnu échoue »), car c'est le seul test du refus d'un template inconnu ; « ignore un revue.md » et « pas ceux d'un revue.md voisin » sont réduits à leur moitié positive (lecture de `review.md` par `readWorkItem` et `review-ids`), sans `revue.md` (SD7).
- `identifiers-work-items.test.mjs` : « la clé chantiersDir n'est plus lue ».
- `criteria.test.mjs` : « les anciennes formes ne sont plus lues comme des critères » et « l'ancien segment « CA couverts » ne couvre rien » ; dans « une section qui ne porte que des CA-n est signalée », l'exemple passe à une section sans critère et l'assertion sur `CA-` part.
- `architecture.test.mjs` : la règle `RETIRED_CRITERION_ID` (préfixes CA-n et V-n dans les noms de tests) et le test « une ancienne forme est refusée » ; la partie positive de ce test (étiquette AC-n acceptée, AC-n hors de l'étiquette finale refusé, minuscules refusées) reste.
- Moitiés négatives, la moitié positive restant : `'chantiersDir' in DEFAULT_CONFIG` et `'decisionsDir' in DEFAULT_CONFIG` / `in FIXED_NAMES` (`architecture-names.test.mjs`, FEAT-53), « pas chantier ni chantierSource » (`identifiers.test.mjs`) (SB1).
- Un test réduit à sa moitié positive ou réécrit prend un nom qui décrit ce qu'il vérifie, sans citer la forme retirée : « ne connaît plus chantiersDir », « ne connaît plus decisionsDir », « pas chantier ni chantierSource », « une ancienne forme est refusée », « une section qui ne porte que des CA-n est signalée », « ignore un revue.md », « pas ceux d'un revue.md voisin » (SD4, SD8).

**D. Instantanés, dans `vocabulary.test.mjs`.**
- Retirés : les instantanés des sections par type, des autres clés de la spec, de `REQUIRED_SECTIONS` et des termes d'un ADR (FEAT-53) ; la lecture de `parseReviewPoints`, doublon de `review-points-reading.test.mjs` ; le test d'`isTreatment`, doublon de « un traitement commence par un mot-clé, quelle que soit sa casse » de `review-points-checks.test.mjs` (SD3).
- Restent : le gel profond ; l'ordre des traitements, vérifié sur les clés de `VOCABULARY.review.treatments` (de `fixed` à `notApplicable`) et non plus sur leurs valeurs, l'ordre servant à la liste affichée par les messages (SD2).
- Ajouté : pour chaque type de `VOCABULARY.criteria`, sa valeur est une clé de `VOCABULARY.sections[<type>]`, sans valeur recopiée (SD9) ; cet invariant, gardé par le cadre d'EPIC-55, n'était vérifié que dans un instantané retiré (SD1).
- Ajouté aussi, dans `spec.test.mjs` : pour chaque type, le template de spec intact ne manque d'aucune section exigée par `checkSpec`, sans titre recopié (RD1).
- Le test d'`escapeRegExp` passe dans `common.test.mjs` (contenu de la suite `REF-34/F5`, écartée le 2026-12-02 : pas de `rel_origin`).

**À renommer seulement** (nom par le comportement) : « comme avant » (`band-mod-footer.test.mjs`, `next-step.test.mjs`, `tdd-slice.test.mjs`), « texte actuel » (deux tests de `next-step.test.mjs`), « comme aujourd'hui » (`checks.test.mjs`, `review.test.mjs`), « legacy prefixes included » (deux tests de `identifiers.test.mjs`), les `describe` « cases deferred from the review… » (`list-open.test.mjs`, `list-versions.test.mjs`) et « complements » (`plan.test.mjs`).

**Hors périmètre.**
- `docs*.test.mjs` et `agent-settings*.test.mjs`, y compris leurs tests A (« ne citent plus l'ancien préfixe », « plus de tour », anciens titres du site) : lot 4 (TEC-76).
- Les formes interdites par une règle durable gardent leur test (les mots français dans les identifiants de `architecture-identifiers.test.mjs`, la forme composée `docs(work-items)`).
- Les noms de tests qui citent un point de revue entre parenthèses (« (RD4) », « (OD17) », une trentaine hors lot 4) : le nom décrit déjà le comportement, la référence ne fait que suivre (SD6).
- Les commentaires qui racontent l'histoire d'un chantier hors des noms de tests (`follow-ups-reports.test.mjs`) : l'AC-1 d'EPIC-55 ne vise que les noms. Exception : le commentaire d'en-tête d'un fichier réduit par ce chantier (`criteria.test.mjs`, `review-names.test.mjs`, `identifiers-work-items.test.mjs`…) est corrigé pour ne plus décrire les tests retirés.
- Aucun changement dans `lib/`, les skills, les agents ni le site.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
Aucun comportement du plugin ne change. Les chantiers ouverts qui modifient un des fichiers touchés entreront en conflit à leur fusion : avant de retirer ou de modifier un fichier de `test/`, le chantier vérifie qu'aucune branche d'un chantier ouvert ne le touche (`git diff main...<branche> -- <fichier>`), et sinon attend la fusion de ce chantier (garde-fou d'EPIC-55). Au 2026-12-08, seul `architecture.test.mjs` est concerné, par TEC-95. Pas de montée de version : aucun fichier livré du plugin ne change.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné la liste du §3, quand le chantier est fusionné, alors chaque test listé est retiré, réécrit ou renommé comme indiqué, et le bilan liste chacun avec sa catégorie (A, D ou renommage) et son fichier ; vérifié en revue.
- AC-2 : Étant donné un test retiré ou réduit, quand on lit la suite, alors le comportement positif qu'il accompagnait reste vérifié par un autre test, cité au bilan, et `npm test` passe en CI (Linux et Windows, Node 22 et 24) ; vérifié en revue et par la CI de la PR.
- AC-3 : Étant donné le retrait d'un test, quand on lit la suite, alors aucun test nouveau ne vérifie l'absence d'une forme retirée pour prouver ce retrait ; vérifié en revue.
- AC-4 : Étant donné `main` à jour au début de la dernière tranche, quand le recensement est refait (candidats : tests étiquetés par les chantiers de migration TEC-37, TEC-39, REF-41, REF-34 et FEAT-53, et noms de tests qui citent une forme retirée ou l'histoire d'un chantier), alors aucun des candidats n'est un test A ou D ni un nom par l'histoire, hors exceptions du §3 (lot 4, formes interdites, points de revue) ; les candidats qui vérifient un comportement positif restent (SD5), et un test A ou D apparu depuis le 2026-12-08 hors du lot 4 est traité par ce chantier ; résultat du recensement cité au bilan, vérifié en revue.
- AC-5 : Étant donné `vocabulary.test.mjs` et `common.test.mjs`, quand on les lit, alors le test d'`escapeRegExp` est dans `common.test.mjs` et plus dans `vocabulary.test.mjs` ; vérifié en revue.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
`git revert` du commit de fusion : seuls des fichiers de test changent.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-09 : le test « template revue et template bilan échouent » est réécrit (un template inconnu quelconque échoue) au lieu d'être retiré, et les commentaires d'en-tête des fichiers réduits suivent la réduction. Pourquoi : manques relevés par le planner ; ce test est le seul à vérifier le refus d'un template inconnu (AC-2), et les commentaires décriraient des tests retirés.
- 2026-12-09 : la catégorie D ajoute un test de contrat entre chaque template de spec et les sections exigées de son type (aucune section exigée n'est absente d'un template intact), dans `spec.test.mjs`. Pourquoi : RD1 de la revue 1 de la tranche 2 ; une fois les instantanés retirés, plus rien ne relie les titres de section de TEC, REF et SPIKE à leur template, et un renommage casserait à la signature, pas en CI.
- 2027-01-01 : `tdd: no` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
