# Décisions : FEAT-52 Dépôt compagnon

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-02 : un seul FEAT de 11 tranches
- Contexte : le planner signale une taille d'EPIC et propose aussi deux FEAT (cœur de la CLI, puis skills, init et site).
- Écarté : deux FEAT, parce que la spec est signée et que les tranches 2 à 8 dépendent toutes de la résolution des racines.
- Conséquence : un fil de pilotage et un fil par tranche, séquentiels.

## 2026-12-02 : la configuration résolue porte `atelierRoot`
- Contexte : faire passer la racine d'atelier dans tout le code.
- Écarté : un objet `roots` à la place de `projectRoot`, parce que le diff serait énorme et que des tests figés (`readWorkItem`) casseraient.
- Conséquence : `projectRoot` désigne la racine du code ; les lectures de documents passent par `atelierRootOf`.

## 2026-12-02 : commandes `atelier companion register|setup` et `atelier commit-docs`, champ `reviewed_companion_commit`
- Contexte : choix laissés au plan par la spec (§4).
- Écarté : une commande unique d'installation, parce que la copie neuve n'a besoin que de `setup`.
- Conséquence : `register` inscrit la clé de chaque remote du dépôt (alias) ; `commit-docs` ne prend que des chemins du dossier du chantier (modèle d'ADR de FEAT-53).

## 2026-12-02 : registre en objet JSON plat, jamais lu comme vide s'il est cassé (tranche 1)
- Contexte : forme du registre, que l'utilisateur édite à la main pour retirer une entrée.
- Écarté : un objet enveloppe (`{ "companions": … }`) ou une liste, parce que la clé seule suffit et que l'objet plat `{ clé: chemin }` est le plus simple à éditer.
- Conséquence : `parseRegistry` lève une erreur sur un JSON invalide ou une autre forme (plutôt qu'un retour `{ error }`) ; `register` refuse alors sans écrire. Clés des remotes dédoublonnées.

## 2026-12-02 : chemins canoniques pour le compagnon (OB1, OD1, OD3)
- Contexte : overfit-checker de la tranche 1 : un lien symbolique (macOS `/var` → `/private/var`) contournait le refus d'un compagnon dans le projet ; `register` lisait le dossier courant plutôt que `CLAUDE_PROJECT_DIR` ; `..atelier` passait pour un parent.
- Écarté : une comparaison de textes de chemins, parce qu'elle laisse écrire dans le dépôt du client sans erreur.
- Conséquence : `canonicalPath` (realpath de l'ancêtre existant le plus proche, plus le reste) sert aux comparaisons et resservira en tranche 2 ; la zone interdite est la racine git (`--show-toplevel`) de la racine trouvée par `findProjectRoot` (RB1). Le registre garde le chemin tel que donné, rendu absolu (RD2 de la revue 1 : un chemin canonique `/private/var/…` sur macOS ferait échouer les tests et surprendrait l'utilisateur) ; toute comparaison canonise ses deux côtés.

## 2026-12-02 : `remoteKey` sans secret dans l'hôte (OD4), `insteadOf` non appliqué (OD2)
- OD4 : un hôte qui garde `@` ou `:` (mot de passe avec `/` non encodé) donne `null`, pour ne jamais écrire un secret dans le registre.
- OD2 écarté : appliquer `url.<base>.insteadOf` coûterait un appel git par remote, au-delà de la borne de performance de la spec ; un clone écrit avec un alias d'URL s'enregistre par alias de registre. Limite à documenter dans la page du compagnon (tranche 11).
