# Glossaire

| Terme | Définition |
|---|---|
| **AC (critère d’acceptation)** | *Acceptance Criterion* : condition vérifiable qui dit quand le chantier est réussi, au format « Étant donné…, quand…, alors… ». Numéroté (`AC-1`) et couvert par au moins un test, dont le nom finit par l’étiquette `[<ID> AC-1]` (hors compagnon ; en compagnon, le lien est écrit dans le `plan.md` du chantier). Voir [Nomenclature des identifiants](./nomenclature). |
| **ADR** (Architecture Decision Record) | Fiche qui consigne une décision qui s’impose aux chantiers suivants : contexte, décision, alternatives rejetées, conséquences. Son état est donné par son emplacement : proposé dans `adr/` du chantier, rejeté dans `adr/rejected/`, en vigueur à la racine de `docs/adr/`, remplacé dans `docs/adr/superseded/`. L’utilisateur l’accepte par `/atelier:adr` ; un ADR en vigueur ne s’amende pas, un nouvel ADR le remplace. Cité par son numéro. Voir [Les ADR](../projet/pret-pour-ia#les-adr). |
| **Amendement** | Modification d’une spec après signature (`/atelier:amend`) : entrée datée dans la section « Amendements », éditions ciblées, nouvel accord humain. |
| **Bilan** | `report.md` : synthèse écrite à la clôture (livré vs spécifié, choix, code principal, pistes écartées, dette assumée, suites, verdict). Sert d’historique. |
| **Commit revu** | Commit sur lequel porte la revue (`reviewed_commit`). La clôture vérifie qu’aucun code n’a changé depuis. |
| **Chantier** | Unité de travail identifiée (`FEAT-412`), de la spec au bilan. Un chantier = un dossier, une branche, une PR. |
| **Compagnon** (dépôt) | Dépôt git à part, un par dépôt du projet, qui porte la configuration, les chantiers et les décisions d’atelier d’un dépôt où l’on ne peut rien ajouter. Retrouvé par le registre. Voir [Le dépôt compagnon](../projet/compagnon). |
| **Débrayage** | Levée tracée du blocage avant signature, réservée à l’urgence de production. |
| **Gel des tests** | En TDD, moment où les tests commités deviennent non modifiables par l’agent (`tests_commit`). |
| **Journal de décisions** | `decisions.md` : une entrée datée par décision prise pendant le chantier. |
| **Regel** | Nouveau gel des tests après une réouverture, tracé dans la spec. |
| **Point de relecture** | Remarque d’un sous-agent de relecture, avec un identifiant stable : préfixe et numéro, continus sur tout le chantier. Revue de code : `RB1` (bloquant), `RD1` (à discuter), consignés dans `review.md`, jamais réutilisés ; relecture de spec : `SB1`, `SD1` ; relecture d’un ADR proposé : `AB1`, `AD1` ; surapprentissage : `OB1`, `OD1` ; ceux des relectures de spec, d’ADR et de surapprentissage ne sont suivis que s’ils sont cités dans la spec ou `decisions.md`. Prochains numéros : `atelier review-ids`. On le cite dans la conversation, les commits, la spec, `decisions.md` et le bilan. Voir [Nomenclature des identifiants](./nomenclature). |
| **Portée projet** | Décision d’un chantier qui s’impose aux suivants : son entrée de `decisions.md` porte la ligne `- Portée : projet, ADR NNNN`, et l’ADR est accepté ou rejeté avant la clôture. |
| **Porte** | Contrôle à passer pour changer d’étape : automatique (types, lint, tests, complétude) ou humaine (signature, verdict). |
| **Registre (des compagnons)** | `~/.claude/atelier/companions.json` : associe des clés de remote à des chemins de compagnons. |
| **Revue** | Passage du sous-agent relecteur indépendant, relancé après chaque correction jusqu’à ce que chaque point ait un traitement ; consignée dans `review.md`. **Revue de tranche** : le diff de la tranche, ligne à ligne ; sa validation fait passer à la tranche suivante. **Revue du chantier** : après la dernière tranche, transversale. Obsolète dès que du code est commité ou la spec amendée après le commit revu. |
| **Signature** | Validation humaine qu’une spec suffit pour lancer le chantier. |
| **Spec** | Document qui décrit l’intention du chantier : quoi, pourquoi, comment on saura que c’est réussi. |
| **Spike** | Exploration bornée dans le temps ; code jetable, retiré avant la clôture (le code n’est jamais fusionné, le chantier l’est) ; livrable = une réponse. |
| **Suite** | Travail ou vérification laissé à faire par un chantier clos, `F1`, `F2`… dans la section « Suites » de son bilan ; citée `FIX-22/F1` depuis un autre chantier ([nomenclature](./nomenclature)). Ouverte ; en cours quand un chantier non abandonné la cite dans `rel_origin` ; fermée quand ce chantier est `done` dans la branche courante, ou par un sous-élément « faite » ou « écartée » daté, écrit à la main ou par `/atelier:follow-ups` (« écarte FIX-22/F1 : raison ») ; `atelier follow-ups` liste celles qui restent. |
| **Surapprentissage** | Implémentation qui fait passer les tests sans résoudre le problème (valeurs codées en dur, cas particuliers). |
| **TDD** | Développement piloté par les tests : tests écrits, échoués et commités avant l’implémentation. Décidé chantier par chantier. |
| **Test de caractérisation** | Test qui fige le comportement actuel d’un code avant de le restructurer. |
| **Test de non-régression** | Test qui reproduit un bug : rouge avant la correction, vert après. |
| **Traitement** | Sort d’un point de revue, écrit dans la colonne « Traitement » de `review.md` ; la cellule commence par un mot-clé : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Sans mot-clé, le point est ouvert : `set-reviewed` et `close-check` refusent. |
| **Trace de relecture** | Preuve qu’un relecteur est passé pour l’étape en cours, écrite par `atelier record-review` dans l’en-tête de la spec (une date, ou le numéro d’un ADR relu), jamais le contenu de la relecture ; pour la revue de code, la section `## Revue N : <portée> : <date>` de `review.md`. La commande qui clôt l’étape l’exige. Voir [Des relectures exigées par la CLI](../fondations/supervision#des-relectures-exigees-par-la-cli). |
| **Tranche** | Morceau de chantier livrable seul, relisible en moins de 15 minutes, numéroté dans `plan.md`. Unité du cycle : ses tests, son implémentation et sa revue se font à part, dans l’ordre du plan. La tranche en cours est dans l’en-tête de la spec (`slice`) ; chaque tranche déclare son TDD (`TDD : oui` ou `TDD : non`) dans le plan. |
| **Verdict** | Décision humaine finale à la clôture : accepté, accepté avec exceptions, refusé. |
| **Voie rapide** | Enchaînement court pour les corrections de bugs. |
