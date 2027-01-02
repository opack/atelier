---
id: FIX-129
type: FIX
title: Publication du site bloquée par le contrôle de version
status: done
branch: claude/laughing-fermat-tlys08
created_at: 2026-12-22
source: https://github.com/opack/atelier/actions/runs/51183502949
signed_by: Opack
signed_at: 2026-12-22
rel_origin: TEC-71
spec_reviewed_at: 2026-12-22
reviewed_commit: 8dfb4a36cde968e5b4af2ff0a041cbd81183ef08
slice: 1
done_at: 2026-12-22
---

# FIX-129 Publication du site bloquée par le contrôle de version

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : depuis la fusion de TEC-71 (65c4f59), le workflow « Site » échoue sur `main` à l'étape « Fail when the plugin version is missing » : « 0.40.2 absent de la page d'installation ». Le déploiement est sauté.
- Attendu : le site se publie quand la version du plugin est bien affichée, quelle que soit sa mise en forme ; un défaut de ce contrôle se voit avant la fusion.
- Impact : le site en ligne reste celui de la version 0.40.1, et aucune publication ne passera tant que le contrôle n'est pas corrigé. Le plugin n'est pas touché.
- Source : exécution 51183502949 du workflow « Site », régression de TEC-71.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit en local : oui. Dans `site/`, `npm run build` réussit, puis `grep -qF "<strong>0.40.2</strong>" .vitepress/dist/projet/installation.html` échoue, alors que la page affiche « Version actuelle d'atelier : 0.40.2. ».

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance : forte.
- `site.yml` cherche `<strong>$version</strong>` dans la page d'installation. TEC-71 (cc795f0) a retiré ce gras de `site/projet/installation.md`, selon la règle du gras de l'ADR 0049.
- Le contrôle ne tourne que sur un push vers `main` : ni `npm run build` en local, ni la CI d'une PR ne l'exécutent. La PR 102 était donc verte.
- La recherche porte sur le balisage pour une bonne raison (RD1 de FEAT-24) : le numéro brut figure aussi dans les données JSON de la page, et une recherche simple passerait toujours.

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Correction de la cause : le contrôle porte sur le texte affiché, et il est exécuté partout où le site est construit.
- `scripts/check-site.mjs` (nouveau, sans dépendance) reprend les deux contrôles de `site.yml` qui suivent la construction : inclusions de templates résolues, version affichée. Pour la version, il retire les scripts et les balises de la page, puis cherche `vX.Y.Z` dans l'accueil (navigation) et `X.Y.Z`, sans le « v » de la navigation, dans la page d'installation.
- `site/package.json` : `postbuild` lance ce script. `npm run build` échoue donc aussi en local.
- `.github/workflows/site.yml` :
  - les deux étapes de contrôle disparaissent, `npm run build` les porte ;
  - la construction tourne aussi sur les PR vers `main` et `epic/**` qui touchent les mêmes chemins, plus `scripts/check-site.mjs` ;
  - le déploiement reste réservé à `main` ;
  - le groupe de concurrence devient propre à chaque ref (`pages-${{ github.ref }}`) et reste au niveau du workflow : une PR ne retarde ni n'annule une publication, et les publications de `main` gardent leur ordre (SD1).
- `plugins/atelier/test/check-site.test.mjs` (nouveau) : tests du script ; `npm test` ne lance que ce dossier (SD4).
- `CLAUDE.md`, section « Commandes » : une ligne sur ce contrôle et sur la construction du site en PR (SD4).

Écarté : remettre le gras autour de la version, parce que cela contredit l'ADR 0049 et laisse le contrôle aussi fragile.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné une page d'installation qui affiche la version sans gras, quand le contrôle est lancé, alors il passe ; il passe aussi avec la version en gras. (Test automatique.)
- [ ] AC-2 : Étant donné une page d'installation où la version ne figure que dans la navigation et dans les données JSON, ou un accueil dont le texte affiché ne contient pas `vX.Y.Z`, quand le contrôle est lancé, alors il échoue en nommant la page et la version attendue. (Test automatique.)
- [ ] AC-3 : Étant donné une page Templates qui contient encore `@include`, quand le contrôle est lancé, alors il échoue en nommant la page ; une page contrôlée absente le fait échouer aussi, en la nommant (SD2). (Test automatique.)
- [ ] AC-4 : Étant donné le site, quand `npm run build` est lancé dans `site/`, alors le contrôle s'exécute après la construction, et son échec fait échouer la commande. (Vérifié à la revue.)
- [ ] AC-5 : Étant donné une PR vers `main` qui touche le site, quand la CI tourne, alors le job de construction du workflow « Site » s'exécute et réussit, et le déploiement est sauté. (Vérifié sur la PR de ce chantier.)

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Après la fusion : vérifier que le workflow « Site » déploie sur `main` et que le site en ligne affiche la nouvelle version.
- Hors périmètre : rendre le job du site obligatoire pour fusionner (un job filtré par chemins bloquerait les PR qui ne touchent pas le site) ; montée des actions `@v4` du workflow.
- La branche porte aussi la fermeture de la suite FEAT-126/F1 (a5b7813), sans lien avec ce chantier.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: no` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
