---
id: FEAT-86
type: FEAT
title: Chantiers prêts et bloqués dans atelier list
status: draft
tdd: yes
branch: feat/FEAT-86-chantiers-prets-bloques
created_at: 2026-12-07
signed_by:
signed_at:
rel_parent: EPIC-73
---

# FEAT-86 Chantiers prêts et bloqués dans atelier list

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 1 de l'EPIC-73 (vue d'ensemble des chantiers), voir son `plan.md` et son `decisions.md`. AC de l'EPIC couverts : AC-7, AC-8, AC-9, AC-16 (prêts).

Mener plusieurs EPIC en parallèle demande de savoir quels chantiers sont prêts à démarrer. Les prérequis sont déclarés (`rel_depends_on`) et `close-check` refuse déjà de clore un chantier dont une dépendance n'est pas livrée, mais rien ne dit, avant de commencer, ce qui est prêt et ce qui est bloqué : la coordination tient aujourd'hui dans une file tenue à la main, recalculée à chaque fusion. Sans ce lot, la file continue de diverger des relations déclarées, et la page de l'EPIC-73 n'a pas de section « quoi prendre ensuite ».

Ce lot pose aussi ce dont les lots suivants dépendent : la projection de l'index des chantiers sur une ref, et l'ADR qui précise l'ADR 0001 pour la vue d'ensemble.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

`atelier list --ready` (et `/atelier:list` quand l'utilisateur demande ce qui est prêt, bloqué, ou quoi prendre ensuite) montre :

- **Prêts** : les chantiers non commencés dont chaque dépendance est livrée dans leur branche de base.
- **Bloqués** : les autres chantiers non commencés, avec, pour chaque dépendance non livrée, sa cause.
- **Travaux en cours** : le nombre de chantiers commencés et la limite du projet, quand elle est déclarée ; « limite atteinte » quand le nombre l'atteint.

Exemple de sortie texte (forme indicative, colonnes alignées comme `atelier list`) :

```
Travaux en cours : 3 / 3 (limite atteinte)

Prêts
FEAT-86  FEAT  Chantiers prêts et bloqués dans atelier list  brouillon    parent EPIC-73
FIX-90   FIX   …                                             brouillon

Bloqués
FEAT-87  FEAT  Contrat et page locale                         brouillon    parent EPIC-73
  FEAT-86 : pas livrée (statut : draft)
TEC-91   TEC   …                                              à planifier
  FEAT-80 : livrée mais pas dans la branche de base (done sur feat/FEAT-80-x)
  FIX-12 : abandonnée
  TEC-99 : introuvable
```

Définitions (cadre de l'EPIC-73) :

- **Non commencé** : étape « brouillon » ou « à planifier » de la version que montre `atelier list`, EPIC exclus. **Commencé** : signé et pas clos (`done` ou `abandoned`) dans cette même version, EPIC exclus. Un FEAT ou un REF signé « à planifier » est les deux : compté dans la limite et montré parmi les prêts ou les bloqués.
- **Branche de référence** : la branche par défaut telle que la résout `defaultBaseRef` ; dans un compagnon, sa branche unique. Quand c'est la branche courante, elle se lit dans l'arbre commité de `HEAD`, pas sur le disque.
- **Branche de base d'un chantier** : la branche d'intégration de l'EPIC à branche d'intégration le plus proche en remontant ses parents (`workItemBase`), choisie entre sa ref locale et sa ref distante comme le fait déjà `integrationRefChoice` ; sinon la branche de référence. Dans un compagnon, toujours sa branche unique.
- **Livrée** : statut `done` dans l'arbre de la branche de base du chantier candidat (dans un compagnon, `done` veut dire clos par atelier, ADR 0017).
- **Causes de blocage**, par dépendance non livrée, dans cet ordre : `abandoned` (statut `abandoned` dans la version que montre `atelier list`) ; `not-in-base` (`done` dans au moins une version connue, avec les branches où elle l'est) ; `not-done` (avec le statut de la version que montre `atelier list`) ; `not-found` (inconnue de l'index). Pour un chantier dont la branche de base est une branche d'intégration divergée de son remote ou introuvable : une seule cause, `base-unavailable`, avec la branche, sans juger ses dépendances.

Configuration, dans `.claude/atelier.json`, toutes deux facultatives :

- `wipLimit` : entier strictement positif.
- `epicPriority` : liste ordonnée d'identifiants d'EPIC, le plus prioritaire d'abord.

Une valeur invalide est ignorée et signalée par un message clair sur la sortie d'erreur ; la commande sort quand même en code 0 (décision de l'EPIC-73 du 2026-12-07). Un EPIC inconnu de `epicPriority` est signalé et le reste de l'ordre s'applique.

Tri de chaque liste : rang, dans `epicPriority`, du premier EPIC ancêtre (en remontant `rel_parent`) qui y figure ; puis numéro d'identifiant ; puis identifiant (ordre alphabétique) à numéro égal. Les chantiers sans EPIC listé viennent après, par numéro.

`--ready` ne se combine qu'avec `--json` : avec un mot de recherche, `--status`, `--type`, `--parent`, `--all` ou `--sort`, la commande refuse par un message clair et sort en code 1. Sans `--ready`, `atelier list` garde exactement sa sortie actuelle.

Le JSON de `--ready` a déjà la forme de la future section `ready` du modèle de `atelier overview --json` (EPIC-73, AC-17) : des données et des codes, aucun texte affiché.

Hors périmètre :

- La page HTML, `atelier overview` et le type TypeScript du modèle (lot 2 de l'EPIC-73).
- `atelier list --problems` et l'avertissement actuel de `list` sur les dossiers multiples (lot 4).
- Choisir entre deux chantiers prêts : la commande trie, l'humain décide.
- Lire les dépendances dans le plan d'un EPIC : seules comptent celles de `rel_depends_on`.
- Une limite de travaux en cours par personne.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **Projection de l'index sur une ref** : `lib/relations.mjs` ; la version de chaque chantier devient celle de la ref, pour que `statusHere`, `describeRelation`, `followUpCiters`, `relationCloseProblems`, `openFollowUps` s'appliquent sans nouvelle règle (lots 3 et 6). `relations.mjs` fait ~285 lignes : scinder (`relations-<sous-domaine>.mjs`) si l'ajout dépasse 400.
- L'index (`workItemIndex`, `lib/cli/relations.mjs`) lit déjà toutes les refs locales et distantes, sauf la branche courante (lue sur le disque) : la projection sur une ref déjà indexée ne coûte aucun appel git ; seul l'arbre commité de `HEAD`, quand la branche de référence ou une branche d'intégration est la branche courante, demande une lecture de plus.
- Calcul des prêts, bloqués, limite et tri : nouveau module pur (`lib/ready.mjs`), entrées / sorties dans `lib/cli/list.mjs` (ou `lib/cli/ready.mjs`) ; réutilise `shownVersions`, `workItemSteps`, `workItemBase`, `integrationRefChoice`, `defaultBaseRef`.
- Arguments : `parseListArguments` (`lib/list.mjs`) accepte `--ready` et refuse les combinaisons interdites.
- Configuration : `wipLimit` et `epicPriority` lues de la configuration chargée par `requireConfig` ; validation pure, sans valeur par défaut dans `DEFAULT_CONFIG`.
- Skill `plugins/atelier/skills/list/SKILL.md` ; site : `site/reference/commandes.md`, `site/reference/configuration.md`.
- ADR qui précise l'ADR 0001 dans `docs/decisions/`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné des chantiers à l'étape « brouillon » ou « à planifier » de `atelier list`, sans dépendance ou dont chaque dépendance de `rel_depends_on` est `done` dans l'arbre de leur branche de base, et d'autres chantiers commencés, clos ou de type EPIC, quand l'utilisateur lance `atelier list --ready`, alors les premiers, et eux seuls, sont listés parmi les prêts. Un FEAT signé sans plan (« à planifier ») y figure.
- [ ] AC-2 : Étant donné un chantier non commencé dont des dépendances ne sont pas livrées dans sa branche de base, quand l'utilisateur lance `atelier list --ready`, alors il est listé parmi les bloqués, avec, pour chaque dépendance non livrée et pour elle seule, sa cause : abandonnée (`abandoned` dans la version que montre `atelier list`) ; livrée mais pas dans la branche de base, avec les branches où elle est `done` (`done` dans une version connue, pas dans la branche de base) ; pas livrée, avec le statut de la version que montre `atelier list` ; introuvable (inconnue de l'index). Une dépendance qui relève de plusieurs causes prend la première dans cet ordre.
- [ ] AC-3 : Étant donné un chantier dont un EPIC ancêtre a une branche d'intégration, et une dépendance `done` dans cette branche d'intégration mais pas dans la branche de référence (ou l'inverse), quand l'utilisateur lance `atelier list --ready`, alors la dépendance est jugée dans l'arbre de la branche d'intégration (la plus avancée entre ref locale et ref distante) : livrée dans le premier cas, « pas dans la branche de base » dans le second. Si cette branche d'intégration a divergé de son remote ou n'existe pas, le chantier est listé parmi les bloqués avec la seule cause « base indisponible » et le nom de la branche, ses dépendances non jugées.
- [ ] AC-4 : Étant donné que la branche de référence est la branche courante et qu'une dépendance y est passée à `done` sur le disque sans être commitée, quand l'utilisateur lance `atelier list --ready`, alors la dépendance n'est pas livrée : la branche de référence se lit dans l'arbre commité de `HEAD`.
- [ ] AC-5 : Étant donné un dépôt dont la branche de référence est introuvable (ni `origin/HEAD`, ni `origin/main`, ni `origin/master`, ni `main`, ni `master`), quand l'utilisateur lance `atelier list --ready`, alors un message clair le dit sur la sortie d'erreur, aucun chantier jugé sur la branche de référence n'est listé ni prêt ni bloqué, la commande sort en code 0, et le JSON le dit par le code `no-reference-branch`.
- [ ] AC-6 : Étant donné `wipLimit` déclaré dans `.claude/atelier.json`, quand l'utilisateur lance `atelier list --ready`, alors la sortie donne le nombre de chantiers commencés (signés, pas clos, EPIC exclus, dans la version que montre `atelier list` ; un chantier `done` sur sa branche non fusionnée n'est plus compté) et la limite, et signale « limite atteinte » quand le nombre est supérieur ou égal à la limite. Sans `wipLimit`, la sortie texte ne dit rien de la limite.
- [ ] AC-7 : Étant donné `wipLimit` qui n'est pas un entier strictement positif (`0`, `-1`, `2.5`, `"3"`, `true`, `null`), quand l'utilisateur lance `atelier list --ready`, alors un message clair nommant la clé et la valeur est écrit sur la sortie d'erreur, la limite est ignorée comme si elle n'était pas déclarée, la commande sort en code 0 et le JSON porte l'avertissement `invalid-wip-limit`.
- [ ] AC-8 : Étant donné `epicPriority` déclaré, quand l'utilisateur lance `atelier list --ready`, alors prêts et bloqués sont triés chacun par rang, dans `epicPriority`, du premier EPIC ancêtre (en remontant `rel_parent`) qui y figure, puis par numéro (FIX-8 avant FEAT-74), puis par identifiant à numéro égal ; les chantiers sans EPIC listé viennent après, par numéro. Sans `epicPriority`, tous sont triés par numéro.
- [ ] AC-9 : Étant donné `epicPriority` qui nomme un identifiant inconnu de l'index ou qui n'est pas un EPIC, quand l'utilisateur lance `atelier list --ready`, alors un message clair le nomme sur la sortie d'erreur, le reste de l'ordre s'applique, la commande sort en code 0 et le JSON porte l'avertissement `unknown-epic` avec l'identifiant. Si `epicPriority` n'est pas une liste de chaînes, il est ignoré, signalé de même, avertissement `invalid-epic-priority`.
- [ ] AC-10 : Étant donné `atelier list --ready` accompagné d'un mot de recherche, de `--status`, `--type`, `--parent`, `--all` ou `--sort`, quand la commande est lancée, alors elle refuse par un message qui nomme l'option ou le mot en cause et sort en code 1 ; `--ready --json` est accepté. Sans `--ready`, la sortie texte et JSON de `atelier list` est inchangée (tests existants verts sans modification).
- [ ] AC-11 : Étant donné `atelier list --ready --json`, quand la commande est lancée, alors la sortie est un objet avec `ready` et `blocked` (chantiers avec identifiant, type, titre, statut, code d'étape, parent, emplacement ; pour un bloqué, la liste de ses causes : identifiant de la dépendance, code de cause parmi `abandoned`, `not-in-base`, `not-done`, `not-found`, `base-unavailable`, statut et branches quand ils s'appliquent), `wip` (`limit`, `count`, `reached`), `warnings` (codes et valeurs, vide sans avertissement) et, quand la branche de référence est introuvable, `unavailable: "no-reference-branch"` ; aucune phrase affichée n'y figure (ni `stepLabel`, ni message), les titres des chantiers exceptés.
- [ ] AC-12 : Étant donné aucun chantier non commencé, quand l'utilisateur lance `atelier list --ready`, alors la sortie texte le dit en une ligne (et la ligne de la limite si elle est déclarée), et le JSON a `ready` et `blocked` vides.
- [ ] AC-13 : Étant donné un projet suivi par un dépôt compagnon, quand l'utilisateur lance `atelier list --ready`, alors les chantiers sont lus dans le compagnon et toutes les dépendances sont jugées dans l'arbre commité de sa branche unique, sans branche d'intégration, et rien n'est écrit dans le dépôt du projet ni dans le compagnon.
- [ ] AC-14 : Étant donné l'index des chantiers et une ref qu'il connaît, quand on le projette sur cette ref, alors chaque chantier présent dans l'arbre de la ref a pour statut dans l'arbre courant (`statusHere`) son statut dans cette ref, un chantier absent de la ref y est absent (statut `null`, branches où il vit conservées), et les liens restent l'union de toutes les versions (ADR 0001) ; `describeRelation` et `relationCloseProblems` appliqués à l'index projeté jugent dans cette ref sans autre changement.
- [ ] AC-15 : Étant donné `/atelier:list` et une demande comme « quoi prendre ensuite », « les chantiers prêts » ou « ce qui est bloqué », quand la skill traduit la demande, alors elle lance `atelier list --ready` et relaie les avertissements de la sortie d'erreur ; la page Référence > Commandes du site documente `--ready` et ses causes, la page Configuration `wipLimit` et `epicPriority`. Vérifié par revue.
- [ ] AC-16 : Étant donné l'ADR 0001 (statut jugé dans l'arbre courant), quand ce chantier est livré, alors un ADR accepté le précise pour la vue d'ensemble : statut jugé dans la branche de base ou de référence et non dans l'arbre courant, arbre commité de `HEAD` quand c'est la branche courante, coût de l'AC-12 de l'EPIC-73 borné aux refs nommées par un chantier `done`. Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, commande locale en lecture seule sur un dépôt que l'utilisateur lit déjà ; elle n'écrit rien.
- Performance : nombre d'appels git indépendant du nombre de branches et de chantiers (ADR 0001) : l'index existant, plus au plus une lecture de l'arbre commité de `HEAD` et les quelques appels de `integrationRefChoice` par branche d'intégration utilisée ; vérifié par revue du code.
- Accessibilité : sortie texte lisible sans couleur, causes en mots ; JSON pour les autres outils.
- Données personnelles : N/A, aucune donnée nouvelle : identifiants, titres, statuts et branches déjà lus par `atelier list`.
- Compatibilité : Node ≥ 22, Linux et Windows (CI), projet simple et compagnon ; sans `--ready`, `atelier list` inchangé.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts de fixture avec : branche par défaut seule (avec et sans remote), branche d'intégration d'EPIC (locale en avance, distante en avance, divergée, absente), dépendance `done` sur sa seule branche, dépendance abandonnée, dépendance inconnue, FEAT signé sans plan, EPIC imbriqués pour le tri, configuration avec `wipLimit` et `epicPriority` valides et invalides, compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
