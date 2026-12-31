---
id: FEAT-159
type: FEAT
title: Journal de chantier : un seul fichier et sa page HTML
status: draft
branch: feat/FEAT-159-journal-de-chantier
created_at: 2026-12-31
signed_by:
signed_at:
rel_parent: EPIC-73
rel_depends_on: FEAT-158, FEAT-160
---

# FEAT-159 Journal de chantier : un seul fichier et sa page HTML

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Comprendre pourquoi un chantier a été fait ainsi demande d'ouvrir plusieurs fichiers : `decisions.md` pour les choix, `review.md` pour les points de revue, la section « Amendements » de la spec, le verdict du bilan. Sur FEAT-151, la demande RD9 est citée dans les cinq documents, et le bilan recopie 53 points de la revue.

Ces fichiers se lisent mal (jusqu'à 8 800 mots pour `decisions.md`) et ne se trient ni ne se filtrent. Personne ne peut demander « ce que l'IA a décidé seule » ou « ce qui touche AC-12 » sans tout parcourir.


## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Un fichier, `journal.md`.** Il réunit tout ce qui *arrive* à un chantier. Les textes qui se lisent d'un trait restent à part : `spec.md` (le contrat), `plan.md` et `report.md`.

| Nature d'entrée | Aujourd'hui |
|---|---|
| Décision, avec ses raisons et options écartées | `decisions.md` |
| Revue : commit revu, base, corrections, bilan, validation, et ses points avec leur traitement | `review.md` |
| Amendement de la spec, avec sa raison | section « Amendements » de `spec.md` |
| Réouverture et regel des tests | section « Amendements » de `spec.md` |
| Verdict de clôture | section « Verdict de revue » de `report.md` |

`decisions.md` et `review.md` disparaissent, ainsi que ces deux sections. Le corps de la spec reste la version à jour du contrat ; seul le récit de ses changements part au journal.

**Forme.** Une entrée par événement, dans l'ordre où ils arrivent, selon les règles d'écriture de FEAT-158 : un titre, puis un tableau clé / valeur sans en-tête.

```markdown
## Une référence est une copie figée

| Date | 2026-12-24 |
|---|---|
| **Nature** | Décision |
| **Auteur** | IA |
| **Contexte** | Un agent qui renomme partout modifierait les copies. |
| **Écarté** | • dossier libre : la consigne ne suffit pas<br>• création seule : l'utilisateur pose les copies |
| **Conséquence** | La garde refuse l'écriture. |
```

- Date, Nature et Auteur sont obligatoires. Les autres clés sont libres pour une décision, fixées pour les autres natures.
- Les points d'une revue restent un tableau dans l'entrée de cette revue : Point, Fichier, Traitement, Auteur (vide pour une simple correction ou un test ajouté, sans amendement).
- Les corrections depuis la revue précédente s'écrivent en liste, une puce par correction.
- **Auteur** vaut `IA` (`AI` en anglais), `utilisateur`, ou `atelier` pour une entrée que la CLI écrit seule. Il remplace le marqueur `(Claude)`. Il ne nomme ni personne, ni modèle, ni outil : atelier doit pouvoir servir avec d'autres IA. Seul le verdict garde le nom du validateur (ADR 0065).
- Une information ne s'écrit qu'une fois (ADR 0070) : le bilan ne recopie plus les points de la revue, il renvoie au journal.

**Une page, le lecteur de journal.**
- `atelier journal --open` ouvre dans le navigateur le journal du chantier actif ; avec un identifiant, celui de ce chantier.
- Le journal s'affiche en un tableau : Date, Nature, Objet, Raison ou traitement, Auteur, Commit. Chaque point de revue y a sa ligne. Une ligne se déplie pour montrer l'entrée entière.
- Tris, filtres (nature, auteur, texte) et présentation reprennent ceux des tableaux de la vue d'ensemble.
- Un bouton « Ouvrir un autre journal » accepte n'importe quel `journal.md` choisi sur le disque.
- La vue d'ensemble renvoie vers ce lecteur pour chaque chantier qui a un journal : le lecteur s'ouvre sur le chantier cliqué.
- Le Markdown est la seule source ; la page se régénère et ne modifie rien.

**Choix autonomes de l'IA.** C'est le nouveau nom du « dossier de décisions » : ce n'est pas un ensemble de fichiers, et il ne montre que ce que l'IA a tranché sans soumettre le choix à l'utilisateur. `atelier decisions` devient `atelier ai-choices` (ADR 0037). La commande sert à contrôler ces choix avant de valider la revue du chantier et affiche du Markdown valide, une ligne par choix, sans recopier les raisons.

| Section | Colonnes |
|---|---|
| Points bloquants non corrigés, puis autres points de revue | Point, Objet, Traitement, Commit |
| Assertions figées modifiées ou retirées | Date, Raison, Fichiers (nombre), Diff des tests (`<gel quitté>..<regel>`) |
| Tranches sans TDD | Tranche, Raison, Commit |
| Autres choix | Date, Choix, Commit |
| À vérifier | Référence, Défaut, Contestée par ; absente quand elle est vide |

- Un choix fait par l'utilisateur n'y figure pas, y compris une tranche sans TDD ou une preuve ponctuelle dans un plan qu'il a validé.
- Une entrée sans auteur lisible va dans « À vérifier », jamais omise (ADR 0064).
- L'avertissement d'un clone superficiel reste en tête.

**Rupture de format** (ADR 0037). Les anciens fichiers ne sont ni lus ni convertis : une commande qui a besoin du journal refuse l'ancienne forme en nommant le fichier attendu. Les chantiers clos restent tels quels, sans lien vers le lecteur.

**Hors périmètre** :
- la forme de la spec, du plan et du bilan : FEAT-158 ;
- la conversion des documents des chantiers clos ;
- la modification du journal depuis la page ;
- la recherche dans plusieurs journaux à la fois, et l'onglet des ADR : FEAT-92 ;
- la publication des journaux en ligne : FEAT-93.


## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- **Lecture d'un fichier depuis la page** : une page ouverte depuis le disque ne peut pas lire seule un fichier voisin. La commande lui prépare donc les données ; le bouton passe par le sélecteur de fichier du navigateur.
- **Un seul lecteur de format** : la page et la CLI lisent le journal avec le même module sans import (ADR 0034).
- **État et journal** : `state.md` (FEAT-160) dit où en est le chantier, le journal raconte pourquoi. La réouverture en attente et le gel quitté, déduits aujourd'hui des amendements, deviennent un champ d'état que ce chantier ajoute.
- **Garde d'écriture** : modifier une spec signée exige un amendement daté (ADR 0012), que la garde lit aujourd'hui dans la spec ; elle doit le trouver dans le journal.
- **Lectures à reprendre** : 18 modules de `lib/` citent `decisions.md` ou `review.md`, dont la garde, la revue, la clôture, l'historique de la vue d'ensemble (ADR 0060) et l'état des tests.
- **Décisions à couvrir par un ADR à la conception** : le journal remplace les emplacements de l'ADR 0070 et change le lieu de l'amendement de l'ADR 0012.
- **Suite EPIC-50/F1** (juger si le bruit des `decisions.md` gêne la lecture) : les filtres y répondent.
- **Chantiers en cours** : FEAT-154, signé, touche la revue ; vérifier son état avant la conception. FEAT-147, livré, inscrit les changements de TDD et de supervision dans `decisions.md` : ces traces vont au journal, et la CLI dit déjà si les choix de l'IA sont à présenter (`toPresent`).
- **TDD** : souhaité par l'utilisateur au cadrage ; à déclarer au plan, tranche par tranche.
- Skills, agents, templates et site : à aligner, avec l'annonce dans `mises-a-jour.md`.
- Ce chantier se mène à l'ancien format : le plugin actif est celui de `main` (ADR 0008).


## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Données du lecteur : une page unique et un fichier de données par chantier, ou une page complète par chantier ? Proposition : la première, plus légère et plus proche d'un « lecteur », si elle marche depuis le disque dans Chrome, Firefox et Safari.
- Reprise des chantiers ouverts au moment de la fusion : proposition, les reprendre un par un à la main quand on y revient, comme le décrit l'annonce de mise à jour.


## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un `journal.md` avec une entrée de chaque nature, quand la CLI le lit, alors elle rend pour chacune son titre, sa date, sa nature, son auteur et ses autres clés, et les points de chaque revue (test, en `fr` et `en`).
- [ ] AC-2 : Étant donné une entrée sans tableau, à la date invalide, ou dont la nature ou l'auteur manque ou est inconnu, quand la CLI la lit, alors elle la signale par son titre, sans l'omettre (test).
- [ ] AC-3 : Étant donné une cellule qui contient `\|`, `<br>`, du code ou une valeur reçue avec un saut de ligne, quand la CLI l'écrit au journal puis la relit, alors le contenu est le même (test).
- [ ] AC-4 : Étant donné un chantier neuf, quand la première entrée est écrite, alors `journal.md` est créé ; aucune étape ne crée plus `decisions.md` ni `review.md` (test pour la CLI, revue pour les skills).
- [ ] AC-5 : Étant donné une spec signée, quand un amendement est ajouté en fin de journal, alors la garde permet de modifier le corps de la spec ; sans lui, elle refuse ; modifier ou retirer un amendement existant est refusé (test).
- [ ] AC-6 : Étant donné une réouverture ou un regel des tests, quand la CLI l'inscrit, alors l'entrée va au journal avec son auteur et sa raison, et l'état des tests (figés, ou rouverts depuis quel gel) s'écrit dans `state.md` et ne se lit que là, jamais dans le journal (test).
- [ ] AC-7 : Étant donné une revue au journal, quand `atelier set-reviewed` est lancé, alors il lit le commit revu et les points comme aujourd'hui ; il refuse, en nommant l'entrée ou le point, un commit illisible ou un point exempté, écarté, reporté ou qui amende la spec sans auteur (test).
- [ ] AC-8 : Étant donné un verdict au journal, quand la clôture et l'historique de la vue d'ensemble le lisent, alors ils y trouvent verdict, validateur et date (test).
- [ ] AC-9 : Étant donné des choix de l'IA, de l'utilisateur et sans auteur lisible, quand `atelier ai-choices` est lancé, alors il montre les premiers dans les sections prévues, une ligne chacun, omet ceux de l'utilisateur et met les derniers dans « À vérifier » ; un résultat vide le dit en une ligne ; `atelier decisions` n'existe plus (test).
- [ ] AC-10 : Étant donné un chantier avec un journal, quand `atelier journal --open` est lancé, avec ou sans identifiant, alors le lecteur s'ouvre sur ce journal et son chemin est affiché ; un chantier inconnu ou sans journal est refusé avec un message qui le nomme (test).
- [ ] AC-11 : Étant donné le lecteur ouvert, quand on trie une colonne ou filtre par nature, auteur ou texte, alors seules les lignes voulues restent, dans l'ordre voulu ; aucun résultat se dit en une phrase (test des fonctions, et navigateur à la revue).
- [ ] AC-12 : Étant donné le lecteur ouvert, quand on choisit un autre `journal.md` sur le disque, alors il le remplace à l'écran ; un fichier qui n'est pas un journal affiche une erreur et laisse le journal courant (navigateur, à la revue).
- [ ] AC-13 : Étant donné la vue d'ensemble, quand on clique le journal d'un chantier, alors le lecteur s'ouvre sur ce chantier, sans serveur ; un chantier sans journal n'a pas de lien (test des liens, et navigateur à la revue).
- [ ] AC-14 : Étant donné une entrée qui contient du HTML ou du script, quand le lecteur l'affiche, depuis les données préparées comme depuis un fichier choisi, alors elle s'affiche en texte et rien ne s'exécute (test, et navigateur à la revue).
- [ ] AC-15 : Étant donné un chantier ouvert à l'ancien format, quand une commande a besoin du journal, alors elle refuse en nommant le fichier attendu ; `atelier list` et `atelier overview` lisent toujours les chantiers clos (test).
- [ ] AC-16 : Étant donné les skills, les agents, les templates et le site, quand on les lit, alors aucun ne demande plus les anciens fichiers, et la page des mises à jour annonce la rupture et la reprise à la main (revue).
- [ ] AC-17 : Étant donné le journal d'un vrai chantier réécrit au nouveau format, quand l'utilisateur l'ouvre dans le lecteur, alors il le juge lisible (vérifié par l'utilisateur, à la revue du chantier).


## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le journal est un contenu non fiable (branches de tiers, fichier choisi à la main) : tout est échappé à l'affichage, rien n'est envoyé en ligne.
- Performance : lecteur ouvert, tri et filtre sans délai perceptible sur 300 lignes (FEAT-151 en compte environ 200), vérifié dans un navigateur ; les données des journaux ne ralentissent pas l'ouverture de la vue d'ensemble.
- Accessibilité : tris, filtres, dépliage et choix d'un fichier au clavier ; mêmes règles que les tableaux de la vue d'ensemble.
- Données personnelles : aucune adresse mail ; seul le nom du validateur figure au verdict, comme aujourd'hui.
- Compatibilité : rupture de format, version mineure au moins ; Chrome, Firefox et Safari à jour ; fonctionne sans réseau ni dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Journal de FEAT-151 réécrit au nouveau format (cas extrême : 72 décisions, 14 revues) ; journaux courts en `fr` et `en` ; journal vide ; entrées mal formées ; entrée contenant du HTML et du script.


## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
