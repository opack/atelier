# 0009. La langue des documents suit le projet, celle des échanges suit l'utilisateur

- Date :
- Décision prise le : 2026-11-26
- Statut : proposée
- Chantiers d'origine : REF-34, EPIC-14

## Contexte
atelier ne parle que français : templates, titres de sections lus par le code, messages des hooks et de la CLI, skills. Le français y est une grammaire : la CLI analyse « Critères d'acceptation », « Amendements » ou la colonne « Traitement » d'une revue. Le cas réel qui force la question : un projet client en anglais, mené par un utilisateur qui veut échanger en français.

Le 2026-11-25, au cadrage d'EPIC-14, l'utilisateur a tranché : deux langues distinctes, jamais une seule. REF-34 (clos le 2026-11-26) a posé le prérequis : tous les termes des documents lus ou écrits par le code dans un seul vocabulaire, `VOCABULARY` (`lib/vocabulary.mjs`). Le cadre d'EPIC-14 (§4 « Langues ») détaille la mise en œuvre, que ses lots 4 à 6 livrent. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- atelier doit distinguer deux langues et ne jamais les confondre en un seul réglage : la langue du projet, celle des fichiers d'atelier, des commits et des PR, réglée dans la configuration commitée ; la langue de l'utilisateur, celle des messages des hooks et de la CLI et des échanges des skills, réglage personnel jamais commité, qui vaut par défaut la langue du projet.
- Tout terme d'un document de chantier lu ou écrit par le code (titre de section, colonne, mot-clé, marqueur) doit venir de `VOCABULARY`, jamais être écrit en dur, pour pouvoir changer avec la langue du projet.
- Tant que ces réglages n'existent pas, la langue du projet et celle de l'utilisateur sont le français pour tous les projets.

## Alternatives rejetées
- Le statu quo, une seule langue (le français) : inutilisable sur un projet client en anglais.
- Une langue unique réglable : soit l'utilisateur francophone échange en anglais, soit le projet client reçoit des documents en français.
- Laisser l'agent traduire à la volée les titres lus par le code : la lecture des documents deviendrait non déterministe, et une spec relue dans une autre langue perdrait en silence ses critères.

## Conséquences
- Les lots « langues » d'EPIC-14 ont leur règle : un dictionnaire par langue du projet, un catalogue de messages par langue de l'utilisateur.
- Coût : chaque message doit citer les titres dans la langue du projet en étant rédigé dans celle de l'utilisateur ; deux catalogues à tenir.
- Coût : la langue du projet ne doit pas changer pendant qu'un chantier est ouvert, faute de quoi ses documents ne se relisent plus ; c'est une règle à documenter, peut-être à contrôler.
- Aujourd'hui, seule la seconde règle est appliquée par le code (`test/architecture-vocabulary.test.mjs`) ; la première est une règle pour les chantiers d'EPIC-14, citée par `CLAUDE.md`.
