---
id: FEAT-62
type: FEAT
title: Langue du projet
status: done
branch: feat/FEAT-62-langue-du-projet
created_at: 2026-12-03
signed_by: Opack
signed_at: 2026-12-23
rel_parent: EPIC-14
rel_origin: REF-34/F1, REF-34/F2, REF-41/F1, FEAT-119/F8
spec_reviewed_at: 2026-12-23
slice_tdd: 
adrs_reviewed: 0056, 0057, 0059
tests_reviewed_at: 2026-12-25
tests_commit: 2478e90
slice: work-item
overfit_checked_at: 
slice_base: 28e3371bf55548a9ec067845acc0feaeb10fb739
last_slice: 16
reviewed_commit: 037007f0b29e05ea74913d22fba8ae170eb9a1ab
done_at: 2026-12-25
---

# FEAT-62 Langue du projet

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 4 du plan d'EPIC-14. Atelier n'écrit et ne lit que des documents en français : templates, titres de section, colonnes, mots-clés. Sur un projet client en anglais, spec, revue et bilan sortent en français, et un document écrit en anglais est jugé incomplet. Sans ce chantier, atelier reste inutilisable sur un tel projet, et les lots 5 (FEAT-63) et 6 d'EPIC-14 n'ont pas de base.

Suites reprises :
- limites connues du test de vocabulaire de REF-34, à reprendre avec la pseudo-langue (REF-34/F1) ;
- `\b` après un terme qui finit par une lettre accentuée (« sí ») ne trouve pas de frontière (REF-34/F2) ;
- la valeur `chantier` de `slice` et l'étape `chantier-review` de `list --json` restent des valeurs françaises en dur dans `lib/` (REF-41/F1) ;
- l'entrée que `atelier move` écrit dans `decisions.md` contient des textes français hors du vocabulaire (FEAT-119/F8).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Une langue par chantier, un défaut par projet** (ADR 0056 proposé, qui remplace l'ADR 0009).
- La clé `language` de l'en-tête d'une spec donne la langue de tous les documents du chantier : spec, plan, décisions, revue, bilan, ADR proposés. Valeurs : `fr`, `en`. **Sans cette clé, le chantier est en français**, quelle que soit la configuration : aucune spec existante n'est à modifier.
- La clé `language` de `.claude/atelier.json` (celle du compagnon en mode compagnon) donne la langue des nouveaux chantiers et de la section Process ; `fr` par défaut. La changer ne modifie la lecture d'aucun document existant.
- Le template de spec anglais porte `language: en` ; le template français ne porte pas la clé. `atelier template spec-<type> --language <langue>` choisit une autre langue que le défaut du projet pour un chantier ; l'option est refusée pour tout autre template.
- `/atelier:new` prend la langue du projet sans poser de question, sauf demande explicite de l'utilisateur. `/atelier:init` propose la clé quand il crée la configuration (SD8).
- La langue d'un chantier se fige à la signature de sa spec : la clé ne peut plus être ajoutée, changée ni retirée, même par amendement (SB2).
- Une valeur inconnue, dans l'un ou l'autre fichier, est refusée avec le nom du fichier, la valeur et les valeurs admises, sans repli sur le français.

**Lecture et écriture.** Chaque document est lu et écrit avec le vocabulaire de son chantier. Une commande qui lit plusieurs chantiers (`list`, `overview`, `follow-ups`, relations, plan d'un EPIC) applique à chacun le sien. Fermer une suite écrit dans la langue du bilan d'origine. Un ADR accepté est lu dans la langue dont il porte les titres de section ; s'il ne correspond à aucune, il est signalé. Les titres se comparent de façon à distinguer les deux langues : « Contexte » n'est pas accepté pour « Context », ni « Décision » pour « Decision » (SD7).

**Ponctuation.** La CLI garde une seule typographie dans toutes les langues, avec l'espace avant les deux-points (décision de REF-34, maintenue). À la lecture, cet espace est facultatif dans les deux langues (SD6).

**Chantier illisible** (SD4). Un chantier dont l'en-tête porte une valeur qu'atelier ne connaît pas (`language`, `slice`) prend l'étape `unreadable`, avec sa cause (fichier, clé, valeur), dans `list --json` et `overview --json` ; `list` et la page l'affichent. `follow-ups` et `list --ready` le signalent sur la sortie d'erreur et continuent ; aucun ne sort en erreur pour lui. Côté configuration, une langue invalide ne fait échouer que les commandes qui se servent de la langue du projet : `list`, `overview` et `follow-ups` n'en dépendent pas.

**Templates.** Tous les templates existent en anglais, avec les mêmes sections et les mêmes consignes. `atelier template <nom>` rend celui de la langue du chantier actif, sauf une spec et `process`, rendus dans la langue du projet ; sans chantier actif, la langue du projet s'applique à tous. Après un changement de langue du projet, la section Process du `CLAUDE.md` est à régénérer par `/atelier:init` : `check-process` la juge absente d'ici là (SD5).

**Consigne de langue.** Les skills restent en français jusqu'au lot 6 et citent des titres français. Quand le chantier actif n'est pas en français, atelier donne à l'agent une consigne : langue des documents, des commits et de la PR, et correspondance entre les titres et mots-clés français cités par les skills et ceux à écrire. Elle est donnée au démarrage de la session et par `atelier use`, et se lit dans `atelier status --json`, où la trouvent les sous-agents qui ont Bash ; aux autres (`planner`, `spec-critic`, `test-reviewer`), la skill appelante la transmet (SD1). Pour un chantier français, la langue est annoncée en une ligne, sans correspondance, pour annuler une consigne donnée plus tôt dans la session (SD2). Un `git switch` lancé hors d'atelier ne la redonne pas : limite documentée. Sans chantier actif, elle suit la langue du projet, pour la rédaction du prochain chantier.

**Valeurs techniques en anglais** (ADR 0057 proposé). `slice: chantier` devient `slice: work-item`, et l'étape `chantier-review` devient `work-item-review`, dans toutes les langues ; la portée de `atelier review-ids --json` devient `work-item` ou `slice N` (SD3). Les sources rendues par `atelier agent-settings` deviennent `argument`, `user` et `recommended` ; l'annonce des skills reste en français (« recommandé »), et les valeurs « recommandé (…) » des options du plugin, choisies par l'utilisateur, ne changent pas. Les mots de `{step}` dans le titre de session sont du texte affiché : ils ne changent pas. Les titres de `review.md` gardent le mot de la langue du chantier (`## Revue 1 : chantier : …`). C'est une rupture (ADR 0037) : l'ancienne valeur est refusée, sans migration ; les specs de ce dépôt sont corrigées dans ce chantier, celles des compagnons le sont à la main.

**Hors périmètre**
- Les messages de la CLI, des hooks, du bandeau et de la page de vue d'ensemble : ils restent en français et citent les titres dans la langue du document (FEAT-63).
- La réécriture des skills et des agents (lot 6 d'EPIC-14), sauf les lignes que demandent la consigne de langue, le choix de la langue et les valeurs renommées.
- Les libellés des relations affichés par la CLI (FEAT-53/F9).
- Toute autre langue que `fr` et `en`, la traduction du site et celle de documents existants.
- Tout moyen de changer la langue d'un chantier signé.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `VOCABULARY` (`lib/vocabulary.mjs`) est une constante. Plusieurs modules en tirent des expressions régulières dès l'import (`slices`, `spec`, `review-points`, `review-sections`, `follow-ups`, `adr`, `epic-lots`, etc.) : une seule langue par processus. C'est le gros du travail : le vocabulaire doit être passé aux fonctions qui lisent un document.
- `lib/vocabulary.mjs` mêle des termes de documents et des textes affichés (`supervision`) : les seconds ne dépendent pas de la langue du chantier.
- `VOCABULARY.review.scopes.workItem` sert à la fois de valeur d'en-tête et de mot dans les titres de `review.md` : à séparer.
- Tolérances propres au français : accord des traitements (`requalifié\p{L}*`), espace avant les deux-points dans `meaningfulContent` (`lib/spec.mjs`), qui ferait passer « Security: » pour du contenu, et dans les lignes écrites par la CLI.
- `schemaVersion` de `atelier overview --json` à incrémenter avec le type déclaré (ADR 0024).
- Le site inclut les templates par leur chemin (`site/reference/templates.md`).
- 58 specs de `main` portent `slice: chantier` (compté le 2026-12-25).
- `lib/docs.mjs` cherche du français en dur dans la section Process (`convention recommandée`) : sur un template anglais, le remplacement serait sans effet et sans message.
- Document à aligner : `CLAUDE.md` cite l'ADR 0009. Le cadre d'EPIC-14 l'est déjà (amendement du 2026-12-23).

**Conduite du chantier** (SB1). Les sessions utilisent le plugin de `main` (ADR 0008), qui écrit `slice: chantier` et ne sait pas lire `work-item`.
- La dernière tranche se mène en TDD : la garde de `main` lit `slice: work-item` comme un nombre invalide et refuserait tout code pendant la revue d'ensemble sans tests figés.
- À partir d'elle, les commandes d'atelier de ce chantier passent par la CLI de la branche (`node plugins/atelier/bin/atelier`), jusqu'à la clôture comprise.
- Les specs du dépôt sont corrigées par un script jetable, non versionné (correction à la main au sens de l'ADR 0037), et commitées chantier par chantier avec `atelier commit-docs`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Le vocabulaire est-il passé en paramètre à chaque fonction, ou chaque module fabrique-t-il ses lecteurs pour une langue ? À trancher au plan.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
**Réglage**
- [ ] AC-1 : Étant donné un projet sans clé `language` dans sa configuration et des specs sans clé `language`, quand on lance les commandes d'atelier, alors les documents sont lus et écrits en français comme avant : hors `slice` et codes (AC-13, AC-14), espace facultatif à la lecture (AC-5), titres distingués d'une langue à l'autre (AC-6) et titres de section de la spec écrits avec leurs accents et en mots entiers (« Criteres d'acceptation », ou « Questions » pour « Question », est refusé, le titre attendu étant cité), aucun test existant ne change de résultat attendu.
- [ ] AC-2 : Étant donné `"language": "en"` dans la configuration (du projet, ou du compagnon en mode compagnon), quand on lance `atelier template spec-feat`, alors le template rendu est en anglais et son en-tête porte `language: en` ; avec `--language fr`, il est en français, sans la clé.
- [ ] AC-3 : Étant donné une valeur de `language` inconnue (`de`, `EN`, vide, `null`) dans la configuration, quand une commande ou un hook la lit, alors toute commande qui se sert de la langue du projet la refuse avec le fichier, la valeur et les valeurs admises, et `list`, `overview` et `follow-ups` rendent le même résultat qu'avec une configuration valide ; `atelier status` et le démarrage de session, avec ou sans chantier actif, signalent le problème dans leur sortie sans échouer ; un hook ne laisse pas passer pour autant une écriture que la garde aurait refusée.
- [ ] AC-4 : Étant donné une valeur de `language` inconnue ou vide dans l'en-tête d'une spec, quand `check-spec` ou `sign` la lit, alors il refuse avec le même message ; quand `list --json` et `overview --json` lisent le projet, alors ce chantier y porte l'étape `unreadable` et sa cause, les autres sont rendus normalement et la commande sort avec le code 0 ; `follow-ups` et `list --ready` le signalent sur la sortie d'erreur et traitent les autres.

**Documents en anglais**
- [ ] AC-5 : Étant donné un chantier `language: en`, quand il est mené de la spec à la clôture par la CLI (`check-spec`, `sign`, lecture des tranches, gel et réouverture des tests, `set-reviewed`, `close-check`, clôture), alors chaque étape aboutit avec des documents écrits aux titres et mots-clés anglais, et tout texte que la CLI y écrit est en anglais ; sans nom d'utilisateur réglé (`ATELIER_USER`), la signature est refusée dans toutes les langues ; `atelier decisions` lit les documents du chantier dans leur langue et y reprend les références telles qu'elles y sont écrites ; un amendement, une ligne de revue ou une fermeture de suite écrits avec ou sans espace avant les deux-points sont lus de la même façon, en anglais comme en français.
- [ ] AC-6 : Étant donné un chantier `language: en` dont un document porte un titre français (`## Critères d'acceptation`, mais aussi `## Contexte`, proche de l'anglais), quand la CLI le contrôle, alors il est refusé et le message, en français, cite le titre anglais attendu ; une ligne `- Portée : projet` dans son `decisions.md` est signalée par `close-check`, jamais ignorée.
- [ ] AC-7 : Étant donné chaque template français, quand on le compare à sa version anglaise, alors celle-ci existe, a les mêmes clés d'en-tête (hors `language`), le même nombre de sections dans le même ordre, le même nombre de commentaires `<!-- -->` par section, et tous les titres et colonnes que lit la CLI ; une spec anglaise tout juste créée est jugée incomplète sur les mêmes sections que la française. Le sens des consignes est vérifié par la revue.
- [ ] AC-8 : Étant donné un chantier actif `en` dans un projet `fr`, quand on lance `atelier template review` puis `atelier template spec-feat`, alors le premier est en anglais et le second en français ; sans chantier actif, les deux sont en français ; `atelier template review --language en` est refusé.
- [ ] AC-18 : Étant donné une spec signée `en`, quand l'agent modifie son corps sans nouvelle entrée, modifie ou efface une entrée de `## Amendments`, ou modifie un ADR anglais figé, alors la garde refuse ; elle refuse aussi d'ajouter, de changer ou de retirer `language` sur toute spec signée, avec ou sans amendement, et ne laisse rien passer de plus quand la langue de l'en-tête est inconnue (SB2).
- [ ] AC-19 : Étant donné un projet `en`, quand on lance `atelier template process` avec les conventions par défaut, déclarées, puis à `null`, en projet et en compagnon, alors la section est entièrement en anglais et suit ces conventions ; à `null`, elle ne recommande aucun nom de branche ni sujet de commit (SD5).

**Langues mêlées**
- [ ] AC-9 : Étant donné un projet qui contient un EPIC, des chantiers clos et des chantiers ouverts dans les deux langues, quand on lance `list`, `overview --json`, `follow-ups` et `check-spec`, alors étapes, suites, lots, relations et historique (verdict et date des bilans) sont justes pour chacun ; changer la langue de la configuration ne change aucun de ces résultats.
- [ ] AC-10 : Étant donné une suite d'un bilan anglais, quand on la ferme depuis un chantier français, alors la fermeture est écrite avec les mots-clés anglais.
- [ ] AC-11 : Étant donné des ADR acceptés en français et en anglais, quand on lance `atelier adr list`, alors tous sont listés ; un ADR anglais peut remplacer un ADR français, et la ligne ajoutée à l'ADR remplacé est en français ; un ADR qui ne porte les titres d'aucune langue reste listé, avec un avertissement sur la sortie d'erreur qui nomme son fichier, et le remplacer est refusé avant toute écriture.

**Consigne et valeurs techniques**
- [ ] AC-12 : Étant donné un chantier actif `en`, quand une session démarre, quand `atelier use` le rend actif ou quand on lit `atelier status --json`, alors la consigne de langue est rendue, et chaque titre, colonne ou mot-clé français du vocabulaire y a son équivalent anglais ; pour un chantier français, seule la ligne qui annonce la langue est rendue, y compris quand `atelier use` y revient depuis un chantier anglais ou dans un projet `en`. Les skills qui lancent `planner`, `spec-critic` et `test-reviewer` leur transmettent la consigne (test de contrat de texte). Sans chantier actif, la langue du projet s'applique.
- [ ] AC-13 : Étant donné la dernière tranche revue, quand le chantier passe à sa revue d'ensemble, alors l'en-tête porte `slice: work-item`, en français comme en anglais ; une spec qui porte `slice: chantier` est refusée avec son fichier et la valeur, et `list` la rend `unreadable` ; aucune spec du dépôt ne porte plus cette valeur, celle de FEAT-62 comprise (vérifié après sa clôture, avant la fusion).
- [ ] AC-14 : Étant donné un chantier à cette étape, quand on lance `list --json` et `overview --json`, alors le code est `work-item-review`, `review-ids --json` rend la portée `work-item` (ou `slice N` pendant une tranche) dans les deux langues, et le `schemaVersion` de `overview` est incrémenté, type déclaré compris ; quand on lance `atelier agent-settings <agent>`, alors chaque source vaut `argument`, `user` ou `recommended`, une option du plugin laissée à « recommandé (…) » donnant `recommended`, et les skills qui lisent ces sources citent ces valeurs.

**Preuve**
- [ ] AC-15 : Étant donné une pseudo-langue de test au vocabulaire factice (« [Amendements~] », termes accentués en fin de mot comme « sí »), quand les tests de lecture et d'écriture de la spec, du plan, de la revue, des décisions, du bilan et des ADR tournent avec elle, alors ils passent ; un terme français laissé en dur ou une tolérance propre au français les fait échouer (montré sur un exemple fabriqué).
- [ ] AC-16 : Étant donné le test d'architecture du vocabulaire, quand un terme figure dans un argument de `new RegExp`, dans une citation composée (« TDD : oui ») ou après un `/` qui suit `}` ou `)`, alors il est signalé dans les deux premiers cas et lu correctement dans le troisième.
- [ ] AC-17 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit et décrit la clé `language` (projet et spec), l'effet d'un changement, les templates anglais et, dans la page des mises à jour, à la version livrée, la correction de `slice: chantier` à faire à la main et les titres de section désormais exigés avec leurs accents et en mots entiers (vérifié par la revue pour le contenu).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : la garde protège une spec signée, ses amendements et les ADR figés de la même façon dans les deux langues, et une langue inconnue ne la désactive jamais (AC-3, AC-18).
- Performance : pas de `git` ni de `node` lancé en plus par les hooks et par `list` ; mesuré par `npm run measure:tests` avant et après.
- Accessibilité : N/A, aucune interface nouvelle ; la page de vue d'ensemble garde sa présentation.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : rupture sur `slice: chantier`, `chantier-review`, les sources d'`agent-settings` et les titres de section sans accents, sans migration (ADR 0037) ; version mineure au moins, annonce au bilan et sur le site. Node ≥ 22, aucune dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-23 : quatre précisions relevées par le plan, sans changement de périmètre : la dernière tranche se mène en TDD (§3), parce que la garde de `main` refuserait sinon tout code pendant la revue d'ensemble ; `status` et le démarrage de session signalent une langue de configuration invalide sans échouer (AC-3), parce que le cas sans chantier actif n'était pas défini ; un signataire que git ne nomme pas s'écrit `unknown` (AC-5), parce que `inconnu` est un texte français écrit dans l'en-tête ; un ADR sans langue reconnue reste listé et ne peut pas être remplacé (AC-11), parce que « signalé » ne disait pas ce qu'il devient.
- 2026-12-23 : les sources rendues par `atelier agent-settings` deviennent des codes anglais, `utilisateur` devenant `user` et `recommandé` devenant `recommended` (§2, AC-14, §6), dans la même tranche que les autres valeurs renommées, parce que la règle de l'ADR 0057 proposé couvre aussi les sources (décision de l'utilisateur du 2026-12-23) et que la CLI doit rendre des valeurs techniques.
- 2026-12-23 : tests rouverts (gel quitté : ae97f76) (Claude) : RD1, la règle d’architecture du vocabulaire doit aussi contrôler les termes anglais (AC-16) : test ajouté
- 2026-12-23 : tests regelés : 32f7aab
- 2026-12-23 : tests rouverts (gel quitté : 4552f5f) : OD9 à OD12 (AC-4, AC-5), tests ajoutés : langue inconnue refusée avant toute écriture, amendement écrit dans la langue de la spec, réouverture lue sans espace, status sur un brouillon de langue inconnue
- 2026-12-23 : tests regelés : 78a0bfc
- 2026-12-23 : un titre de section de la spec s'écrit avec ses accents et en mots entiers (AC-1, §6), et cette rupture est annoncée sur le site (AC-17), parce que « Verification » et « Vérification » ne se distinguent que par l'accent et que l'utilisateur a préféré une règle unique à une tolérance au cas par cas (OD8) ; répond à RD3.
- 2026-12-23 : tests rouverts (gel quitté : 4f30698c88318a16cd7427c67943e4e79d64e68e) : U1 (AC-7) : docs.test.mjs limité aux fichiers .md de templates/, le dossier templates/en/ étant ajouté par la tranche 3 (accord de l’utilisateur, decisions.md)
- 2026-12-23 : tests regelés : bde32d5
- 2026-12-23 : tests rouverts (gel quitté : 889f762) : RD7, AC-5 : check-plan cite le segment de couverture attendu, dans la langue du plan, quand un critère est couvert par aucune tranche (test ajouté)
- 2026-12-23 : tests regelés : 6c339d3
- 2026-12-23 : tests rouverts (gel quitté : cf170bf) : OD24 et OD25 (AC-6, AC-5) : report à moitié traduit refusé, formes admises de la cellule Point citées dans la langue de la revue (tests ajoutés)
- 2026-12-23 : tests regelés : 81ce404
- 2026-12-23 : tests rouverts (gel quitté : de928a5) (Claude) : RD8, AC-11 : en compagnon, les avertissements d’adr list donnent le chemin affiché par la liste (test ajouté)
- 2026-12-23 : tests regelés : 74dd7b8
- 2026-12-24 : tests rouverts (gel quitté : 9d2dc89) : OD38 : retirer de templates-command.test.mjs les imports inutiles depuis le déplacement de RD14
- 2026-12-24 : tests regelés : 3dbe969
- 2026-12-24 : tests rouverts (gel quitté : 76bf6cac7002deae3f923436396dfe4965666cc8) : U18 : atelier use --json porte aussi languageInstruction (AC-12), objet attendu de pointer-use.test.mjs complété (accord de l’utilisateur, decisions.md)
- 2026-12-24 : tests regelés : 4895572
- 2026-12-25 : tests rouverts (gel quitté : 00da75968c3109d40bf1f23e7d2cb336694241d7) : AC-13 et AC-14 : valeurs techniques renommées en anglais (slice, étape, portée, sources, schemaVersion), remplacées valeur pour valeur dans les tests figés (accord de l’utilisateur, decisions.md)
- 2026-12-25 : tests regelés : 9503f2b
- 2026-12-25 : tests rouverts (gel quitté : 9503f2b) (Claude) : OD42 : test ajouté, refus d’écrire dans la spec signée et les fichiers de test avec un slice inconnu (AC-13)
- 2026-12-25 : tests regelés : acfff25
- 2026-12-25 : intégration de `main` (0.48.1) avant la revue du chantier, ce qui répond à RD21 : sans nom d'utilisateur réglé, la signature est refusée dans toutes les langues au lieu d'écrire `unknown` (AC-5), parce que l'ADR 0065 interdit de lire ce nom dans git ; le dossier de décisions (`atelier decisions`) et l'historique de la vue d'ensemble suivent la langue du chantier (AC-5, AC-9), parce que `main` les a ajoutés depuis ; 58 specs à corriger au lieu de 50, et le renommage des valeurs n'est plus la dernière tranche, qui reste menée en TDD (§3) ; l'annonce de la rupture va dans la page des mises à jour (AC-17)
- 2026-12-25 : tests rouverts (gel quitté : ede549b) : RD24 : un texte recopié dans un document s’écrit dans la langue du document (AC-12), décision de l’utilisateur
- 2026-12-25 : tests regelés : 2478e90
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
