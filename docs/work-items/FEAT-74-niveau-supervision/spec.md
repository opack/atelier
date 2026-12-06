---
id: FEAT-74
type: FEAT
title: Niveau de supervision
status: draft
tdd: yes
branch: feat/FEAT-74-niveau-supervision
created_at: 2026-12-06
signed_by:
signed_at:
rel_parent: EPIC-68
---

# FEAT-74 Niveau de supervision

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 1 d'EPIC-68 (voir sa spec, §1 à §4, et son plan). Chaque point de revue, chaque relecture passe aujourd'hui par l'utilisateur, qui dans 4 cas sur 5 ne fait que relayer « corrige » : la vigilance s'use, et les chantiers en parallèle sont impossibles. Avant que les lots suivants délèguent quoi que ce soit, il faut que le niveau de supervision existe : déclaré, résolu par une seule règle, visible, figé à la signature, et exposé sous une forme qu'un programme peut suivre (`nextCommand`, pour l'autopilot du lot 3).

Le lot fait aussi agir le niveau dès maintenant à un endroit : la relecture des tests avant leur gel, confiée en `light` et `minimal` à un relecteur de tests (SB5 d'EPIC-68). C'est l'affaiblissement le plus fort de l'EPIC, d'où son ADR dès ce lot.

AC d'EPIC-68 visés : AC-1, AC-2, AC-12, AC-9 (niveaux, table), AC-11 (skills modifiées par ce lot).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Déclarer.** Une clé `supervision` (`full`, `light`, `minimal`) se déclare dans l'en-tête de la spec d'un chantier et, comme défaut du projet, dans `.claude/atelier.json`. `/atelier:new` écrit le champ dans la spec, sans question, avec le défaut du projet (`light` si le projet ne déclare rien) ; il est visible et modifiable tant que la spec est en brouillon. `/atelier:sign` l'annonce dans sa question de signature. Après signature, il ne change que par un amendement (ADR 0012) : il ne rejoint ni les champs posés par les commandes ni les champs figés à la signature.

**Résoudre.** Une seule règle de la CLI : le champ de la spec, sinon celui de `.claude/atelier.json`, sinon `light`. Une valeur hors des trois, dans la spec ou dans la configuration, est une erreur, jamais un repli : `check-spec` et `status` la signalent, `status` répond quand même, sans niveau, pour que le bandeau et les hooks continuent de fonctionner. Un EPIC n'a pas de niveau : le champ ne s'y applique pas (le déclarer est une erreur) et ses enfants n'en héritent pas.

**Voir.** `atelier status --json` expose la supervision effective du chantier actif (vide pour un EPIC) et `nextCommand`, la commande d'étape à lancer, à côté du libellé `nextStep`. `atelier status` et le bandeau d'état affichent le nom du niveau (« supervision complète / légère / minimale »), pris dans `VOCABULARY`.

**Agir : la relecture des tests.** Un nouveau sous-agent, le relecteur de tests, relit les tests de la tranche avant leur gel, en `light` et `minimal`, à la place de l'utilisateur : pour chaque AC de la tranche, il cherche l'assertion qui le vérifie et ses cas limites, jamais la simple présence d'un test. Il classe chacun de ses points (correction directe, décision, information), comme le fera le reviewer au lot 2 ; dans le doute, il le classe en décision. `/atelier:write-tests` fait les corrections directes, ne sollicite l'utilisateur que pour les décisions, puis gèle sans lui demander de relire. Pas de trace dédiée du passage du relecteur : les corrections se voient dans les tests figés, les décisions vont dans `decisions.md`, et le passage se vérifie par revue de la skill, comme la relecture humaine aujourd'hui. Un point qui toucherait la spec ou retirerait une assertion déjà figée est d'office une décision. En `full`, rien ne change : l'utilisateur est le seul relecteur, sans relecteur de tests. Le retrait d'une preuve ponctuelle nommée au plan ou à la spec n'est ni signalé ni soumis à décision (décision EPIC-68 du 2026-12-06).

**Documenter.** Un ADR de la supervision (niveaux, résolution, table « qui décide quoi » d'EPIC-68), confronté aux ADR 0006 et 0013 ; il modifie la portée de 0006 (relecture humaine des tests avant gel limitée à `full`) et 0006 le signale. Le site décrit les trois niveaux, la table, la clé de configuration et le relecteur de tests. La note de version signale que les chantiers déjà signés sans le champ passent au niveau résolu.

**Hors périmètre** (lots suivants d'EPIC-68) : classement des points par le reviewer et l'overfit-checker, application de la table dans `review` et `build`, validation par l'IA d'une revue de tranche ou d'un commit, plafond des relances, marqueur `Claude` de `decisions.md` (lot 2) ; `/atelier:autopilot` et `test-writer` (lot 3) ; délégation propre à `minimal` et dossier de décisions (lot 4). Dans ce lot, `light` et `minimal` ne diffèrent de `full` que par la relecture des tests.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Résolution et validation : logique pure dans le domaine de la spec (`lib/spec.mjs`, validation de l'en-tête à côté de celle de `tdd`) ; lecture de la configuration via `resolveConfig` / `loadConfig` (`lib/cli/common.mjs`).
- `nextCommand` : à côté de `nextStep` (`lib/next-step.mjs`), calculé par la même logique, pas extrait du libellé ; exposé par `lib/cli/next-step.mjs`.
- Affichage : `atelier status` (texte), `status --band` (bandeau ; `hooks/band.mjs` reste sans logique ni texte, ADR 0002), noms des niveaux dans `VOCABULARY` (ADR 0009).
- Garde : `amendmentRefusal` (`lib/write-guard.mjs`) couvre déjà un champ de spec signée hors amendement, et la garde refuse déjà l'écriture de `.claude/atelier.json` : un test étiqueté suffit pour AC-6.
- Templates : `supervision:` dans les templates de spec sauf `spec-epic.md` ; page Référence > Templates du site incluse au build.
- Skills : `new`, `sign`, `write-tests` ; nouvel agent `agents/test-reviewer.md`.
- ADR : prochain numéro libre de `docs/decisions/` au moment de l'écrire ; mise à jour de `0006`.
- Site : `reference/configuration.md`, `cycle/tests.md`, `cycle/signature.md`, une page ou section sur la supervision.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un chantier (hors EPIC), quand on lit `atelier status --json`, alors `workItem.supervision` vaut le champ `supervision` de sa spec s'il est renseigné ; sinon celui de `.claude/atelier.json` ; sinon `light`. Cas couverts : spec `minimal` et projet `full` → `minimal` ; spec vide et projet `full` → `full` ; rien nulle part → `light` ; champ présent mais vide dans la spec → défaut du projet.
- [ ] AC-2 : Étant donné une valeur hors de `full`, `light`, `minimal` (dont une casse différente, `Light`) dans l'en-tête d'une spec, quand on lance `atelier check-spec` ou `atelier status`, alors chacun signale le problème en nommant les valeurs admises ; `status` répond quand même (il ne sort pas en erreur), `status --json` expose `supervision: null`, sans niveau de repli, et le texte comme le bandeau affichent « supervision invalide ».
- [ ] AC-3 : Étant donné une valeur hors des trois dans `.claude/atelier.json` et une spec qui ne déclare pas le champ, quand on lance `atelier status` ou `atelier check-spec`, alors la commande le signale en nommant le fichier et les valeurs admises, sans repli sur `light`, avec le même comportement de `status` qu'en AC-2 ; une spec qui déclare une valeur valide garde la sienne, et le problème de la configuration est signalé quand même.
- [ ] AC-4 : Étant donné un EPIC, quand on lit `atelier status --json`, alors sa supervision est vide, même si le projet déclare un niveau ; quand la spec d'un EPIC déclare `supervision`, alors `atelier check-spec` le signale ; un enfant d'un EPIC résout son niveau sans tenir compte de l'EPIC.
- [ ] AC-5 : Étant donné un chantier non EPIC, quand on lance `atelier status` et `atelier status --band`, alors le texte et le bandeau affichent toujours, défaut compris, « supervision complète », « supervision légère » ou « supervision minimale » selon le niveau effectif, ces noms venant de `VOCABULARY` ; pour un EPIC, aucun des deux n'affiche de niveau.
- [ ] AC-6 : Étant donné un état de chantier, quand on lit `atelier status --json`, alors `nextCommand` vaut la commande d'étape que nomme `nextStep` (`/atelier:sign`, `/atelier:plan`, `/atelier:write-tests`, `/atelier:build`, `/atelier:review`, `/atelier:close`, `/atelier:new`, `/atelier:init`), et `null` quand la prochaine étape n'est pas une commande d'étape (chantier clos ou abandonné, enfants d'un EPIC encore ouverts, abandon d'un EPIC par `atelier set-status`, aucun chantier actif). Vérifié pour chaque branche de la logique de `nextStep`, sans analyse du libellé.
- [ ] AC-7 : Étant donné une spec signée, quand l'agent tente de modifier son champ `supervision` sans entrée d'amendement, alors la garde le refuse ; quand il tente d'écrire `.claude/atelier.json`, alors elle le refuse aussi (AC-2 d'EPIC-68).
- [ ] AC-8 : Étant donné les templates de spec, quand on les lit, alors tous portent un champ `supervision:` sauf `spec-epic.md` ; et la skill `/atelier:new` y écrit, sans question, le niveau par défaut du projet (`light` s'il n'en déclare pas). Le premier point vérifié par un test, le second par revue de la skill.
- [ ] AC-9 : Étant donné une spec en brouillon, quand l'utilisateur lance `/atelier:sign`, alors la question de signature annonce le niveau de supervision effectif et ce qu'il implique, avec options, recommandation et conséquence. Vérifié par revue de la skill.
- [ ] AC-10 : Étant donné un chantier en `light` ou `minimal`, quand `/atelier:write-tests` arrive au gel, alors le relecteur de tests a relu les tests (assertion et cas limites de chaque AC de la tranche) et classé chacun de ses points en correction directe, décision ou information ; les corrections directes sont faites sans question, les décisions sont soumises à l'utilisateur (options, recommandation, conséquence) et consignées dans `decisions.md` quand elles changent quelque chose, les informations sont rapportées sans arrêt ; l'utilisateur n'a pas été sollicité pour relire les tests ; en `full`, l'utilisateur relit comme aujourd'hui et le relecteur de tests n'est pas lancé. Vérifié par revue de la skill et de l'agent (AC-12 d'EPIC-68).
- [ ] AC-11 : Étant donné la documentation, quand on lit l'ADR de la supervision et le site, alors les trois niveaux, la règle de résolution, la table « qui décide quoi » d'EPIC-68, la clé de configuration et le relecteur de tests y sont décrits ; l'ADR 0006 signale la portée modifiée ; la note de version signale le passage des chantiers signés sans champ au niveau résolu. Vérifié par revue (AC-9 d'EPIC-68, volet niveaux et table).
- [ ] AC-12 : Étant donné les skills modifiées par ce chantier (`new`, `sign`, `write-tests`), quand on les relit, alors chaque sollicitation de l'utilisateur qu'elles ajoutent ou modifient présente options, recommandation et conséquence, et aucune n'attend un simple « ok ». Vérifié par revue (AC-11 d'EPIC-68).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le niveau ne baisse qu'avec l'accord de l'utilisateur : figé après signature (amendement seulement) et `.claude/atelier.json` non inscriptible par l'agent, tous deux tenus par la garde existante (AC-7). La garde reste un garde-fou, pas une barrière (ADR 0004).
- Performance : N/A, une lecture d'en-tête et de configuration déjà faites par `status`.
- Accessibilité : le niveau s'affiche en texte dans le bandeau et dans `status`, jamais par la seule couleur.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : aucune lecture d'un ancien format (ADR 0011) : un chantier signé sans le champ prend le niveau résolu, la note de version le dit. Node ≥ 20, aucune dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
