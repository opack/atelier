# Bilan : FEAT-45 Suivre les suites des chantiers

## 1. Résumé
Les suites d'un chantier ne se perdent plus dans le bilan. Ses sections 6 et 7 sont maintenant « Dette assumée » (rien à faire) et « Suites » : une puce `F1`, `F2`… par suite, citée `FIX-22/F1` depuis un autre chantier. Une suite se ferme par `rel_origin: <ID>/Fn` d'un chantier `done`, ou par un sous-élément `faite le` / `écartée le` daté. `/atelier:follow-ups` (et la CLI `atelier follow-ups`) liste les suites ouvertes et en cours, `/atelier:new` les propose au cadrage, `check-spec` vérifie les références et `close-check` refuse un bilan non conforme. Les 36 bilans du dépôt sont migrés ; version 0.16.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : lecture de la section « Suites » (texte, sous-éléments, formes de liste) | livré | `test/follow-ups.test.mjs`, 7 tests [FEAT-45 AC-1] dont « lit chaque suite, son texte et ses sous-éléments » |
| AC-2 : lignes de fermeture bien ou mal formées | livré | `test/follow-ups.test.mjs`, 7 tests [FEAT-45 AC-2] dont « une ligne sans date, avec une date invalide ou sans texte ne ferme rien et est signalée » |
| AC-3 : état selon le chantier qui cite la suite | livré | `test/follow-ups.test.mjs`, 4 tests [FEAT-45 AC-3] dont « un chantier done ici la ferme, un chantier abandoned la laisse ouverte » |
| AC-4 : priorité des états avec plusieurs citants | livré | `test/follow-ups.test.mjs` « plusieurs citants : fermeture, puis done ici, puis en cours… [FEAT-45 AC-4] » |
| AC-5 : commande `atelier follow-ups` | livré | `test/follow-ups-command.test.mjs`, 4 tests [FEAT-45 AC-5] |
| AC-6 : `check-spec` contrôle les références `<ID>/Fn` | livré | `test/follow-ups-checks.test.mjs`, 6 tests [FEAT-45 AC-6] |
| AC-7 : `close-check` contrôle le bilan | livré | `test/follow-ups-checks.test.mjs`, 20 tests [FEAT-45 AC-7] |
| AC-8 : templates et skills, plus de « Dette et suites » | livré | `test/docs-follow-ups.test.mjs`, 6 tests [FEAT-45 AC-8] |
| AC-9 : les bilans du dépôt passent le contrôle de clôture | livré | `test/follow-ups-reports.test.mjs` « chaque bilan du dépôt passe le contrôle de clôture de ses suites [FEAT-45 AC-9] » |
| AC-10 : nomenclature et référence des commandes | livré | `test/docs.test.mjs`, 2 tests [FEAT-45 AC-10] |
| AC-11 : commande `/atelier:follow-ups` | livré | `test/docs-follow-ups.test.mjs`, 4 tests [FEAT-45 AC-11] |

Écarts :
- 36 bilans migrés au lieu de 31 : FIX-42, FEAT-43, EPIC-17, FEAT-44 et FEAT-46 ont été clos entre-temps.
- AC-11 ajouté par amendement après le premier bilan : la commande `/atelier:follow-ups`, pour explorer les suites sans passer par la CLI.
- AC-8 amendé : `lib/` et les tests gardent « Dette et suites », nécessaire pour refuser l'ancienne section (AC-7).
- Tranches 4 et 5 fusionnées : `set-reviewed` jugeait vide la tranche de migration (bilans et un test seulement).
- `rel_origin` amendé pour citer `REF-34/F6` et `FEAT-35/F8`, traitées ici et fermées par la clôture.

## 3. Choix techniques
- Nouveau domaine `follow-ups` : lecture de la section, état d'une suite, contrôle du bilan et sortie de la commande dans `lib/follow-ups.mjs` (pur) ; lecture du disque dans `lib/cli/follow-ups.mjs`.
- La référence `<ID>/F<n>` vit dans `lib/relations.mjs`, son motif dérivé de `RELATION_ID_PATTERN` (RD5) : `follow-ups.mjs` lit la section, `relations.mjs` valide les champs `rel_*`.
- Statut d'un chantier citant jugé dans l'arbre courant, liens lus dans toutes les branches (index de FEAT-35) ; un citant présent ici est « ici », sinon ses branches.
- Le contrôle du bilan est appelé par `lib/cli/close.mjs` (`close-check` et `set-status done`), pas par `closeProblems`, dont la signature restait celle des tests figés ; seul le bilan fautif renvoie vers sa correction, pas vers une revue (RD3).
- Un seul motif de marqueur de liste pour la lecture et le contrôle (RD1) ; `visibleLines`, `hasUnclosedComment` et `hasUnclosedCodeBlock` partagent un scanner dans `lib/common.mjs`.
- Termes lus par le code dans `VOCABULARY.followUps` (section, ancienne section, mots-clés, marqueur de date, « Aucune. »).

## 4. Éléments de code principaux
- `plugins/atelier/lib/follow-ups.mjs` : `parseFollowUps`, `followUpState`, `reportCloseProblems`, `openFollowUps`, `followUpJson`, `followUpLines`. À lire en premier.
- `plugins/atelier/lib/relations.mjs` : `followUpReference`, `followUpReferenceProblems`, `followUpReferencesOf`, `followUpCiters`.
- `plugins/atelier/lib/cli/follow-ups.mjs` : commande `atelier follow-ups` ; `plugins/atelier/lib/cli/close.mjs` : `closeCheckProblems` ; `plugins/atelier/lib/cli/relations.mjs` : `citedFollowUps` pour `check-spec`.
- `plugins/atelier/skills/follow-ups/SKILL.md` : la commande `/atelier:follow-ups` (récupère le remote, liste, filtre, ne lance rien par défaut).
- `plugins/atelier/templates/report.md`, skills `close`, `new`, `review`, pages `site/cycle/cloture.md` et `site/reference/nomenclature.md`.

## 5. Pistes écartées
- Un rappel au démarrage de session ou dans `atelier status` : la commande et la proposition de `/atelier:new` suffisent, sans bruit à chaque session.
- Un fichier ou un backlog des suites séparé du bilan : le bilan reste la seule source, l'outil calcule la liste.
- Relier un point de revue `reporté` à la suite `Fn` qui le reprend (SD6) : couplage pour un gain faible.
- Migrer les bilans sans tableau de répartition validé : la répartition dette / suite est un jugement.
- Corriger dans FEAT-45 le défaut « tranche vide », ou l'en-tête à la main : hors périmètre, confié à FIX-48.

## 6. Dette assumée
- Un commentaire HTML ouvert en milieu de ligne n'est pas retiré (OD6) ; `## Suites ##` et `## suites` ne sont pas reconnus (OD5).
- Un paragraphe en retrait après une ligne vide sous une suite est refusé à la clôture (OD14) : se contourne par un sous-élément.
- `atelier follow-ups` montre toutes les branches d'un citant, même celles dont la version ne cite pas la suite (OD16).
- Le test de la consigne FIX du template ne vérifie pas qu'elle garde « Verdict de revue » (OD32).
- `check-spec` accepte une référence vers la suite d'un chantier pas encore `done`, ou déjà fermée.
- Le test d'AC-9 contrôle les fermetures de tous les bilans du dépôt : une ligne mal formée ajoutée sur une branche fait échouer `npm test`, donc la clôture du chantier en cours. C'est voulu.
- La tranche de migration a été jugée vide par `set-reviewed` : défaut déjà suivi par `TEC-37/F1`, traité par FIX-48 (RD19).
- Les fusions 4a2f4d0 et b9b51c8 ne portent pas `[FEAT-45]` (RD18, exception acceptée).
- Les verdicts de FEAT-43, FEAT-44 et FIX-42 citent encore « Dette et suites » : état revu à l'époque (OD22).

## 7. Suites
- F1 : (RD21, RD22) Factoriser la lecture du `report.md` de l'arbre courant, recopiée dans `lib/cli/close.mjs`, `lib/cli/follow-ups.mjs` et `lib/cli/relations.mjs`, et retirer la valeur par défaut `reports = new Map()` de `relationProblems` ; à faire avec le rangement des dossiers par centaine (`FEAT-35/F7`).

## 8. Verdict de revue
Revues consignées dans `review.md` : tranche 1 (1 revue), tranche 2 (2), tranche 3 (2), tranche 4 (5, dont les textes après la fusion des tranches 4 et 5), chantier (3, dont l'ajout d'AC-11). Aucun bloquant. Contrôles de surapprentissage : OD1 à OD32 dans `decisions.md`.

| Point | Traitement |
|---|---|
| RD1 | corrigé (418ad12), reporté de la tranche 2 : un seul motif de marqueur |
| RD2 | corrigé (b57da24) |
| RD3 | corrigé (b57da24), test f9b55d8 ; texte du skill close (020d29b) |
| RD4 | corrigé (f9b55d8) |
| RD5 | corrigé (b57da24) |
| RD6 | corrigé (bef40c4), reporté de la tranche 2 : message dédié |
| RD7 | corrigé (8317034) |
| RD8 | écarté : la date est juste (heure de Paris) |
| RD9, RD10, RD11 | corrigé (e01ce5c) |
| RD12 à RD16 | corrigé (1a8879b) |
| RD17 | corrigé (cdfffd2) |
| RD18 | exception acceptée (Didier : fusions antérieures à la règle sur cette branche, sans conflit ni contenu propre) |
| RD19 | reporté (dette assumée, `TEC-37/F1`, FIX-48) |
| RD20 | corrigé (6c675cc) |
| RD21, RD22 | reporté (F1) |
| RD23 | corrigé (62863ba) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-01
