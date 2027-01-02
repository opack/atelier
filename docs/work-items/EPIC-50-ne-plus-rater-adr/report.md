# Bilan : EPIC-50 Ne plus rater les ADR

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4 et 7 suffisent, plus la cause réelle. -->

## 1. Résumé
<!-- 3 lignes : ce qui a été fait, pour qui, état final. -->
Les décisions structurantes d'atelier ont maintenant leurs ADR, et un ADR naît désormais au moment de la décision, accepté par l'utilisateur seul, protégé une fois en vigueur et contrôlé à la clôture. Les deux lots prévus sont livrés : TEC-51 (rattrapage, ADR 0002 à 0013) et FEAT-53 (détection au fil du chantier, version 0.22.0). `docs/adr/` compte 23 ADR, dont 0010 remplacé par 0015, contre un seul au départ.

## 2. Livré vs spécifié
Prévu (`plan.md`) confronté au réalisé :

| Lot prévu | Réalisé | Statut |
|---|---|---|
| 1. Rattrapage des ADR (TEC) | TEC-51, PR #50 | done (2026-12-02) |
| 2. Détection des ADR au fil du chantier (FEAT) | FEAT-53, PR #66 | done (2026-12-08) |

| Critère | Statut | Vérification |
|---|---|---|
| AC-1 : un ADR accepté par décision du §4, acceptation tracée | atteint | TEC-51 : ADR 0002 à 0013, 12 entrées « acceptée par Didier » dans son `decisions.md` ; 0010 remplacé depuis par 0015 (FEAT-53) |
| AC-2 : `CLAUDE.md` cite l'ADR de chaque règle reprise | atteint | revue de TEC-51 ; `CLAUDE.md` cite les ADR 0002, 0008 à 0011 |
| AC-3 : acceptation réservée à l'utilisateur | atteint | FEAT-53 AC-3, AC-7, AC-8 (`/atelier:adr`, garde) |
| AC-4 : ADR en vigueur figé, remplacement chaîné | atteint | FEAT-53 AC-5, AC-8, AC-9 |
| AC-5 : `close-check` sur la portée projet, les ADR proposés et les doublons | atteint | FEAT-53 AC-10 |
| AC-6 : numéro donné par la CLI sur toutes les branches | atteint | FEAT-53 AC-1 |
| AC-7 : consignes et essai de contradiction de l'ADR 0001 | atteint | FEAT-53 AC-15 : SB1 du spec-critic et RB1 du reviewer, bloquants |
| AC-8 : section Process et `CLAUDE.md` renvoient aux ADR | atteint | FEAT-53 AC-16 |
| AC-9 : site | atteint | FEAT-53 AC-17, build du site |

Critère de fin de la Vision : l'ADR 0014 (« les règles de portée projet vivent dans des ADR ») a été produit pendant le plan de FEAT-53 et accepté par `/atelier:adr`, le process qu'il livre.

Écarts consignés dans la spec (amendements du 2026-12-02) :
- Un ADR énonce la règle voulue ; un écart du code devient une suite du chantier qui l'écrit (revue de TEC-51).
- L'état d'un ADR est son emplacement, plus un champ `Statut` (cadrage de FEAT-53).
- Le dossier des ADR devient `docs/adr/` (cadrage de FEAT-53) : AC-1, AC-2 et AC-5 se lisent avec ce dossier.

Autres écarts au plan :
- FEAT-53 a dû absorber l'arrivée de FEAT-52 (dépôt compagnon) : ADR 0016 à 0018 déplacés vers `docs/adr/`, tranche ajoutée pour les ADR en compagnon, et une collision de numéros réglée à la main à la fusion de `main`.
- Les relectures en mode ADR ont fait naître 0019 à 0022 par scission d'ADR trop larges : l'atomicité voulue au §4 a joué.

## 3. Choix techniques
<!-- Les décisions structurantes, une ligne chacune. -->
- Les règles structurantes sont dans les ADR 0002 à 0023 ; la règle des ADR elle-même est l'ADR 0014, et leur numérotation l'ADR 0023.
- Rattrapage d'abord, outillage ensuite : les contrôles de FEAT-53 se sont alignés sur des ADR réels au lieu d'un format imaginé.

## 4. Éléments de code principaux
<!-- Points d'entrée, modules / composants / fonctions créés ou modifiés, avec leur rôle. Ce qu'un nouveau venu doit lire en premier. -->
- `docs/adr/` : les ADR en vigueur ; `docs/adr/superseded/` : les remplacés.
- Bilans de TEC-51 et FEAT-53 pour le détail (commande `atelier adr`, `/atelier:adr`, garde, `close-check`).

## 5. Pistes écartées
<!-- Ce qui a été envisagé ou essayé puis abandonné, et pourquoi. -->
- Renforcer le déclencheur en fin de clôture : un ADR écrit après coup rationalise au lieu de décider.
- La gouvernance d'organisation du support WeScale (RACI, signature en six dimensions, douze sections, métriques) : trop lourde pour un décideur unique.
- Un seul FEAT au lieu d'un EPIC : il aurait retardé le rattrapage.

## 6. Dette assumée
<!-- Limites et raccourcis acceptés : rien à faire. Le ménage ponctuel (branche à supprimer, montée de version) se fait avant la clôture : ni dette ni suite. -->
- Aucune propre à l'EPIC. Les écarts entre le code et les ADR relevés par TEC-51 sont suivis par EPIC-61 « Conformité aux ADR » ; les suites de FEAT-53 (F1 à F12) restent dans son bilan.

## 7. Suites
<!-- Travail ou vérification à faire plus tard : une puce `- F1 : …` par suite, numérotées F1, F2… sans trou. « Aucune. » s'il n'y en a pas. -->
- F1 : juger, maintenant que le marqueur de portée projet existe, si le bruit des `decisions.md` (traitements de points OD et RD) gêne encore la lecture des décisions, et le traiter à part s'il le faut (hors périmètre de la spec).

## 8. Verdict de revue
<!-- EPIC sans branche d'intégration : pas de revue propre ; chaque enfant a eu la sienne. -->
- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-08
