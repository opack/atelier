# Décisions : FEAT-109 Rendre les relectures obligatoires

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : chaque relecture prescrite est exigée par la commande qui clôt l'étape
- Contexte : la spec de FEAT-89 a été signée sans relecture ; aucune relecture par un sous-agent n'est vérifiée par la CLI (Didier).
- Écarté : un EPIC, parce qu'un seul mécanisme (trace, enregistrement, contrôle) sert toutes les étapes.
- Conséquence : `sign`, `freeze-tests`, `set-reviewed` et `adr accept` refusent sans trace de l'étape en cours.
- Portée : projet, ADR 0035

## 2026-12-09 : la trace prouve au moins un passage du relecteur, pas plus
- Contexte : Didier vise l'oubli, pas la triche.
- Écarté : preuve du traitement des points ou archive de la relecture, parce que la relecture de spec n'est pas archivée (décision du 2026-11-28) et que l'oubli n'en demande pas tant.
- Conséquence : une relecture de spec sur une version antérieure du brouillon suffit ; pour les tranches, un passage dans la tranche en cours.

## 2026-12-09 : test-reviewer relit les tests dans tous les niveaux de supervision
- Contexte : en `full`, la relecture de l'utilisateur ne se prouve pas.
- Écarté : garder l'utilisateur seul relecteur en `full`, parce que le mode le plus exigeant donnerait moins de garanties que `light`.
- Conséquence : en `full`, la relecture de l'utilisateur s'ajoute à celle de `test-reviewer`.

## 2026-12-09 : la trace s'enregistre par une commande de la CLI, pas par un hook
- Contexte : dans les fils de Projet, le plugin n'est pas chargé et ses hooks ne tournent pas.
- Écarté : un hook `SubagentStop`, parce qu'il n'écrirait jamais de trace dans les fils, où toutes les commandes gardées seraient refusées ; hook plus commande en secours, parce que deux mécanismes à coder pour une garantie à peine meilleure contre l'oubli.
- Conséquence : la skill lance la commande d'enregistrement juste après chaque passage du relecteur.

## 2026-12-09 : l'ADR 0036 remplace l'ADR 0019 pour le relecteur de tests (relecture de spec, SB1)
- Contexte : l'ADR 0019 réserve en `full` la relecture des tests à l'utilisateur seul, sans trace du relecteur ; la spec lance `test-reviewer` à tous les niveaux avec une trace.
- Écarté : ne rien changer en `full`, parce que le niveau le plus exigeant serait le seul sans preuve de relecture des tests.
- Conséquence : en `full`, les corrections directes de `test-reviewer` sont soumises à l'utilisateur, qui relit ensuite les tests.
- Portée : projet, ADR 0036

## 2026-12-09 : la trace vit dans l'en-tête de la spec, effacée par les commandes quand elle devient sans objet (relecture de spec, SD2, SD3, SD5)
- Contexte : une date au jour près ne dit pas si une relecture suit une réouverture du même jour ; l'empreinte de la spec n'avait aucun rôle ; la trace d'un ADR n'avait pas de place.
- Écarté : comparer des dates, parce que fragile ; ranger la trace d'un ADR dans l'ADR (figé une fois accepté) ou dans `decisions.md` (contraire à l'ADR 0003).
- Conséquence : `reopen-tests` et le passage de tranche effacent les traces ; les commandes gardées vérifient seulement leur présence ; l'empreinte est retirée.

## 2026-12-10 : une revue du chantier périmée exige une nouvelle section postérieure au commit revu (relecture de spec, SD12)
- Contexte : une section « chantier » existe dès la première revue du chantier ; du code commité ensuite se réenregistrerait sans nouveau passage du reviewer.
- Écarté : documenter la limite, parce que la rigueur est le but du chantier et que la correction coûte une vingtaine de lignes.
- Conséquence : `set-reviewed` exige une section dont le commit revu est postérieur au `reviewed_commit` déjà enregistré (AC-22) ; `reopen-tests` efface aussi la trace du surapprentissage (SD11) ; les titres sans portée des chantiers en cours se renomment à la main (SD10).

## 2026-12-10 : choix du plan (proposition du planner, validée par Didier)
- Contexte : questions laissées au plan et manques relevés par le planner.
- Commande `atelier record-review <relecteur> [--adr NNNN]`, quatre champs d'en-tête (`spec_reviewed_at`, `tests_reviewed_at`, `overfit_checked_at`, `adrs_reviewed`). Écarté : un champ composé unique, plus lourd à protéger et à effacer.
- Titres de `review.md` lus avec tolérance : `Revue[ N] : <portée>[ : <date>]`. Écarté : une forme stricte, qui casserait des tests existants sans gain.
- `adr accept --check` n'exige pas la trace (la skill le lance avant la relecture) ; seule l'acceptation réelle l'exige.
- Tranche 2 (migration des tests existants) et tranche 10 (skills, site, version) en « TDD : non ».
