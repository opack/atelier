---
id: FIX-113
type: FIX
title: Réserver le numéro d'un ADR dès sa création
status: done
branch: fix/FIX-113-fetch-avant-numero-adr
created_at: 2026-12-10
source:
signed_by: Opack
signed_at: 2026-12-11
rel_depends_on: TEC-96
reviewed_commit: c1d1183ccb1a0f555c2cf21e17692342eb6d8127
slice: 1
done_at: 2026-12-13
---

# FIX-113 Réserver le numéro d'un ADR dès sa création

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : FEAT-107 et FEAT-89 ont tous deux pris le numéro d'ADR 0032. FEAT-107 l'a commité avec son plan le 2026-12-09 à 22:22 (89e2340), FEAT-89 avec le sien quatorze minutes plus tard (3b5ce9a, 22:36). Le 2026-12-10, FEAT-89 a dû renuméroter son ADR en 0034, 0033 étant pris entre-temps par TEC-83 (a3ccb4d : fichier, `decisions.md` et `plan.md` retouchés).
- Attendu : un ADR créé par une skill prend un numéro qu'aucun autre chantier n'a déjà pris, et ce numéro est visible des autres chantiers dès sa création, pas seulement à la fin de l'étape qui l'a créé.
- Impact : tout projet où plusieurs chantiers avancent en parallèle (ce dépôt en a couramment cinq à dix ouverts). Gravité moyenne : rien n'est perdu, mais la collision se découvre tard (à l'acceptation ou à la clôture) et coûte une renumérotation à la main, sans commande pour la faire (FEAT-53/F7).
- Source : commits 89e2340, 3b5ce9a et a3ccb4d ; limite documentée dans `site/reference/limites.md` (« La numérotation ne voit que l'arbre courant et les branches déjà récupérées dans le dépôt local »).

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Deux clones d'un même dépôt nu, un chantier ouvert dans chacun. Dans le clone A, `/atelier:plan` lance `atelier adr new` (numéro NNNN) au début de la discussion du plan ; l'ADR n'est commité et poussé qu'avec le plan, à la fin. Pendant ce temps, dans le clone B, `atelier adr new` donne le même NNNN : soit B a récupéré le remote avant le push de A (l'ADR de A n'existe encore que dans le clone A), soit B n'a pas récupéré le remote depuis ce push. Reproduit en local : oui. La collision n'apparaît qu'à `atelier adr accept --check` ou à `atelier close-check`, et seulement si la branche de l'autre a été récupérée entre-temps.

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance : forte sur les deux trous ; moyenne sur la part de chacun dans le cas observé (l'heure du push de 89e2340 n'est pas connue).
- `atelier adr new` calcule le numéro sur l'arbre courant et sur toutes les branches locales et distantes connues (`nextAdrNumber` et `otherBranchesPaths`, `lib/cli/adr.mjs`) : un ADR pas encore poussé, ou poussé mais pas encore récupéré, lui est invisible.
- Premier trou, le numéro n'est pas réservé : un ADR créé pendant une étape n'est commité et poussé qu'à la fin de l'étape (`/atelier:plan` §5 : « commités avec le plan, dans le même commit » ; `/atelier:new` : avec la spec au §7 ; `/atelier:sign` : avec la spec). La fenêtre dure toute la discussion. Les deux ADR 0032, commités à quatorze minutes d'écart à la fin de deux plans, ont très probablement été numérotés pendant que l'un et l'autre n'existaient qu'en local : un fetch n'aurait rien vu.
- Second trou, le remote n'est pas récupéré : aucune skill ne lance `git fetch` avant `atelier adr new` ni avant `atelier adr accept` (`skills/plan`, `review`, `new` §4, `close`, `sign`, `adr`, `templates/decisions.md`). Seul `/atelier:new` récupère le remote, avant `atelier next-id`.
- L'identifiant d'un chantier, numéroté de la même façon, n'a plus connu de collision depuis que `/atelier:new` récupère le remote avant `next-id` et pousse la spec aussitôt (réservation).

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Corriger les deux causes, comme pour l'identifiant d'un chantier : récupérer le remote juste avant de numéroter, puis réserver le numéro en poussant l'ADR aussitôt créé.

- **Recette unique**, écrite une fois dans `/atelier:plan` §5 étape 3 (déjà la référence de création d'un ADR, à laquelle `/atelier:review` renvoie), et à laquelle renvoient `/atelier:new` §4, `/atelier:sign` (ADR créé à la relecture), `/atelier:close` (SPIKE, et renumérotation d'un ADR en double, qui applique les étapes 1 à 3 au nouveau fichier puis garde son commit `renumber`) et `templates/decisions.md` (ADR décidé en cours de chantier, par exemple au build) :
  1. Récupérer le remote du dépôt qui porte les ADR : `GIT_TERMINAL_PROMPT=0 git fetch --quiet '<remote>'` avec `project.remote` d'`atelier remote --json` ; en compagnon (`mode` vaut `companion` dans `atelier status --json` ; si `companion` d'`atelier remote --json` vaut alors `null`, s'arrêter et relayer `companionProblem`), `GIT_TERMINAL_PROMPT=0 git -C "<atelierRoot>" fetch --quiet '<remote>'` avec `companion.remote`, jamais le remote du projet. Le remote vient de la CLI, jamais d'une sortie de git (ADR 0026) ; le fetch, commande qui agit, reste dans la skill (ADR 0026). Remote `null` : pas de fetch, selon la règle de `/atelier:new` §3 (sans rien dire s'il n'y a aucun remote ; sinon, relayer `push.message` et dire que le numéro peut entrer en collision). Fetch en échec : le signaler (même risque) et poursuivre, sans bloquer.
  2. `atelier adr new <slug> '<titre>'`.
  3. Réserver le numéro : commiter aussitôt l'ADR proposé tel que créé, seul, par `atelier commit-docs <ID> 'propose ADR NNNN' "<chemin rendu par atelier adr new>"` (jamais tout le dossier `adr/`, qui emporterait les brouillons d'autres ADR), puis, en projet, le pousser avec `project.push.args` d'`atelier remote --json`, selon les règles de `/atelier:new` §7 (en compagnon, `commit-docs` pousse déjà). Si le push n'a pas lieu ou échoue, le dire : le numéro n'est pas réservé. Le contenu de l'ADR et la ligne `- Portée : projet, ADR NNNN` de `decisions.md` se rédigent ensuite ; ils partent avec le commit de l'étape quand celui-ci nomme `adr` (plan, new, sign), sinon (review, build, entre deux étapes) par `atelier commit-docs <ID> 'ADR NNNN draft' "<ADR>" "<dossier du chantier>/decisions.md"`, poussé de la même façon.
  4. Un ADR réservé dont on ne veut plus se rejette par `/atelier:adr` ; il ne se supprime jamais (ADR 0014 ; son numéro reste un trou).
- **`/atelier:adr`** : avant le contrôle de forme (`atelier adr accept NNNN --check`), un seul fetch, selon l'étape 1, valable pour toute la commande (relances de `--check` et acceptation finale comprises).
- **Site** : `site/reference/limites.md` (section de la numérotation des ADR) dit que les skills récupèrent le remote avant de numéroter et d'accepter un ADR et poussent l'ADR dès sa création, et ce qui reste invisible : un ADR pas encore poussé au moment du fetch, ou tout le remote quand le fetch n'a pas lieu (échec, pas de remote choisi) ou que son refspec ne couvre pas les branches (clone `--single-branch`). `site/projet/pret-pour-ia.md` (paragraphe du numéro) mentionne la réservation.
- Version du plugin : `npm run version:patch`.
- Pas de données à réparer : les ADR déjà numérotés ne bougent pas.

- **ADR 0047** proposé, qui remplace l'ADR 0023 et réénonce la règle de numérotation avec la récupération et la réservation ; accepté par `/atelier:adr 0047` avant la clôture.

Fichiers touchés : `plugins/atelier/skills/{plan,review,new,sign,close,adr}/SKILL.md`, `plugins/atelier/templates/decisions.md`, `site/reference/limites.md`, `site/projet/pret-pour-ia.md`, `plugins/atelier/.claude-plugin/plugin.json` (version).

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
Ces critères portent sur des consignes en prose et sur le site : ils se vérifient en revue, par une recherche dans les fichiers, pas par un test automatique (`tdd: no`).

- [ ] AC-1 : Étant donné les skills, agents et templates du plugin, quand on cherche chaque consigne qui fait créer un ADR (`grep -rn "adr new" plugins/atelier/skills plugins/atelier/agents plugins/atelier/templates`, plus les mentions « crée l'ADR » et « créé un ADR »), alors chacune applique la recette du §4 ou y renvoie. Vérifié en revue.
- [ ] AC-2 : Étant donné la recette, quand on la lit, alors elle fait récupérer le remote avant `atelier adr new`, avec la forme `GIT_TERMINAL_PROMPT=0 git fetch --quiet '<remote>'` (et `git -C "<atelierRoot>"` en compagnon), le remote étant `project.remote` ou `companion.remote` d'`atelier remote --json`. Vérifié en revue.
- [ ] AC-3 : Étant donné la recette, quand l'ADR vient d'être créé, alors elle le fait commiter seul (le chemin rendu par `atelier adr new`) par `atelier commit-docs <ID> 'propose ADR NNNN'` et, en projet, pousser par `project.push.args`, avant toute rédaction de son contenu ; elle dit de signaler un push absent ou en échec (numéro non réservé), de commiter le contenu rédigé quand le commit de l'étape ne nomme pas `adr`, et de rejeter (jamais supprimer) un ADR réservé dont on ne veut plus. Vérifié en revue.
- [ ] AC-4 : Étant donné un remote `null` ou un fetch en échec, quand la recette s'applique, ou un compagnon (`mode` à `companion`) inutilisable, alors ses consignes suivent `/atelier:new` §3 (compagnon inutilisable : arrêt) (aucun remote : rien à dire ; sinon relais de `push.message`) et signalent le risque de collision, sans bloquer ni choisir un remote à la place de l'utilisateur. Vérifié en revue.
- [ ] AC-5 : Étant donné `/atelier:adr`, quand il contrôle puis accepte un ADR, alors il a récupéré le remote une fois, avant le premier `atelier adr accept NNNN --check`. Vérifié en revue.
- [ ] AC-6 : Étant donné les consignes modifiées, quand on les relit, alors aucune ne nomme `origin` ni ne déduit un remote ou une forme de push d'une sortie de git (ADR 0026). Vérifié en revue.
- [ ] AC-7 : Étant donné le site, quand on lit `site/reference/limites.md` et `site/projet/pret-pour-ia.md`, alors ils décrivent le fetch, la réservation par push et les cas qui restent invisibles listés au §4 ; `npm run build` dans `site/` passe. Vérifié en revue et par le build.
- [ ] AC-8 : Étant donné l'ADR 0047, quand le chantier se clôt, alors il est accepté par `/atelier:adr` et l'ADR 0023 est dans `docs/adr/superseded/`. Vérifié par `atelier close-check`.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Dépend de TEC-96, qui apporte `atelier remote --json` et la prose de `/atelier:new` §3 et §7 à laquelle la recette renvoie : construire après sa fusion.
- Hors périmètre : faire faire le fetch ou le push par `atelier adr new` lui-même (contraire à l'ADR 0026, qui laisse aux skills les commandes git qui agissent) ; deux chantiers qui numérotent dans la même minute, entre le fetch et le push de l'autre : fenêtre réduite à quelques secondes, non traitée ; la commande de renumérotation (FEAT-53/F7).
- Contournement d'ici là : lancer `git fetch` avant de créer un ADR, et pousser l'ADR dès sa création.
- Choix de Didier (2026-12-10) : réserver le numéro par un push immédiat, en plus du fetch (relecture SD1 : le fetch seul ne couvrait probablement pas le cas observé) ; relecture SD8 à SD13 intégrées (détection du compagnon par `mode`, renumérotation de `close`, commit du seul fichier créé, commit du contenu hors plan/new/sign, rejet plutôt que suppression, ADR 0047).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: no` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
