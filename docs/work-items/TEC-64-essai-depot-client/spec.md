---
id: TEC-64
type: TEC
title: Essai d'atelier sur un dépôt client
status: done
tdd: yes             # yes | no : décision humaine, obligatoire avant signature
supervision: full     # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: tec/TEC-64-essai-depot-client
created_at: 2026-12-03
signed_by: Opack
signed_at: 2026-12-09
rel_parent: EPIC-14
rel_depends_on: FEAT-52
rel_origin: TEC-1/F1, FIX-18/F1, FEAT-21/F2, FEAT-52/F1, FEAT-52/F5, FEAT-53/F4
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: 16f4ed5f3c78b9e91cc815e202d8788a59da39f9
last_slice: 6
tests_reviewed_at: 
overfit_checked_at: 
reviewed_commit: 7c3946ec55d01de35fe06222c75e89edf5191cf9
done_at: 2026-12-16
---

# TEC-64 Essai d'atelier sur un dépôt client

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Premier usage réel d'atelier en mode compagnon, sur Envo (`opack/envo`), en menant un vrai bug d'Envo de bout en bout (les échéances mensuelles des défis qui débordent sur les mois courts, n° 444 de la page Notion « Fonctionnalités », version 1.23), sans aucune trace d'atelier dans le dépôt d'Envo. Avant l'essai, deux écarts sont corrigés : la garde refuse l'écriture du registre des compagnons dans tous les modes (FEAT-52/F1), et en compagnon les tests du projet ne portent plus l'étiquette `[<ID> AC-x]` (FEAT-53/F4). Les frictions de l'essai sont corrigées ici quand elles bloquent, sinon elles deviennent des suites. L'ADR 0011 est remplacé, puisque atelier sert désormais un projet réel.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Le mode compagnon (FEAT-52) n'a jamais servi sur un vrai dépôt : ses tests couvrent des dépôts jetables, pas une session Claude Code sur un projet réel avec son outillage (Nuxt, Capacitor, Cloud Functions, remote GitHub), sous Windows. envo-admin, prévu au départ (TEC-1/F1), est mené en mode intégré : il ne dit rien du compagnon. Envo a des bugs réels à corriger : c'est la mission qui éprouve le parcours.

Sans la correction de la garde, un agent qui travaille dans un projet atelier (ce dépôt compris) peut vider `companions.json`, et atelier devient muet sur Envo sans aucun signal. Sans la correction de FEAT-53/F4, le bug n° 444, mené en TDD, pousserait dans Envo des tests nommés `[FIX-n AC-x]`, contre l'ADR 0021.

Envo devient le premier projet réel d'atelier : la condition de l'ADR 0011 (« tant qu'atelier ne sert à aucun projet réel ») devient fausse, et l'ADR prévoit son propre réexamen à ce moment-là (FEAT-52/F5).

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- Garde d'écriture (`lib/write-guard.mjs`, `lib/cli/write-guard.mjs`) : le registre des compagnons est protégé partout où la garde tourne (projet atelier, dépôt où atelier est muet, session hors de tout dépôt git), plus seulement en session compagnon (ADR 0020), y compris sa création et une casse différente là où le système l'ignore ; le motif propre au registre ne propose pas le débrayage.
- Étiquettes des tests en compagnon : les consignes des skills `write-tests` et `build` et des agents `implementer`, `reviewer` et `test-reviewer` ne demandent plus `[<ID> AC-x]` dans le nom des tests du projet en compagnon, ni ne jugent un critère non couvert faute d'étiquette. Le lien test ↔ critère s'écrit dans le `plan.md` du chantier, côté compagnon : une ligne par critère, dans la section de la tranche (fichier › nom du test).
- Site : toute mention du registre modifiable hors session compagnon (`site/projet/compagnon.md`, `site/reference/configuration.md`) et l'écart connu des étiquettes de tests (`site/projet/compagnon.md`, section « done ») sont mis à jour ; les pages qui présentent l'étiquette comme universelle (`site/cycle/tests.md`, `site/cycle/implementation.md`, `site/reference/glossaire.md`, `site/reference/nomenclature.md`, `site/fondations/chantier.md`) disent l'exception du compagnon.
- Version du plugin pour l'essai : l'essai tourne avec `claude --plugin-dir <copie locale de la branche tec/TEC-64-essai-depot-client>/plugins/atelier`, et `/reload-plugins` après chaque correction ; la version effective (commit de la branche) est notée en tête du journal. La vérification du scope utilisateur par `/atelier:init` signale alors à tort le plugin comme absent (limite connue) : à noter, pas à corriger.
- Essai sur Envo, sur la machine de Didier (le compagnon n'est pas retrouvé en session cloud), Envo propre au départ (`git status` vide) : `/atelier:init` en compagnon, puis le bug n° 444 d'Envo (un mois après le 31 janvier donne le 3 mars ; déjà reproduit par deux tests `it.fails`, côté client et côté Cloud Functions), mené de `/atelier:new` à `/atelier:close` dans le compagnon, sans débrayage. Une friction bloquante devient une tranche de correction de TEC-64, insérée par reconception du plan (`/atelier:plan`) et revue avant que l'essai reprenne.
- Compagnon : `C:\data\YED\projects\envo-atelier`, à côté d'Envo, avec pour remote le dépôt privé `opack/envo-atelier`.
- Journal de l'essai dans le `decisions.md` de TEC-64 : chaque friction, avec son traitement (corrigée dans TEC-64, ou suite Fn du bilan). `opack/atelier` est public : le journal ne recopie ni code ni détail privé d'Envo.
- ADR proposé qui remplace l'ADR 0011 (`Remplace : 0011`), et la ligne correspondante des Conventions de `CLAUDE.md`.
- Tranche sans livrable de code : une tranche que `plan.md` déclare comme telle (forme de la déclaration choisie au plan) passe `set-reviewed` sans être jugée vide, pourvu qu'un fichier du dossier du chantier autre que `spec.md` et `review.md` ait été commité depuis son début ; une tranche non déclarée reste soumise à la règle de FIX-48 ; `atelier status` propose la revue dans une tranche déclarée qui a son document. En compagnon, la déclaration est ignorée (les documents vivent dans un autre historique que `slice_base`) : limite dite sur le site, suite du bilan. Le site (`site/cycle/revue.md`, `site/reference/commandes.md`, page du plan) le dit.
- Suites reprises : FEAT-52/F1 et FEAT-53/F4 faites ici ; FIX-18/F1 faite pour le compagnon seulement, une nouvelle suite reprend le mode intégré (un projet intégré chez un client, comme envo-admin, compte encore les identifiants étrangers) ; FEAT-21/F2 écartée (le pointeur est livré par FEAT-46) ; FEAT-52/F5 fermée par l'ADR qui remplace 0011 ; TEC-1/F1 faite par l'essai.
- Hors périmètre : le contenu du bug d'Envo lui-même (il est jugé dans son chantier du compagnon) ; le trailer `Atelier-Bypass:` du débrayage (FEAT-53/F3), évité en menant l'essai sans débrayage, qui reste une suite ; envo-admin, qui reste en mode intégré  ; les lots 4 à 6 d'EPIC-14.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Un agent qui doit légitimement modifier `companions.json` (retirer une entrée) ne le peut plus, dans aucun mode : l'utilisateur le fait à la main, ou passe par `/atelier:init` et `atelier companion register`, comme le site le dit déjà.
- En compagnon, les tests du projet ne citent plus le critère qu'ils couvrent : le lien se lit dans les documents du compagnon.
- Envo reçoit une branche, des commits et une PR pour le bug, aux conventions d'Envo, sans rien d'atelier (ADR 0021).
- Avec le remplacement de l'ADR 0011, les chantiers suivants qui changent un format lu par le code (registre, configuration du compagnon, en-têtes des documents) devront suivre la nouvelle règle.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
AC-1, AC-2, AC-9 et AC-11 se vérifient par des tests ; AC-3 et AC-10 à la revue ; AC-4 à AC-8 sont constatés pendant l'essai, preuve à l'appui dans le journal de `decisions.md`, et vérifiés hors test.

- AC-1 : Étant donné un projet atelier, quand l'agent crée, écrit ou modifie `companions.json` (y compris par un chemin écrit autrement, ou avec une casse différente là où le système de fichiers l'ignore, qui mène au même fichier), alors la garde refuse avec un motif qui nomme le registre, renvoie à `/atelier:init` ou à une modification à la main par l'utilisateur, et ne propose pas le débrayage.
- AC-2 : Étant donné un dépôt git où atelier est muet (ni configuration, ni compagnon enregistré), ou une session hors de tout dépôt git, quand l'agent crée, écrit ou modifie `companions.json` dans les mêmes conditions qu'AC-1, alors la garde refuse avec le même motif, et toute autre écriture y reste libre.
- AC-3 : Étant donné le site, alors aucune page ne dit le registre modifiable hors session compagnon, la section « done » de `site/projet/compagnon.md` ne cite plus l'étiquette des tests comme écart connu, et aucune page ne présente l'étiquette comme exigée en compagnon.
- AC-4 : Étant donné Envo propre (`git status` vide), après `/atelier:init` en compagnon, alors `atelier status --json` rend `mode: companion` avec le compagnon comme `atelierRoot`, et `git status` d'Envo est vide.
- AC-5 : Étant donné le bug n° 444 d'Envo mené dans le compagnon jusqu'à `done` (spec signée, tests, build, revue, bilan) sans débrayage, alors ni la branche, ni les commits (sujets, corps, trailers), ni les noms et contenus des tests, ni la PR d'Envo ne citent atelier, le compagnon ou l'identifiant du chantier, sauf ce que portent les conventions déclarées pour Envo.
- AC-6 : Étant donné le compagnon d'Envo et une branche locale `feature/JIRA-9999` créée au besoin dans Envo, quand on lance `atelier next-id FIX`, alors le compteur ne suit que le compagnon.
- AC-7 : Étant donné la fin de l'essai, alors le journal de `decisions.md` commence par la version du plugin utilisée, et chaque friction rencontrée y a une entrée datée avec son traitement ; chaque friction non corrigée est une suite Fn du bilan.
- AC-8 : Étant donné l'ADR 0011, alors un ADR proposé portant `Remplace : 0011` tranche la règle de rétrocompatibilité maintenant qu'atelier sert un projet réel (formats du registre, de la configuration du compagnon, de `reviewed_companion_commit` et des documents de chantier), il est accepté par l'utilisateur avant la clôture, et la ligne correspondante des Conventions de `CLAUDE.md` le reflète.
- AC-9 : Étant donné un chantier en compagnon, quand on lit les consignes de `write-tests`, `build` et des agents `implementer`, `reviewer` et `test-reviewer`, alors aucune ne demande l'étiquette `[<ID> AC-x]` dans le nom d'un test du projet en compagnon, aucune ne juge un critère non couvert faute d'étiquette, et le lien test ↔ critère est demandé dans le `plan.md` du chantier ; dans un projet atelier, l'étiquette reste demandée.
- AC-11 : Étant donné un projet atelier (hors compagnon) et une tranche que `plan.md` déclare sans livrable de code, quand rien n'a été commité hors du dossier du chantier depuis le début de la tranche, alors `atelier set-reviewed` ne la refuse pas comme vide si un fichier du dossier du chantier autre que `spec.md` et `review.md` a été commité depuis ce début dans un commit qui ne touche ni `spec.md` ni `review.md` (le commit de revue de la tranche précédente, postérieur à ce début, ne compte donc pas), et la refuse sinon ; `atelier status` propose alors la revue plutôt que le build ; une tranche non déclarée garde le refus actuel ; le site décrit la déclaration et la règle, et sa limite en compagnon.
- AC-10 : Étant donné le bilan de TEC-64, alors FEAT-52/F1, FEAT-53/F4 et TEC-1/F1 y sont fermées comme faites, FIX-18/F1 comme faite pour le compagnon avec une nouvelle suite pour le mode intégré, FEAT-21/F2 comme écartée (pointeur livré par FEAT-46), FEAT-52/F5 comme faite par l'ADR d'AC-8.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Retirer l'entrée d'Envo de `companions.json` et les lignes ajoutées par `init` dans `info/exclude` et `.claude/settings.local.json` d'Envo : atelier redevient muet sur Envo, dont l'historique n'a rien reçu d'atelier. Les corrections du plugin se retirent par un revert.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-09 : registre protégé partout où la garde tourne, même hors dépôt git ; agents `reviewer` et `test-reviewer` ajoutés à AC-9 ; lien test ↔ critère en compagnon écrit dans le plan du chantier ; pages du site qui présentent l'étiquette ajoutées ; tranches de correction insérées pendant l'essai, trous révélés par la conception du plan (ADR 0020 : « partout où elle tourne » ; sans retouche, la revue du bug d'Envo jugerait chaque critère non couvert).
- 2026-12-10 : AC-11 ajouté, une tranche déclarée sans livrable de code n'est plus refusée comme « tranche vide » par `set-reviewed` ; la tranche 4 de l'essai (journal seul) et la tranche 5 (code dans Envo) le seraient, comme la tranche 3 avant elles (ADR proposé seul) et TEC-96 : friction bloquante de l'essai, corrigée dans TEC-64 (choix de Didier).
- 2026-12-10 : AC-11 limité au mode projet (en compagnon, `slice_base` est un commit du code et les documents vivent dans un autre historique : la déclaration y est ignorée, le refus actuel reste, suite du bilan) et étendu à `atelier status`, qui propose la revue plutôt que le build dans une tranche déclarée ; manques relevés par le planner à la reconception de la tranche 4, choix de Didier.
- 2026-12-10 : TDD de la tranche 4 : activé : tranche 4 refondue : correction de la tranche vide (AC-11), code testé
- 2026-12-10 : AC-11 ne compte que les documents des commits qui ne touchent ni `spec.md` ni `review.md`, OD12 : `set-reviewed` pose `slice_base` avant le commit de revue, qui porte souvent `decisions.md` ; sans cela, une tranche déclarée passerait pour livrée dès son ouverture (choix de Didier).
- 2026-12-10 : tests rouverts (gel quitté : 6f25058) : OD12 : le commit de revue qui porte decisions.md juste après slice_base ne doit pas rendre une tranche déclarée livrée ; OD14 : en compagnon, le refus ne cite pas « sans livrable de code »
- 2026-12-10 : tests regelés : cdb41af
