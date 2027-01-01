---
id: FEAT-160
type: FEAT
title: Fichier d'état du chantier, séparé de la spec
status: signed
branch: feat/FEAT-160-fichier-etat-chantier
created_at: 2026-12-31
signed_by: Opack
signed_at: 2027-01-01
rel_depends_on: FEAT-152, FEAT-158
spec_reviewed_at: 2027-01-01
---

# FEAT-160 Fichier d'état du chantier, séparé de la spec

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

La spec est un contrat : une fois signée, elle ne devrait changer que par amendement (ADR 0076). Son en-tête porte pourtant aussi l'état du chantier (ADR 0003), que la CLI réécrit à chaque étape. FEAT-147 a sorti de la spec les réglages de conduite, mais pas cet état.

Conséquences :
- la spec signée change sans que le contrat change, et un vrai changement se perd parmi les autres ;
- la garde d'écriture doit distinguer, champ par champ, ce que la CLI tient et ce que l'utilisateur peut amender ;
- le contrat et son avancement se lisent dans le même bloc.

L'ADR 0003 écartait un fichier d'état versionné à côté de la spec ; l'ADR 0087, proposé, répond à ses raisons et le remplace.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Un fichier, `state.md`,** dans le dossier de chaque chantier, EPIC compris. Il porte tout ce qui n'est pas statique, et la CLI seule l'écrit. Il est versionné et voyage avec la branche, comme aujourd'hui l'en-tête.

| Fichier | Ce qu'il porte | Champs |
|---|---|---|
| `spec.md` | Le contrat et l'identité | `id`, `type`, `title`, `created_at`, `language`, `source`, `notion`, `branch_base`, `epic_delivery`, `rel_*` |
| `state.md`, cycle de vie | Où en est le chantier | `status`, `branch`, `signed_by`, `signed_at`, `spec_reviewed_at`, `adrs_reviewed`, `reviewed_commit`, `reviewed_companion_commit`, `done_at`, `delivered_at` |
| `state.md`, avancement | Où en est la réalisation | `slice`, `slice_base`, `last_slice`, `slice_tdd`, `slice_supervision`, `tests_reviewed_at`, `tests_commit`, `overfit_checked_at` |

**Forme.** Des tableaux clé / valeur dès le départ, selon les règles d'écriture de FEAT-158, pour ne pas changer de format une seconde fois. Exemple :

```markdown
# État : FEAT-160

## Cycle de vie

| status | signed |
|---|---|
| **branch** | feat/FEAT-160-fichier-etat-chantier |
| **signed_by** | Opack |
| **signed_at** | 2026-12-31 |

## Avancement

| slice | 2 |
|---|---|
| **slice_tdd** | yes |
| **slice_supervision** | light |
```

- Les clés et les valeurs restent techniques, en anglais (ADR 0057) ; les titres suivent la langue du chantier (ADR 0056).
- Les champs suivent l'ordre du premier tableau ci-dessus. Un champ sans valeur n'est pas écrit ; un tableau sans champ non plus.
- La CLI lit les clés et ignore les titres, qui ne servent qu'au lecteur.
- Le titre du chantier n'y est pas recopié (ADR 0070).

**Comportement.**
- La CLI crée `state.md` à l'ouverture du chantier, et seulement là : `atelier use` sur un chantier existant ne le crée pas. Aucune skill ni aucun agent ne l'écrit.
- Après la signature, aucune commande de la CLI ne modifie `spec.md`, tant que les entrées d'amendement que la CLI écrit y restent (elles partent au journal avec FEAT-159).
- La garde refuse toute écriture de `state.md` par un outil d'édition, à tout statut.
- Un `state.md` absent ou illisible rend l'état invalide : la commande le dit, nomme le fichier et renvoie à git pour le restaurer. Il ne passe jamais pour un brouillon. `atelier list` et la vue d'ensemble ne le signalent que dans la version du chantier qu'ils montrent, pas dans les copies des autres branches.
- `atelier status`, `list`, la vue d'ensemble et le bandeau affichent les mêmes informations qu'aujourd'hui.

**Reprise en une fois.** Atelier ne lit que le nouveau format, sans double lecture (ADR 0037). Un script jetable, hors du plugin, convertit tous les chantiers, clos compris. De l'en-tête des specs, il ne retire que les champs d'état : FEAT-152 a déjà retiré celles qu'atelier ne connaît plus (`tdd`, `supervision`, `integration_branch`) des specs de `main`, closes comprises, et demande de faire de même dans un compagnon. Ordre :
1. Avant : ménage des vieilles branches par `/atelier:branches`, correction à la main des specs qui gardent une clé inconnue sur une branche ouverte (au 2027-01-01, EPIC-94, en brouillon), et liste des chantiers entre plan et clôture, hors EPIC. Convertis en cours de route, ils perdent une partie de leurs choix passés dans `atelier decisions` ; l'utilisateur décide de les finir d'abord ou d'accepter cette perte.
2. Sur la branche de ce chantier, avant sa clôture : conversion de tous les chantiers présents, puis suite du cycle avec la CLI de la branche. Essai du script sur une copie de chaque branche ouverte.
3. Après la fusion : sur chaque branche ouverte, fusionner `main`, puis convertir tout chantier encore sans `state.md` (celui de la branche, et les enfants que porte une branche d'EPIC). Les copies des autres chantiers viennent ainsi de `main`. Si `main` apporte aussi l'état du chantier propre à la branche, vérifier qu'il est à jour.
4. Sur le poste de l'utilisateur : conversion du seul compagnon existant.
5. Suppression du script, qui vit d'ici là dans le dossier de ce chantier. Il n'y compte pas comme du code : sa relecture est à demander à la revue. Les étapes 3 à 5 sont des suites du bilan.

Les commits de conversion portent sur plusieurs chantiers : ils sont la seule exception à `atelier commit-docs`, qui n'en accepte qu'un.

**Dérogation à l'ADR 0037**, décidée par l'utilisateur et propre à ce chantier. L'ADR interdit d'écrire une migration ; il reste en vigueur, sans remplacement, et la dérogation ne crée pas de précédent :
- raison : sans conversion, les chantiers en cours et à venir seraient perdus, et l'historique avec les chantiers clos ;
- limite : un seul passage, par un script hors du plugin, supprimé ensuite ; aucun code livré ne lit ni ne reconnaît l'ancien format ;
- la dérogation vaut aussi pour les ADR 0076 et 0087 (SB4, accepté par l'utilisateur) : le script crée les `state.md`, et retire les champs d'état des specs signées sans entrée d'amendement.

**Historique de la vue d'ensemble** (ADR 0088, proposé). Une signature, un verdict ou une clôture se place à la date que porte son document (`signed_at`, date du verdict, `done_at`). Son commit se recherche comme aujourd'hui, et ne s'affiche que s'il est du même jour, à un jour près. La conversion ne déplace donc aucune décision. Limite acceptée : une décision prise la veille ou le jour de la conversion peut afficher le commit de conversion.

**Hors périmètre** :
- le journal, les amendements et les traces de réouverture des tests : FEAT-159 ;
- la forme de la spec, du plan et du bilan : FEAT-158 ;
- la détection d'une spec signée modifiée par le shell : FEAT-103, qui pourra garder dans `state.md` l'empreinte de la spec signée ;
- tout nouveau champ d'état, et tout changement du sens d'un champ existant.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- **Volume mesuré le 2026-12-31** : 118 specs sur `main`, dont 111 de chantiers clos, et une trentaine de branches de chantiers ouverts.
- **Bascule sur ce dépôt** : le plugin actif est celui de `main` (ADR 0008) et ne lit pas les documents convertis. Entre la conversion et la fusion, le chantier se mène donc avec la CLI de la branche, et ce que font alors les hooks de l'ancien plugin est à vérifier au plan. La CI (`atelier check-merge`) est concernée aussi.
- **Lectures de l'historique git** à porter de `spec.md` sur `state.md` : début de tranche en compagnon (`lib/cli/slices.mjs`), choix de l'IA (`lib/cli/decisions.mjs`), commit des signatures (`lib/history-decisions.mjs`), commit des clôtures (`lib/merge-commit.mjs`). Ce dernier sert aussi à `atelier branches` : comparée au commit de conversion, une branche ancienne peut être gardée à tort, jamais supprimée à tort.
- **Livrables d'une tranche** : `lib/slices-delivered.mjs` écarte `spec.md` ; il doit écarter aussi `state.md`, sinon un commit d'état compte comme un livrable.
- **Lecture de plusieurs branches** : `list` et la vue d'ensemble lisent déjà spec et plan en un seul appel git groupé ; `state.md` s'y ajoute sans appel de plus.
- **Écritures sur deux fichiers** : le gel et la réouverture des tests écrivent l'état et une entrée d'amendement ; la commande les fait commiter ensemble.
- **ADR** : 0087 remplace le 0003, 0088 remplace le 0060. Les ADR 0050, 0071, 0076 et 0078, qui situent des champs d'état dans la spec, restent en vigueur : le 0087 dit de lire `state.md` à la place.
- **Règles de tableau** : celles de FEAT-158, dont ce chantier dépend ; il réutilise aussi la lecture de tableau partagée (`lib/common-tables.mjs`) qu'apporte FEAT-134.
- **Chantier suivant** : FEAT-159 dépend de celui-ci. Il ajoute à `state.md` ce qu'il faut pour connaître une réouverture de tests en attente, lue aujourd'hui dans les amendements.
- Templates, skills, agents, `types/index.d.ts` et site : à aligner.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune à ce jour.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un chantier neuf de chaque type, quand il est ouvert, alors la CLI a créé son `state.md` au statut `draft` avec sa branche, et sa spec ne porte aucun champ d'état ; `atelier use` sur un chantier existant sans `state.md` refuse et n'en crée pas (test, en `fr` et `en`).
- [ ] AC-2 : Étant donné un état dont tous les champs sont remplis, quand la CLI l'écrit puis le relit, alors elle rend les mêmes valeurs ; les champs sans valeur ne sont pas écrits (test, en `fr` et `en`).
- [ ] AC-3 : Étant donné un chantier signé mené jusqu'à la clôture, quand chaque commande d'étape écrit l'état, alors `spec.md` est inchangé à l'octet près, hors entrées d'amendement (test de bout en bout du cycle).
- [ ] AC-4 : Étant donné un `state.md`, quand un outil d'édition veut le créer, le modifier ou le supprimer, alors la garde refuse et nomme la voie à suivre, quel que soit le statut (test).
- [ ] AC-5 : Étant donné une spec signée, quand son corps ou un champ de son en-tête est modifié, alors la garde exige un amendement comme aujourd'hui (test).
- [ ] AC-6 : Étant donné un `state.md` absent, sans tableau lisible, avec une clé inconnue ou en double, ou une valeur hors domaine, quand une commande le lit, alors elle le signale en nommant le fichier et le défaut ; `list` et la vue d'ensemble signalent ce chantier et affichent les autres, et ne signalent pas une copie invalide sur une branche dont ils ne montrent pas la version (test).
- [ ] AC-7 : Étant donné une spec qui porte une clé inconnue, champ d'état compris, quand atelier la lit, alors il la signale en nommant la clé, chantier clos compris, et n'en tire aucune valeur ; `atelier list` et la vue d'ensemble la signalent aussi, dans la version qu'ils montrent (test).
- [ ] AC-8 : Étant donné les mêmes chantiers à l'ancien puis au nouveau format, quand on compare les sorties `--json` de `atelier list` et `atelier overview` avant et après conversion, alors elles sont identiques, hors historique et version du modèle (comparaison à la revue, dans le clone d'essai d'AC-11, où toutes les branches ouvertes sont converties).
- [ ] AC-9 : Étant donné des chantiers répartis sur plusieurs branches, quand la vue d'ensemble les lit, alors le nombre d'appels git est le même qu'avant (test).
- [ ] AC-10 : Étant donné un compagnon, quand une commande change l'état, alors `state.md` est commité et poussé dans le compagnon, et le début de tranche s'y retrouve (test).
- [ ] AC-11 : Étant donné l'arbre de la branche converti, quand `atelier list --all` et `atelier list --problems` sont lancés avec la CLI de la branche, alors aucun chantier de cet arbre n'est signalé invalide ; l'essai du script dans un clone où chaque branche ouverte est convertie donne le même résultat, toutes branches comprises ; le script n'est pas dans le plugin, et le bilan porte en suites la conversion des branches, celle du compagnon et la suppression du script (vérifié avant la clôture, résultat au bilan).
- [ ] AC-12 : Étant donné les templates, les skills, les agents, le site et le `CLAUDE.md` de ce dépôt, quand on les lit, alors aucun ne place plus l'état dans la spec, et la page des mises à jour annonce la rupture, la reprise et la section « Process » à remplacer dans le `CLAUDE.md` des projets (test de parité des templates, et revue).
- [ ] AC-13 : Étant donné une signature, un verdict et une clôture, quand la vue d'ensemble affiche l'historique, alors chacun est à la date de son document, avec le premier commit qui le porte si ce commit est du même jour à un jour près, et sans commit sinon (conversion, squash plus tardif) ; avec une date illisible, il est à la date de son commit et signalé comme tel, comme aujourd'hui (test).
- [ ] AC-14 : Étant donné le `state.md` d'un vrai chantier, quand l'utilisateur l'ouvre sur GitHub, alors il le juge lisible (vérifié par l'utilisateur, à la revue du chantier).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->

- Sécurité / autorisation : la signature reste réservée à l'utilisateur (ADR 0013) ; la garde protège `state.md` entier. Par le shell, elle reste un garde-fou, pas une barrière (ADR 0004).
- Performance : aucun appel git de plus dans `list` et la vue d'ensemble (AC-9).
- Accessibilité : clés en première colonne, en gras ; aucun sens porté par la seule mise en forme.
- Données personnelles : aucune de plus ; `signed_by` change seulement de fichier.
- Compatibilité : rupture de format, version mineure au moins, annoncée sur le site.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Specs réelles converties : FEAT-147 (toutes les tranches et la revue), EPIC-68 (EPIC), un chantier abandonné, un brouillon. États mal formés : absent, vide, clé inconnue, clé en double, valeur hors domaine.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->

- 2027-01-01 : champs de la spec et reprise alignés sur FEAT-152, mené avant celui-ci : `epic_delivery` remplace `integration_branch`, `branch_base` s'ajoute, et le script ne retire plus les clés inconnues (§2, `rel_depends_on`). Pourquoi : FEAT-152 renomme ce champ, soumet les specs closes au contrôle des clés inconnues et convertit lui-même celles de ce dépôt. Aucun critère ne change.
