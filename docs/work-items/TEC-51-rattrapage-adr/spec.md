---
id: TEC-51
type: TEC
title: Rattraper les ADR
status: done
branch: tec/TEC-51-rattrapage-adr
created_at: 2026-12-02
signed_by: Opack
signed_at: 2026-12-02
rel_parent: EPIC-50
reviewed_commit: aae8f32463a7d46106a46120b713f6fd55e50e48
slice: 1
done_at: 2026-12-02
---

# TEC-51 Rattraper les ADR

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Écrire dans `docs/decisions/` un ADR par décision du tableau « Décisions à rattraper » du §4 de la spec d'EPIC-50 (A, B1, B2, C, D, E, F, G1, G2, H, I, J : douze ADR, numérotés 0002 à 0013 dans cet ordre), au format fixé par ce même §4, chacun accepté (ou rejeté, voir AC-5) par l'utilisateur ; faire citer leur ADR aux lignes de `CLAUDE.md` qui en reprennent la règle. Lot 1 d'EPIC-50, il couvre ses AC-1 et AC-2.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Un seul ADR (0001) pour une quarantaine de chantiers : les décisions structurantes sont dispersées dans les bilans, `CLAUDE.md` (la règle sans son pourquoi) et la mémoire de l'assistant. La règle du chantier actif a été renversée deux fois sans trace. Les lots d'EPIC-14 décident en ce moment sur les langues et la rétrocompatibilité (G1, G2, H) : sans ADR, ils rejouent ces débats. Le FEAT de détection d'EPIC-50 doit aussi s'aligner sur des ADR réels (spec d'EPIC-50, §4). Détail du diagnostic : spec et `decisions.md` d'EPIC-50.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- `docs/decisions/0002-…md` à `docs/decisions/0013-…md` : un fichier par décision, dans l'ordre du tableau d'EPIC-50 (0002 = A, 0003 = B1, 0004 = B2, 0005 = C, 0006 = D, 0007 = E, 0008 = F, 0009 = G1, 0010 = G2, 0011 = H, 0012 = I, 0013 = J). Le titre de chaque ADR énonce sa décision : `# NNNN. <décision>` ; nom de fichier `NNNN-<titre-en-kebab-case>.md` en ASCII (accents retirés, apostrophes en tirets), comme 0001.
- Le tableau signé d'EPIC-50 fait foi pour l'atomicité : une ligne = un ADR. Un doute sur une ligne (deux décisions qu'on pourrait défaire séparément) se règle par un amendement de la spec d'EPIC-50 avant la rédaction de l'ADR concerné ; une scission ajoute un ADR numéroté après le dernier, sans renuméroter les autres.
- `CLAUDE.md` : les lignes qui reprennent la règle d'un ADR le citent par son numéro (« voir ADR 0010 »). Correspondance attendue, à compléter en revue si une autre ligne reprend un ADR :

  | Ligne de `CLAUDE.md` | ADR |
  |---|---|
  | Structure : `bin/atelier` (CLI utilisée par les skills et les hooks), mod `band.mjs` sans logique d'état | A (0002) |
  | Conventions : « Node ≥ 20, ESM, aucune dépendance » | A (0002) |
  | Commandes : « le plugin actif est celui de `main` » | F (0008) |
  | Conventions : termes des documents depuis `VOCABULARY` ; « Textes destinés à l'utilisateur en français » | G1 (0009) |
  | Conventions : noms fixes depuis `FIXED_NAMES` | G2 (0010) |
  | Conventions : nouvelle ligne « pas de rétrocompatibilité ni de repli pour un usage hypothétique », avec sa condition | H (0011) |
- La spec d'EPIC-50, par amendement (corps et section « Amendements »), si une décision s'ajoute, se scinde ou se rejette, ou si une règle de son §4 doit changer.
- `docs/work-items/TEC-51-rattrapage-adr/decisions.md` : une entrée datée par acceptation.

Hors périmètre :
- Le code, les tests, les templates (dont `templates/adr.md`), les skills, les agents et le site : le FEAT de détection d'EPIC-50 les aligne sur ces ADR.
- L'ADR 0001, les `decisions.md` et bilans des chantiers clos : laissés tels quels.
- Toute décision hors du tableau d'EPIC-50 : un ajout passe par un amendement de la spec d'EPIC-50 avant la clôture de ce TEC.
- La montée de version du plugin : rien de ce qu'il livre ne change.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Aucun comportement du plugin ne change.
- Le format des ADR de rattrapage (statuts `proposée` / `acceptée`, en-tête `Décision prise le`, `Chantiers d'origine` au pluriel) diffère du template actuel `templates/adr.md` et de l'ADR 0001 jusqu'au FEAT de détection : écart voulu par la spec d'EPIC-50.
- Les chantiers en cours (lots d'EPIC-14, FEAT-47, FEAT-49, EPIC-40) qui ouvrent un ADR doivent numéroter après 0013. Pousser la branche ne réserve rien (rien ne calcule encore un numéro d'ADR) : AC-7 vérifie l'absence de collision avant la fusion.
- Dès l'acceptation de l'ADR H (0011), le fil d'EPIC-14 est prévenu par un message dans ce fil, hors dépôt : sa condition (aucun projet réel n'utilise atelier) est celle qu'EPIC-14 rend fausse.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné le tableau « Décisions à rattraper » d'EPIC-50, quand on lit `docs/decisions/`, alors chacune de ses douze décisions a exactement un ADR, numéroté selon le §3, et aucun ADR n'en joint deux qu'on pourrait défaire séparément ; vérifié en revue.
- AC-2 : Étant donné un ADR de ce chantier, quand on lit son en-tête, alors il porte, en liste, `Date :` (date d'acceptation, vide tant qu'il est `proposée`), `Décision prise le :` (date à laquelle la règle a pris sa forme actuelle : le `done_at` du dernier chantier qui l'a fixée, ou à défaut la date de l'entrée de `decisions.md` qui l'acte ; les autres chantiers sont cités dans le Contexte), `Statut :`, `Chantiers d'origine :`, et `Remplace :` ou `Remplacée par :` seulement entre ADR, champs dans l'ordre du §4 d'EPIC-50 (la règle « déduit de la branche » que C remplace, sans ADR, se cite dans son Contexte) ; vérifié en revue.
- AC-3 : Étant donné un ADR de ce chantier, quand on lit son corps, alors il a les sections Contexte, Décision, Alternatives rejetées et Conséquences, compte moins de 1 500 mots, écarte au moins deux options dont le statu quo (pour une décision qui en remplace une autre, la règle remplacée ; pour une décision fondatrice sans état antérieur, l'option la plus crédible écartée à l'époque), nomme au moins une conséquence négative, et formule sa section Décision en « doit / ne doit jamais » ; vérifié en revue, le décompte des mots par `wc -w`.
- AC-4 : Étant donné la section Décision d'un ADR de ce chantier, quand on la confronte au code de la branche, alors elle énonce la règle voulue, et chaque phrase en « doit / ne doit jamais » est soit appliquée par le code, un test, une consigne du plugin (skill, agent, template) ou du dépôt (`CLAUDE.md`, `.claude/settings.json`), et la revue cite ce qui l'applique, soit un écart connu ; une règle de conduite qu'aucun contrôle ne tient est écrite dans `CLAUDE.md` avec son renvoi ; un écart connu (code ou consigne qui ne respecte pas encore la règle) n'est jamais retiré de la décision ni écrit dans l'ADR : il devient une suite du bilan de ce chantier, ou un critère d'un chantier déjà prévu (le FEAT de détection d'EPIC-50 pour l'acceptation d'un ADR) ; vérifié en revue.
- AC-5 : Étant donné un ADR de ce chantier, quand il passe de `proposée` à `acceptée` (ou `rejetée`), alors c'est après un accord explicite de l'utilisateur pour cet ADR, tracé dans le `decisions.md` de ce chantier par une entrée « ADR NNNN acceptée par Didier le AAAA-MM-JJ » (ou « rejetée »), dans le même commit que le changement de statut, et sa ligne `Date :` porte cette date ; l'accord lui-même n'est vérifié que par cette trace (le FEAT de détection le fermera). Un rejet s'accompagne d'un amendement de la spec d'EPIC-50 qui retire ou reformule la ligne du tableau ; le fichier reste et son numéro n'est pas réutilisé. À la clôture, aucun ADR de ce chantier n'est `proposée` ; vérifié en revue (`git log -p`).
- AC-6 : Étant donné une ligne de `CLAUDE.md` qui reprend la règle d'un ADR, quand on la lit, alors elle cite ce numéro d'ADR, au moins pour les lignes du tableau du §3 ; vérifié en revue. Vaut pour tout ADR de `docs/decisions/`.
- AC-7 : Étant donné la branche du chantier, quand on la compare à son point de départ, alors seuls `docs/decisions/`, `CLAUDE.md`, le dossier de ce chantier et, s'il y a lieu, la spec d'EPIC-50 par amendement changent, l'ADR 0001 est intact, et `npm test` passe ; avant la fusion, aucun fichier `docs/decisions/0002-*` à `0013-*` étranger à ce chantier n'existe sur la branche par défaut ni sur une branche distante connue (`git ls-tree`), sinon les ADR de ce chantier sont renumérotés à la suite et les renvois corrigés ; vérifié par `git diff --stat`, `git ls-tree` et `npm test`.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Documentation seule : un revert du commit de fusion suffit.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-02 : AC-4, un ADR énonce la règle voulue ; un écart connu du code devient une suite du bilan (ou un critère d'un chantier prévu), jamais un retrait de la décision ni un contenu de l'ADR (Didier, après la revue 3 : « ne pas faire correspondre les specs au code »). Retrait des renvois aux points de relecture de la spec, qui ne se citent pas.
- 2026-12-02 : §3 et AC-7, la spec d'EPIC-50 peut changer par amendement dans son corps, pas seulement dans sa section « Amendements » (amendement du §4 sur les règles de contenu des ADR, accord de Didier).
- 2027-01-01 : `tdd: no` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
