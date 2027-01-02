---
id: TEC-71
type: TEC
title: Ton de documentation pour le site
status: done
branch: tec/TEC-71-ton-documentation-site
created_at: 2026-12-05
signed_by: Opack
signed_at: 2026-12-05
slice_tdd: 
slice: work-item
slice_base: 686a63f48e8fea6e846e6f979ddb6d93d86f2b2e
tests_commit: 
tests_reviewed_at: 
overfit_checked_at: 
adrs_reviewed: 0049
last_slice: 9
reviewed_commit: e3dd9172e5e69aeb05455786f906cd034507b6ca
done_at: 2026-12-22
---

# TEC-71 Ton de documentation pour le site

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->

Réécrire les pages du site (`site/`) dans le registre d'une documentation technique, et non plus d'un assistant qui s'adresse au lecteur. Le style retenu devient une règle durable : un ADR le consigne, et un test empêche le retour des marqueurs les plus visibles.

Style retenu (« neutre + infinitif »), résumé ici ; l'ADR 0049 fait foi pour le détail, dont le gras sur le libellé d'un groupe dans une cellule, les messages de l'outil et les consignes à l'agent admis comme citations, et le tutoiement interdit :
- texte explicatif au présent descriptif, sans adresse au lecteur : ni « vous », « votre », « vos », « vôtre(s) », ni impératif, ni question rhétorique, ni accroche de conversation (« Concrètement : », « Perdu en route ? », « atelier part d'un principe simple ») ;
- la personne qui signe, tranche ou rend le verdict est « l'utilisateur » (mot des ADR) ; « l'humain » seulement quand la phrase l'oppose à l'agent ;
- consignes à l'infinitif (« Lancer `/atelier:init` à la racine du projet ») ;
- titres jamais interrogatifs, même sans « ? » : infinitif pour une action (« Écrire les tests avant le code »), groupe nominal pour un concept (« Étapes suivantes ») ; seule exception, un titre repère, répété à l'identique d'une page à l'autre, peut être un complément (« Avec atelier ») ; le libellé en tête d'un élément de liste ou de ligne de tableau n'est jamais interrogatif non plus ;
- gras réservé à l'endroit où un terme est défini, aux mises en garde, au libellé en tête d'une étape numérotée et au libellé en tête d'un élément de liste ou de ligne de tableau qui le nomme ; ce dernier libellé peut être une phrase entière quand elle nomme la règle ou le risque que l'élément développe ; la première apparition, dans une page, d'un terme clé du glossaire compte comme l'endroit où il est défini (gras admis, jamais exigé) ; gras retiré partout ailleurs, notamment dans les phrases ;
- une question réellement posée par l'outil ou par l'utilisateur (« ce chantier se fait-il en TDD ? ») est une citation : elle reste, entre guillemets « », sans gras ; une citation qui contient « vous » se met en code en ligne ;
- le parcours d'apprentissage passe par la structure (ordre des pages, liens précédent / suivant de VitePress, liens vers l'étape suivante), pas par l'adresse au lecteur. Ce chantier ne crée aucune section : il renomme seulement celles qui existent (« Et ensuite ? » devient « Étapes suivantes ») ; l'ADR pose le principe pour les pages futures.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->

Le site se lit comme une conversation avec un chatbot : 125 occurrences de « vous / votre / vos », 13 titres en question (« Pourquoi signer ? », « Et ensuite ? », « TDD ou pas ? »), questions rhétoriques et accroches en début de paragraphe. Ce ton nuit au sérieux de la méthode et rend la recherche d'une règle plus lente. Sans règle écrite, chaque chantier qui touche au site (la plupart des FEAT) le réécrit dans ce ton : il faut fixer le style une fois et le faire respecter.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->

- `site/**/*.md` (35 pages, `node_modules/` exclu), y compris le front matter de `site/index.md` (accroche, boutons) : réécriture de la forme. Le fond (règles, commandes, exemples, liens) reste inchangé ; un passage qui n'apporte rien hors du ton (accroche, transition, reformulation) est supprimé.
- Retrait des six sections « Mise à jour vers 0.xx » : 0.11, 0.16 et 0.29 dans `site/projet/installation.md` ; 0.11, 0.16 et 0.18 dans `site/reference/configuration.md`. Une règle encore actuelle qui ne figure que dans ces sections est déplacée dans la section du site qui traite du sujet ; les étapes de migration et la description des anciens formats disparaissent.
- `site/.vitepress/config.mjs` : textes de navigation ou de barre latérale qui reprennent un titre changé.
- Ancres : tout lien interne vers un titre renommé est corrigé (les ancres d'un titre changé changent). Le contrôle existe déjà : le test `[TEC-76 AC-2]` de `docs-contracts.test.mjs` vérifie chaque lien interne vers une page et une ancre selon la règle de VitePress.
- `docs/adr/0049-style-d-ecriture-du-site.md` : ADR « style d'écriture du site », numéro 0049 réservé dès sa création (ADR 0047) (vérifié de nouveau avant la fusion, d'autres chantiers écrivant des ADR en parallèle), statut « proposée » jusqu'à son acceptation par l'utilisateur (ADR 0013). Il documente les limites du garde-fou (AC-4) : barre latérale de `config.mjs`, boutons du front matter de `index.md` et titres des encadrés `:::` non contrôlés.
- `CLAUDE.md`, section « Conventions » : une ligne qui renvoie à cet ADR pour tout texte du site.
- `plugins/atelier/test/` : un test garde-fou (AC-4), dans le fichier de tests du domaine `docs` ou un fichier `docs-<sous-domaine>.test.mjs` si `docs.test.mjs` dépasserait 400 lignes.
- Tests existants qui citent des phrases exactes du site (`docs.test.mjs`, `docs-follow-ups.test.mjs`, `agent-settings-docs.test.mjs`, `tdd-slice.test.mjs`, etc.) : la réécriture garde ces phrases à l'identique tant que le style le permet ; sinon le test est adapté et l'écart consigné dans `decisions.md`.

Hors périmètre : `README.md`, skills, agents, templates et messages de la CLI (registre propre, tutoiement des échanges) ; réorganisation des pages ou de la navigation ; ajout ou retrait de contenu de fond, sauf les sections « Mise à jour vers 0.xx » ci-dessus.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->

- Les liens externes vers une ancre d'un titre renommé (`…/signature#pourquoi-signer`) tombent en haut de page : accepté, atelier n'a qu'un utilisateur, son auteur (ADR 0037).
- Les chantiers ouverts en parallèle qui modifient le site (FEAT-62, FEAT-63, EPIC-61…) auront des conflits de fusion de texte ; le premier fusionné impose au suivant de réécrire dans le style de l'ADR.
- Les futurs chantiers qui touchent au site sont tenus par l'ADR du style et le garde-fou.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné les pages réécrites, `config.mjs` et le front matter de `index.md`, quand on les relit, alors chaque règle de style du §1, précisée par l'ADR 0049, est respectée : présent descriptif sans adresse au lecteur, « l'utilisateur » pour la personne qui décide, consignes à l'infinitif, ni question rhétorique ni accroche, titres à l'infinitif (action) ou nominaux (concept), hors titre repère, et jamais interrogatifs même sans « ? », gras limité aux usages admis, questions citées entre guillemets, aucune section créée. Vérifié à la revue, page par page.
- AC-2 : Étant donné le diff du chantier sur `site/`, quand on compare chaque page avant / après, alors aucune règle, commande, valeur, exemple ni lien n'a disparu ou changé de sens ; seuls des passages sans contenu hors du ton ont été retirés. Exception : les six sections « Mise à jour vers 0.xx » du §3 ont disparu, et chaque règle encore actuelle qu'elles portaient se lit ailleurs sur le site. Vérifié à la revue.
- AC-3 : Étant donné le site construit (`npm run build` dans `site/`), quand le build se termine, alors il n'a aucun lien mort (VitePress échoue sur un lien interne mort), et chaque lien interne vers une ancre pointe vers un titre existant. Build vérifié à la revue ; ancres vérifiées par le test existant `[TEC-76 AC-2]` de `docs-contracts.test.mjs`.
- AC-4 : Étant donné les fichiers `site/**/*.md` hors `node_modules/`, quand on lance `npm test`, alors un test `[TEC-71 AC-4]` échoue si l'un d'eux contient, hors blocs de code, code en ligne et commentaires HTML ouverts en début de ligne, et sans tenir compte de la casse :
  - le mot « vous », « votre », « vos », « vôtre » ou « vôtres » ;
  - un mot terminé par « ez » (impératif), hors une liste courte d'exceptions (« chez », « assez », « nez », « rez ») ;
  - un titre Markdown (`#` à `######`) qui se termine par « ? ».

  Un test `[TEC-71 AC-4]` échoue aussi sur une page dont un bloc de code ou un commentaire HTML n'est pas refermé, car il masquerait la fin de la page.

  Les détecteurs sont des fonctions testées sur des textes d'exemple (signalé dans le texte, ignoré en code en ligne et en bloc de code ; titre `## X ?` signalé), et le test vérifie qu'il a parcouru au moins les 35 pages actuelles.
- AC-5 : Étant donné `docs/adr/`, quand on lit l'ADR du style, alors il porte le prochain numéro libre (sans doublon sur `main` à la fusion), décrit le style retenu (toutes les règles du §1), les alternatives rejetées (neutre + impératif, vouvoiement sobre), le garde-fou et ses limites ; il est accepté par l'utilisateur, acceptation tracée par une entrée datée dans `decisions.md` dans le même commit que le changement de statut (ADR 0013), et `CLAUDE.md` y renvoie pour tout texte du site. Vérifié à la revue.
- AC-6 : Étant donné les tests du plugin, quand on lance `npm test`, alors tout passe ; tout test existant adapté parce qu'il citait une phrase réécrite l'est dans `decisions.md`, avec la phrase d'origine et la nouvelle.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->

`git revert` du commit de fusion : texte seulement, aucun état ni donnée en jeu.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-06 : le gras admet aussi le libellé en tête d'un élément de liste ou de ligne de tableau qui le nomme, et reste retiré dans les phrases ; la règle stricte retirait le gras d'environ 130 libellés et gênait le balayage des listes de référence (manque relevé à la conception).
- 2026-12-10 : spec remise à jour sur `main` après quatre jours d'arrêt : les ADR vivent dans `docs/adr/` (FEAT-53) et le prochain numéro libre est 0040 ; le site compte 34 pages (ajout de `fondations/supervision`, `guide/commande-reduite`, `projet/compagnon`) ; le contrôle des ancres sort d'AC-4, car TEC-76 l'a livré entre-temps dans `docs-contracts.test.mjs` (`[TEC-76 AC-2]`) et AC-3 s'appuie désormais sur ce test.
- 2026-12-21 : le site compte 35 pages (ajout de `agent/autopilot.md` par FEAT-79, fusionné dans `main`) et l'ADR du style porte le numéro 0049, réservé par `atelier adr new` en tranche 1 (0040 était pris entre-temps) ; spec remise à jour après la fusion de `main` du 2026-12-21.
- 2026-12-22 : les sections « Mise à jour vers 0.xx » de `projet/installation.md` (0.11, 0.16, 0.29) et de `reference/configuration.md` (0.11, 0.16, 0.18) sont retirées du site, seule exception à « aucun retrait de contenu » ; toute règle encore actuelle qu'elles portent est gardée ailleurs sur le site. Personne n'a besoin de ces migrations et elles alourdissent la documentation. La règle de l'ADR 0037 reste : une future rupture de format est annoncée dans sa propre section.
- 2026-12-22 : le §1, AC-1 et AC-4 suivent l'ADR 0049, précisé pendant les tranches 1 à 9 (RD13, RD22) : gras admis à la première apparition d'un terme clé du glossaire, libellés jamais interrogatifs et parfois en phrase entière, titre repère admis comme complément ; garde-fou qui ignore les commentaires HTML ouverts en début de ligne et refuse un bloc de code ou un commentaire non refermé. Sans cet alignement, la spec serait plus étroite que l'ADR accepté et que les pages livrées. Aucun changement de page ni de test.
- 2026-12-22 : le §1 et AC-1 renvoient à l'ADR 0049, accepté, qui fait foi pour le détail du style ; sa relecture y a ajouté trois précisions (AD2, AD3, AD4) : gras admis sur le libellé d'un groupe dans une cellule, messages de l'outil et consignes à l'agent admis comme citations, tutoiement interdit. Le renvoi évite de recopier chaque précision ici. Le §4 cite l'ADR 0037 au lieu de l'ADR 0011, remplacé (AD1). Aucun changement de page ni de test.
- 2027-01-01 : `tdd: no` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
