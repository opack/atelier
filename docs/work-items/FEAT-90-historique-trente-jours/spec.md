---
id: FEAT-90
type: FEAT
title: Historique des chantiers sur 30 jours
status: draft
tdd: yes
supervision: full
branch: feat/FEAT-90-historique-trente-jours
created_at: 2026-12-07
signed_by:
signed_at:
rel_parent: EPIC-73
rel_depends_on: FEAT-87, FEAT-100
---

# FEAT-90 Historique des chantiers sur 30 jours

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 5 de l'EPIC-73 (vue d'ensemble des chantiers), voir son `plan.md` et son `decisions.md`. AC de l'EPIC couverts : AC-3, AC-14 (commits `Atelier-Bypass:`), AC-6 (aucune adresse git), AC-16 (pour cette fonction).

La vue d'ensemble dit où en sont les chantiers, pas ce qui s'est passé. Pour savoir ce qui a été signé, validé ou fusionné récemment, il faut parcourir `git log` branche par branche, et rien n'y distingue une décision humaine d'un commit ordinaire : l'auteur git ne le dit pas. Un commit passé hors process (`Atelier-Bypass:`) ne se voit que si on le cherche. Sans ce chantier, ces écarts restent invisibles après coup.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

La vue d'ensemble (`atelier overview`) gagne une section « Historique » : clé `history` du modèle, et section de la page. Elle montre les actions des 30 derniers jours, par chantier.

1. **Fenêtre.** Les 30 × 24 heures qui précèdent `generatedAt`, appliquées à la date de commit (committer), jamais à la date d'auteur ni à celle des documents. La page affiche les bornes. Elles ne bougent pas à l'affichage : la page est un instantané.
2. **Commits lus.** Ceux que portent les branches locales, les branches distantes connues et `HEAD`, chacun une seule fois (par son hash). Le stash et les autres refs ne sont pas lus. Aucune récupération du remote.
3. **Décisions humaines**, reconnues par les documents, jamais par l'auteur git :
   - *signature* : premier commit où la spec du chantier est signée, c'est-à-dire porte `signed_by` et `signed_at` avec un statut `signed` ou `done` ; montrée avec `signed_by`, datée par `signed_at` ;
   - *verdict* : premier commit où la ligne « Verdict » du bilan est remplie ; montré avec son texte, daté par la ligne « Date » du bilan ;
   - *fusion* : premier commit de la branche de référence, en suivant le premier parent, où le chantier est `done` ; datée par ce commit. Dans un compagnon, cette décision est une *clôture*, pas une fusion (ADR 0017).

   « Premier » se juge sur tout l'historique connu, par date de commit, avant d'appliquer la fenêtre : une décision ancienne recopiée hier par un rebase, un cherry-pick ou un squash n'apparaît pas si son premier commit, encore présent, est hors fenêtre. Chaque décision est montrée une seule fois par chantier et par nature. Un même commit peut porter plusieurs décisions (squash). Une date de document absente ou illisible est remplacée par celle du commit, et signalée comme telle dans le modèle.
4. **Autres commits.** Rattachés à un chantier par l'identifiant que porte leur sujet selon `commitFormat` ; dans un compagnon, les commits du compagnon suivent le format par défaut d'atelier (ADR 0022). Un commit déjà montré comme décision ou comme débrayage n'est pas répété. Les commits qu'aucune convention ne rattache sont comptés, pas listés ni devinés : « N commits non rattachés ». Sans convention qui porte l'identifiant, seuls les décisions, les débrayages et ce nombre sont montrés.
5. **Débrayages.** Tout commit de la fenêtre qui porte le trailer `Atelier-Bypass:`, avec sa raison, sa date, son auteur et son chantier : identifiant du sujet, sinon chantier dont le `branch:` nomme une branche qui contient ce commit alors que la branche de référence ne le contient pas (tous, s'ils sont plusieurs), sinon « sans chantier ».

Dans la page, un bloc par chantier, le plus récemment actif d'abord : décisions et débrayages visibles, autres commits repliés avec leur nombre (`<details>`, sans JavaScript). Un bloc « Sans chantier » vient en dernier. Aucun commit n'est attribué à Claude ou à un humain.

**Historique incomplet.** Dans un clone superficiel (cas par défaut des sessions cloud), les commits antérieurs à la limite manquent, et un commit de la limite ne prouve pas qu'une décision y a été prise : elle n'est pas montrée, et la section dit que l'historique est incomplet.

Hors périmètre :
- Régler la durée de la fenêtre.
- L'historique dans `atelier list` ou toute autre commande.
- L'abandon d'un chantier et l'acceptation d'un ADR comme décisions humaines : l'AC-3 de l'EPIC n'en nomme que trois.
- Les débrayages actifs (livrés par FEAT-89) et les refs supprimables (FEAT-91).
- Les liens vers les commits sur l'hébergeur (à reprendre avec la publication, FEAT-93).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Logique pure dans `lib/history.mjs` (fenêtre, rattachement, décisions, débrayages), lectures dans `lib/cli/history.mjs` (ADR 0026). Une ligne d'assemblage dans `lib/overview.mjs`.
- La fusion réutilise `mergeCommits` (`lib/cli/merge-commit.mjs`, FEAT-100), qui écarte déjà la limite d'un clone superficiel ; `parseHistory` relit la sortie de `git log --raw`. Ne pas écrire de seconde recherche.
- Rattachement par `subjectIdentifier` et `resolveTemplate` (`lib/conventions.mjs`), jamais un motif en dur.
- L'appartenance d'un commit à une branche se calcule en mémoire sur le graphe des parents lu une fois, pas par un appel git par branche.
- `lib/overview-page.mjs` a 386 lignes : le rendu va dans `lib/overview-page-history.mjs`, comme `overview-page-problems.mjs`.
- Type dans `types/overview.d.ts` ; `schemaVersion` reste 1 (ADR 0024, ajout de section).
- Termes du bilan (« Verdict », « Date ») lus par `VOCABULARY` ; le trailer `Atelier-Bypass` n'existe aujourd'hui qu'en dur dans un message de `lib/cli/write-guard.mjs` : une seule constante pour les deux.
- Skill `/atelier:overview` et site (Référence > Commandes, Limites pour le clone superficiel) dans la même PR.
- FEAT-53/F3 (ouverte) : le trailer cite atelier dans les commits du client en compagnon. S'il y change de forme, la lecture suivra ; ce chantier ne le traite pas.
- ADR à respecter : 0009, 0017, 0022, 0024, 0026, 0028, 0041.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Signature et squash : l'AC-3 de l'EPIC la définit comme « le commit où l'en-tête passe à `signed` ». Après une fusion par squash et la suppression de la branche, ce commit n'existe plus : la spec apparaît directement à `done` (vérifié sur `26da716`, FEAT-89). À la lettre, presque aucune signature d'un chantier livré ne serait montrée sur ce dépôt. La spec retient donc `signed` ou `done` avec `signed_by` et `signed_at`. À confirmer à la signature, et à reporter par un amendement de l'AC-3 de l'EPIC.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

Contrat et fenêtre
- [ ] AC-1 : Étant donné un dépôt, quand on lance `atelier overview --json`, alors le modèle a une clé `history`, déclarée dans `types/overview.d.ts`, avec les bornes de la fenêtre, les chantiers (décisions, débrayages, autres commits), les débrayages sans chantier, le nombre de commits non rattachés et un indicateur d'historique incomplet ; elle ne contient ni texte d'affichage ni chemin absolu, et `schemaVersion` vaut 1.
- [ ] AC-2 : Étant donné un commit daté (committer) de 30 jours moins une seconde avant `generatedAt` et un autre de 30 jours plus une seconde, quand le modèle est calculé, alors seul le premier y figure, quelle que soit leur date d'auteur.
- [ ] AC-3 : Étant donné un commit présent sur une branche locale, sur sa branche distante et sur une autre branche, quand le modèle est calculé, alors il y figure une seule fois ; un commit qui n'est que dans le stash n'y figure pas.

Décisions humaines
- [ ] AC-4 : Étant donné une spec qui passe à `signed` dans un commit de la fenêtre, quand le modèle est calculé, alors une signature est montrée avec ce commit, `signed_by`, et la date `signed_at`.
- [ ] AC-5 : Étant donné un chantier fusionné par squash dont la branche est supprimée, quand le modèle est calculé, alors le commit de squash porte la signature (datée par `signed_at`), le verdict (daté par la ligne « Date ») et la fusion (datée par le commit), et n'est pas répété parmi les autres commits.
- [ ] AC-6 : Étant donné un bilan dont la ligne « Verdict » est vide puis remplie, quand le modèle est calculé, alors le verdict est montré au commit qui la remplit, pas à celui qui crée le bilan.
- [ ] AC-7 : Étant donné un chantier fusionné par commit de fusion, par squash ou par rebase, quand le modèle est calculé, alors une seule fusion est montrée, au premier commit de la branche de référence, en suivant le premier parent, où il est `done` ; un chantier `done` sur sa seule branche n'a pas de fusion.
- [ ] AC-8 : Étant donné deux commits qui portent la même signature (rebase ou cherry-pick), quand le modèle est calculé, alors seul le plus ancien par date de commit est retenu ; s'il est hors fenêtre et l'autre dedans, aucune signature n'est montrée.
- [ ] AC-9 : Étant donné un `signed_at` ou une ligne « Date » absent ou illisible, quand le modèle est calculé, alors la décision est montrée à la date de son commit, et le modèle indique que la date vient du commit.

Autres commits et débrayages
- [ ] AC-10 : Étant donné un `commitFormat` personnalisé qui porte `<ID>`, quand le modèle est calculé, alors les commits dont le sujet le suit sont rattachés à leur chantier, avec hash, date, nom d'auteur et sujet ; les autres comptent dans les non rattachés. Avec un `commitFormat` sans `<ID>` ou `null`, aucun commit n'est rattaché par son sujet, et les décisions restent montrées.
- [ ] AC-11 : Étant donné un commit de la fenêtre avec `Atelier-Bypass: <raison>`, quand le modèle est calculé, alors il est montré avec sa raison, sa date, son auteur et son chantier : identifiant du sujet, sinon chantiers dont le `branch:` nomme une branche qui le contient sans que la branche de référence le contienne, sinon « sans chantier ». Le texte « Atelier-Bypass » dans le corps du message, hors trailer, n'est pas un débrayage.
- [ ] AC-12 : Étant donné des auteurs git avec adresse, quand on génère le modèle et la page, alors aucune adresse d'auteur ou de committer n'y figure ; un nom d'auteur qui est lui-même une adresse est réduit à sa partie avant « @ ».

Cas limites
- [ ] AC-13 : Étant donné un clone superficiel, quand le modèle est calculé, alors l'historique est indiqué incomplet, dans le modèle et dans la page, et aucune décision n'est montrée au commit de la limite.
- [ ] AC-14 : Étant donné une branche de référence inconnue, quand le modèle est calculé, alors les signatures, verdicts, débrayages et commits sont montrés, et les fusions sont indiquées « non disponible », jamais absentes en silence.
- [ ] AC-15 : Étant donné un projet suivi par un compagnon, quand le modèle est calculé, alors signatures, verdicts et clôtures viennent du compagnon, les commits viennent des deux dépôts, les débrayages du dépôt du projet, et la nature est « clôture », jamais « fusion ».

Page
- [ ] AC-16 : Étant donné un modèle fourni, quand la page est générée sans dépôt git, alors la section « Historique » affiche la fenêtre, un bloc par chantier du plus récemment actif au plus ancien, décisions et débrayages visibles, autres commits repliés avec leur nombre, le bloc « Sans chantier » en dernier et le nombre de commits non rattachés (omis s'il est nul) ; sans aucune action, elle le dit.
- [ ] AC-17 : Étant donné un sujet, un auteur, un verdict ou une raison qui contient `</script>`, `"`, `&` ou U+2028, quand la page est générée, alors le texte est échappé et rien n'est exécuté.
- [ ] AC-18 : Étant donné un dépôt où l'on double le nombre de branches, de chantiers et de commits, quand on lance `atelier overview --json`, alors le nombre d'appels git dus à l'historique ne change pas.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : lecture seule du dépôt local, sans réseau ; tout texte issu de git ou des documents est échappé (AC-17), car il vient de branches poussées par n'importe qui.
- Performance : nombre d'appels git constant (AC-18, ADR 0041) ; volume réaliste : environ 250 commits et 100 chantiers sur 30 jours (ce dépôt).
- Accessibilité : titres et listes HTML, replis par `<details>` natif, utilisables au clavier et au lecteur d'écran ; la nature d'une décision est écrite, jamais portée par la seule couleur.
- Données personnelles : noms d'auteur et de signataire, sans adresse issue de git (AC-12). Les textes des documents et des commits figurent tels qu'écrits.
- Compatibilité : ajout d'une section au contrat, `schemaVersion` inchangé ; Node ≥ 22, sans dépendance ; Linux et Windows.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts git construits par les tests : fusion par commit de fusion, squash et rebase ; signature recopiée par cherry-pick ; clone superficiel ; compagnon ; `commitFormat` personnalisé et `null`. Les dates de commit sont fixées (`GIT_COMMITTER_DATE`).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
