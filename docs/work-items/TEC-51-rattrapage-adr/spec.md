---
id: TEC-51
type: TEC
title: Rattraper les ADR
status: draft
tdd: no
branch: tec/TEC-51-rattrapage-adr
created_at: 2026-12-02
signed_by:
signed_at:
rel_parent: EPIC-50
---

# TEC-51 Rattraper les ADR

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Écrire dans `docs/decisions/` un ADR par décision du tableau « Décisions à rattraper » du §4 de la spec d'EPIC-50 (A, B1, B2, C, D, E, F, G1, G2, H, I, J : douze ADR, numérotés 0002 à 0013 dans cet ordre), au format fixé par ce même §4, chacun accepté par l'utilisateur ; faire citer leur ADR aux lignes de `CLAUDE.md` qui en reprennent la règle. Lot 1 d'EPIC-50, il couvre ses AC-1 et AC-2.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Un seul ADR (0001) pour une quarantaine de chantiers : les décisions structurantes sont dispersées dans les bilans, `CLAUDE.md` (la règle sans son pourquoi) et la mémoire de l'assistant. La règle du chantier actif a été renversée deux fois sans trace. Les lots d'EPIC-14 décident en ce moment sur les langues et la rétrocompatibilité (G1, G2, H) : sans ADR, ils rejouent ces débats. Le FEAT de détection d'EPIC-50 doit aussi s'aligner sur des ADR réels (spec d'EPIC-50, §4). Détail du diagnostic : spec et `decisions.md` d'EPIC-50.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- `docs/decisions/0002-…md` à `docs/decisions/0013-…md` : un fichier par décision, dans l'ordre du tableau d'EPIC-50 (0002 = A, 0003 = B1, 0004 = B2, 0005 = C, 0006 = D, 0007 = E, 0008 = F, 0009 = G1, 0010 = G2, 0011 = H, 0012 = I, 0013 = J). Le titre de chaque ADR énonce sa décision.
- `CLAUDE.md` : les lignes qui reprennent la règle d'un de ces ADR le citent par son numéro (« voir ADR 0010 »).
- `docs/work-items/TEC-51-rattrapage-adr/decisions.md` : une entrée datée par acceptation.

Hors périmètre :
- Le code, les tests, les templates (dont `templates/adr.md`), les skills, les agents et le site : le FEAT de détection d'EPIC-50 les aligne sur ces ADR.
- L'ADR 0001, les `decisions.md` et bilans des chantiers clos : laissés tels quels.
- Toute décision hors du tableau d'EPIC-50 : un ajout passe par un amendement de la spec d'EPIC-50 avant la clôture de ce TEC.
- La montée de version du plugin : rien de ce qu'il livre ne change.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Aucun comportement du plugin ne change.
- Le format des ADR de rattrapage (statuts `proposée` / `acceptée`, en-tête `Décision prise le`, `Chantiers d'origine` au pluriel) diffère du template actuel `templates/adr.md` et de l'ADR 0001 jusqu'au FEAT de détection : écart voulu par la spec d'EPIC-50.
- Les chantiers en cours (lots d'EPIC-14, FEAT-47, FEAT-49, EPIC-40) qui ouvrent un ADR doivent numéroter après 0013 : les ADR sont poussés tôt, même en `proposée`, pour réserver les numéros.
- Dès l'acceptation de l'ADR H (0011), le fil d'EPIC-14 est prévenu : sa condition (aucun projet tiers) est celle qu'EPIC-14 rend fausse.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné le tableau « Décisions à rattraper » d'EPIC-50, quand on lit `docs/decisions/`, alors chacune de ses douze décisions a exactement un ADR, numéroté selon le §3, et aucun ADR n'en joint deux qu'on pourrait défaire séparément ; vérifié en revue.
- AC-2 : Étant donné un ADR de ce chantier, quand on lit son en-tête, alors il porte, en liste, `Date :` (date d'acceptation, vide tant qu'il est `proposée`), `Décision prise le :` (date du commit ou du bilan du chantier d'origine qui l'a prise), `Statut :`, `Chantiers d'origine :`, et `Remplace :` ou `Remplacée par :` seulement entre ADR (la règle « déduit de la branche » que C remplace, sans ADR, se cite dans son Contexte) ; vérifié en revue.
- AC-3 : Étant donné un ADR de ce chantier, quand on lit son corps, alors il a les sections Contexte, Décision, Alternatives rejetées et Conséquences, compte moins de 1 500 mots, écarte au moins deux options dont le statu quo (ou, pour une décision qui en remplace une autre, la règle remplacée), et nomme au moins une conséquence négative ; vérifié en revue, le décompte des mots par `wc -w`.
- AC-4 : Étant donné la section Décision d'un ADR de ce chantier, quand on la confronte au code de la branche, alors chaque phrase en « doit / ne doit jamais » est appliquée par le code ou les consignes du plugin, et la revue cite pour chacune le fichier (module, test, skill, hook) qui l'applique ; une règle que rien n'applique est réécrite ou retirée ; vérifié en revue.
- AC-5 : Étant donné un ADR de ce chantier, quand il passe de `proposée` à `acceptée`, alors c'est après un accord explicite de l'utilisateur pour cet ADR, tracé dans le `decisions.md` de ce chantier par une entrée « ADR NNNN acceptée par <nom> le AAAA-MM-JJ » écrite au moment de l'accord, et sa ligne `Date :` porte cette date ; à la clôture, les douze ADR sont `acceptée` ou, sur décision de l'utilisateur, `rejetée` ; vérifié en revue.
- AC-6 : Étant donné une ligne de `CLAUDE.md` qui reprend la règle d'un ADR de ce chantier, quand on la lit, alors elle cite ce numéro d'ADR ; vérifié en revue.
- AC-7 : Étant donné la branche du chantier, quand on la compare à son point de départ, alors seuls `docs/decisions/`, `CLAUDE.md` et le dossier de ce chantier changent, l'ADR 0001 est intact, et `npm test` passe ; vérifié par `git diff --stat` et `npm test`.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Documentation seule : un revert du commit de fusion suffit.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
