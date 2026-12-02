---
description: Conçoit le chantier actif à partir de sa spec signée — approche, fichiers touchés, découpage en tranches — et écrit plan.md après validation.
---

# Concevoir le chantier

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.
>
> Sujets de commit : `atelier conventions commit <prefix> <scope> <ID> '<description>'` les construit selon la convention du projet (`commitFormat`) ; ne compose jamais un sujet toi-même. Passe-le à git par l'entrée standard, sans interprétation par le shell : `atelier conventions commit … | git commit -F -`, la description entre apostrophes (une apostrophe s'y écrit `'\''`). Si la commande sort en erreur, git n'enregistre rien (message vide) : rapporte son message. Les commits de documents prennent le prefix `docs` et le scope `work-items`.

## 1. Préalables

- `atelier status --json` : il faut une spec **signée**. Sinon, arrête-toi et indique `/atelier:sign`.
- Recommande à l'utilisateur d'être en **mode plan** pendant cette étape si ce n'est pas le cas.
- **Ne modifie aucun fichier hors du dossier du chantier** pendant la conception.

## 2. Analyser

Lis la spec, le journal de décisions s'il existe, puis le code concerné. Appuie-toi sur ce qui existe (conventions, utilitaires, couches) plutôt que d'inventer.

## 3. Proposer

Présente, de façon concise :
- **Approche** : la solution recommandée. S'il existe un vrai choix, 2 ou 3 options au plus, avec ta recommandation et pourquoi.
- **Fichiers et couches touchés.**
- **Tranches** : chacune livrable seule, relisible en moins de 15 minutes ; indique les `AC-x` couverts par chaque tranche. Chaque `AC` doit être couvert par au moins une tranche. Le cycle tests → build → revue tourne **par tranche**, dans l'ordre du plan : ordonne-les pour que chacune s'appuie sur des tranches déjà revues.
- **TDD par tranche** : pour chaque tranche, propose la décision TDD (oui / non) avec ta recommandation, selon les mêmes repères que `/atelier:new` §5 : paires entrée / sortie vérifiables → oui ; doc, config, version, texte → non. Le `tdd` du chantier est la valeur par défaut ; « TDD : oui » exige au moins un `AC`. C'est l'utilisateur qui décide.
- **Risques** et parades ; zones critiques (paiement, concurrence, règles de sécurité, autorisation, migrations) à relire ligne à ligne.
- **Ce qui manque dans la spec**, si la conception révèle un trou : propose un amendement (`/atelier:amend`) plutôt que de le combler en silence.

**FEAT ou REF trop grand** : si le découpage produit des tranches qui ne tiennent pas dans un seul chantier (plusieurs PR, livrables indépendants), signale que le périmètre a la taille d'un EPIC et propose de l'organiser ainsi, sans forcer.

**EPIC** : on ne conçoit pas d'implémentation mais un découpage en chantiers (lots) : pour chaque lot, son type envisagé, son ordre, ses dépendances pressenties et les AC globaux qu'il couvre. Chaque AC global doit être couvert par au moins un lot.

Attends que l'utilisateur challenge et valide.

## 4. Écrire

1. `atelier template plan` (pour un EPIC : `atelier template plan-epic`) → `plan.md` dans le dossier du chantier, rempli avec la version validée. Les tranches sont les entrées numérotées de premier niveau de la section `## Tranches` (`1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non`) : atelier y lit leur nombre. Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
2. Hors EPIC, lance `atelier check-plan` avant de commiter le plan. Sortie 2 : des problèmes sont listés, corrige le plan avec l'utilisateur et relance. Quand la commande écrit `slice_tdd` dans la spec (d'après la tranche 1), commite la spec avec le plan, dans le commit du plan (4.).
3. Pour chaque choix tranché pendant la discussion : une entrée datée dans `decisions.md` (créé depuis `atelier template decisions` s'il n'existe pas), avec l'option écartée et la raison.
4. Commite, description `plan`.
5. Le plan d'un EPIC s'écrit une fois puis reste tel quel : les écarts vont dans `decisions.md`, la confrontation prévu / réalisé dans le bilan de clôture.
6. Suite : pour un EPIC, fusionner sa branche dans sa `baseBranch` (`atelier status --json` : en général la branche par défaut, la branche d'intégration du parent pour un sous-EPIC d'un EPIC à branche d'intégration), puis ouvrir les lots avec `/atelier:new` (`rel_parent: <ID>`). Pour un EPIC à branche d'intégration (`integration_branch: yes`), ne la fusionne pas : passe sur `epic/<nom du dossier du chantier>` (soit `epic/<ID>-<slug>`, le nom que calcule atelier ; crée-la depuis `HEAD` si elle n'existe pas), puis lance `atelier use <ID>` si `branch:` ne la porte pas déjà (la branche d'intégration n'est pas forcément celle où la spec a été écrite), puis commite et pousse la spec si `branch:` a changé, selon les règles de `/atelier:use`, et pousse la branche (`git push -u <remote> <branche>`) ; elle est la branche d'intégration dont partent les lots, et ne rejoindra sa `baseBranch` qu'à la clôture de l'EPIC, par une seule PR. Sinon, pour la tranche 1 : `/atelier:write-tests` si `testDrivenPhase` (`atelier status --json`) vaut `writing-tests` (TDD de la tranche 1), sinon `/atelier:build`. Conseille de repartir d'un contexte propre : le plan porte la mémoire, pas la conversation.
