---
id: FEAT-160
type: FEAT
title: Fichier d'état du chantier, séparé de la spec
status: draft
branch: feat/FEAT-160-fichier-etat-chantier
created_at: 2026-12-31
signed_by:
signed_at:
rel_depends_on: FEAT-158
spec_reviewed_at: 2026-12-31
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

L'ADR 0003 écartait un fichier d'état versionné à côté de la spec, par crainte de deux fichiers à garder cohérents. Cette raison a été reconstituée au rattrapage ; elle ne tient pas si chaque information n'est écrite qu'à un endroit.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Un fichier, `state.md`,** dans le dossier de chaque chantier, EPIC compris. Il porte tout ce qui n'est pas statique, et la CLI seule l'écrit. Il est versionné et voyage avec la branche, comme aujourd'hui l'en-tête.

| Fichier | Ce qu'il porte | Champs |
|---|---|---|
| `spec.md` | Le contrat et l'identité | `id`, `type`, `title`, `created_at`, `language`, `source`, `notion`, `integration_branch`, `rel_*` |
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
- Un champ sans valeur n'est pas écrit ; un tableau sans champ non plus.
- Le titre du chantier n'y est pas recopié (ADR 0070).

**Comportement.**
- La CLI crée `state.md` à l'ouverture du chantier. Aucune skill ni aucun agent ne l'écrit.
- Après la signature, aucune commande de la CLI ne modifie `spec.md`, tant que les entrées d'amendement que la CLI écrit y restent (elles partent au journal avec FEAT-159).
- La garde refuse toute écriture de `state.md` par un outil d'édition, à tout statut.
- Un `state.md` absent ou illisible est une erreur qui nomme le fichier. Il ne passe jamais pour un brouillon.
- `atelier status`, `list`, la vue d'ensemble et le bandeau affichent les mêmes informations qu'aujourd'hui.

**Reprise en une fois.** Atelier ne lit que le nouveau format, sans double lecture (ADR 0037). Tous les chantiers de ce dépôt sont convertis d'un coup : les clos comme les ouverts, sur `main` comme sur leurs branches. La conversion passe par un script jetable, jamais livré avec le plugin ; il sert aussi au seul compagnon existant, lancé à la main sur le poste de l'utilisateur.

**Dérogation à l'ADR 0037**, décidée par l'utilisateur et propre à ce chantier. L'ADR interdit d'écrire une migration ; il reste en vigueur, sans remplacement, et la dérogation ne crée pas de précédent :
- raison : sans conversion, les chantiers en cours et à venir seraient perdus, et l'historique avec les chantiers clos ;
- limite : un seul passage, par un script hors du plugin, supprimé ensuite ; aucun code livré ne lit ni ne reconnaît l'ancien format.

**Historique de la vue d'ensemble.** Une signature ou un verdict se lit dans la version actuelle du document qui le porte, et se place à la date qu'il porte (`signed_at` pour la signature). Son commit se recherche comme aujourd'hui, au premier qui le contient, mais dans `state.md` pour la signature. Il ne s'affiche que s'il est du même jour que la décision, à un jour près (fuseaux horaires) : le commit d'une conversion ou d'une fusion plus tardive n'est jamais présenté comme celui de la décision. Les fusions et les clôtures restent datées par leur commit.

**Hors périmètre** :
- le journal, les amendements et les traces de réouverture des tests : FEAT-159 ;
- la forme de la spec, du plan et du bilan : FEAT-158 ;
- la détection d'une spec signée modifiée par le shell : FEAT-103, qui pourra garder dans `state.md` l'empreinte de la spec signée ;
- tout nouveau champ d'état, et tout changement du sens d'un champ existant.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- **Volume mesuré le 2026-12-31** : 118 specs sur `main`, dont 111 de chantiers clos, et une trentaine de branches de chantiers ouverts.
- **Bascule sur ce dépôt** : le plugin actif est celui de `main` (ADR 0008). Dès que les documents sont convertis, l'ancien plugin ne les lit plus ; dès que le nouveau est livré, il ne lit plus les anciens. L'ordre entre clôture de ce chantier, conversion, fusion et reprise des branches est à fixer au plan. La CI (`atelier check-merge`) est concernée aussi.
- **Lectures de l'historique git** : le début de tranche en compagnon (`lib/cli/slices.mjs`), les choix de l'IA (`lib/cli/decisions.mjs`) et le commit des signatures (`lib/history-decisions.mjs`) se cherchent dans les anciennes versions de `spec.md` : à porter sur `state.md`.
- **Lecture de plusieurs branches** : `list` et la vue d'ensemble lisent déjà spec et plan en un seul appel git groupé ; `state.md` s'y ajoute sans appel de plus.
- **Écritures sur deux fichiers** : une commande qui change la spec et l'état (amendement, titre) les commite ensemble.
- **ADR à proposer à la conception** : remplacer le 0003 (lieu de l'état) et le 0060 (décision placée à la date du document ; premier commit affiché seulement s'il est du même jour, à un jour près). Reprendre aussi ceux dont une règle place un champ d'état dans la spec : au moins 0050, 0071, 0076 et 0078.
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

- [ ] AC-1 : Étant donné un chantier neuf de chaque type, quand il est ouvert, alors la CLI a créé son `state.md` au statut `draft` avec sa branche, et sa spec ne porte aucun champ d'état (test, en `fr` et `en`).
- [ ] AC-2 : Étant donné un état dont tous les champs sont remplis, quand la CLI l'écrit puis le relit, alors elle rend les mêmes valeurs ; les champs sans valeur ne sont pas écrits (test, en `fr` et `en`).
- [ ] AC-3 : Étant donné un chantier signé mené jusqu'à la clôture, quand chaque commande d'étape écrit l'état, alors `spec.md` est inchangé à l'octet près, hors entrées d'amendement (test de bout en bout du cycle).
- [ ] AC-4 : Étant donné un `state.md`, quand un outil d'édition veut le créer, le modifier ou le supprimer, alors la garde refuse et nomme la voie à suivre, quel que soit le statut (test).
- [ ] AC-5 : Étant donné une spec signée, quand son corps ou un champ de son en-tête est modifié, alors la garde exige un amendement comme aujourd'hui (test).
- [ ] AC-6 : Étant donné un `state.md` absent, sans tableau lisible, avec une clé inconnue ou en double, ou une valeur hors domaine, quand une commande le lit, alors elle le signale en nommant le fichier et le défaut ; `list` et la vue d'ensemble signalent ce chantier et affichent les autres (test).
- [ ] AC-7 : Étant donné une spec qui porte encore un champ d'état, quand atelier la lit, alors il la signale en nommant la clé, chantier clos compris, et n'en tire aucune valeur (test).
- [ ] AC-8 : Étant donné les mêmes chantiers à l'ancien puis au nouveau format, quand on compare les sorties `--json` de `atelier list` et `atelier overview` avant et après conversion, alors elles sont identiques, hors historique et version du modèle (comparaison à la revue, sur ce dépôt).
- [ ] AC-9 : Étant donné des chantiers répartis sur plusieurs branches, quand la vue d'ensemble les lit, alors le nombre d'appels git est le même qu'avant (test).
- [ ] AC-10 : Étant donné un compagnon, quand une commande change l'état, alors `state.md` est commité et poussé dans le compagnon, et le début de tranche s'y retrouve (test).
- [ ] AC-11 : Étant donné la conversion faite, quand `atelier list` et `atelier list --problems` sont lancés sur ce dépôt, toutes branches comprises, alors aucun chantier n'est signalé à l'ancien format, et le script ne figure pas dans le plugin (vérifié à la bascule, résultat au bilan).
- [ ] AC-12 : Étant donné les templates, les skills, les agents et le site, quand on les lit, alors aucun ne place plus l'état dans la spec, et la page des mises à jour annonce la rupture et la reprise (test de parité des templates, et revue).
- [ ] AC-13 : Étant donné une signature et un verdict, quand la vue d'ensemble affiche l'historique, alors chacun est à la date de son document, avec le commit qui l'a porté en premier si ce commit est du même jour à un jour près, et sans commit sinon (conversion, squash plus tardif) ; une date illisible est signalée, jamais remplacée par celle d'un commit (test).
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
