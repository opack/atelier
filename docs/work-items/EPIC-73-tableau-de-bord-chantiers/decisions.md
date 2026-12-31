# Décisions : EPIC-73 Vue d'ensemble des chantiers

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-07 : la page est un instantané en lecture seule, la future app de gestion consomme son modèle JSON
- Contexte : crainte d'une mini-bibliothèque SVG, de composants et d'un mini-framework JS ; souhait d'une page interactive et qui se rafraîchit.
- Écarté : rendre la page évolutive (Vue recopié dans le plugin, rafraîchissement, mode surveillance), parce qu'un fichier statique ne peut ni agir ni se rafraîchir : ce serait construire le front de l'app de gestion sur une fondation à jeter. La valeur est dans les règles et les données de la CLI (ADR 0002), que l'app reprendra par le contrat de l'AC-17.
- Conséquence : amendement du 2026-12-07 (renommage en `overview`, AC-17, rafraîchissement hors périmètre) ; pas de framework, JavaScript de page limité à la recherche et à l'âge calculé à l'affichage.

## 2026-12-07 : `atelier overview` plutôt que `dashboard`
- Contexte : « dashboard » promet un écran vivant.
- Écarté : `status --all`, parce que `status` décrit le chantier actif et sa prochaine étape, appelé par les hooks et le bandeau ; `board`, qui promet un kanban manipulable ; `report`, qui désigne déjà le bilan.
- Conséquence : `atelier overview --json` / `--html`, skill `/atelier:overview`, « vue d'ensemble » dans les textes.

## 2026-12-07 : graphe en SVG calculé à la génération, sans bibliothèque
- Contexte : l'AC-2 demande un graphe.
- Écarté : Mermaid ou une bibliothèque recopiée, parce que dépendance et poids ; un arbre indenté, parce que ce n'est pas un graphe.
- Conséquence : mise en couches simple, sans réduction des croisements ; la liste texte des relations est la référence des tests, le SVG n'est vérifié que sur sa structure.

## 2026-12-07 : le modèle ne porte que des données et des codes, aucun texte affiché
- Contexte : le modèle est un contrat pour d'autres consommateurs et la page sera traduite.
- Écarté : des phrases françaises dans le JSON, parce qu'elles lient le contrat à une langue et à la page.
- Conséquence : causes, natures et raisons d'indisponibilité en codes ; textes dans `TEXTS` de la page et dans la sortie texte de `list` ; noms d'auteur seulement, jamais d'adresse.

## 2026-12-07 : le contrat de données est posé au lot 2, avec la page
- Contexte : AC-17 ; le lot 1 ne livre que `list --ready`.
- Écarté : `overview --json` dès le lot 1, parce que la forme serait figée avant que la page ait montré ses besoins.
- Conséquence : le JSON de `--ready` a dès le lot 1 la forme de la section `ready` ; chaque lot suivant ajoute une section sans changer `schemaVersion`.

## 2026-12-07 : huit lots ; suites à part, historique avant refs supprimables, incohérences en deux lots
- Contexte : découpage de la spec (§2) en cinq livrables.
- Écarté : suites dans le lot de la page, parce que leur lecture dans l'arbre de la branche de référence est un mécanisme à relire seul ; refs supprimables avec les autres incohérences, parce que l'AC-12 est la règle git la plus risquée et réutilise le commit de fusion trouvé par l'historique.
- Conséquence : après le lot 2, les lots 3, 4, 5 et 7 avancent en parallèle ; TDD oui pour les lots 1 à 7, mixte pour le lot 8.

## 2026-12-07 : une configuration invalide est ignorée et signalée, sans sortie en erreur
- Contexte : AC-8 et AC-9 ne disent pas si `--ready` échoue sur une limite invalide ou un EPIC inconnu.
- Écarté : sortie en erreur, parce qu'une coquille dans la configuration empêcherait de générer la page, contre l'esprit de « rien ne bloque ».
- Conséquence : message clair sur stderr, code 0, message repris par la page ; un EPIC inconnu est signalé et le reste de l'ordre s'applique (lot 1).

## 2026-12-07 : la branche de référence, quand c'est la branche courante, se lit dans l'arbre commité de `HEAD`
- Contexte : sans remote, la branche de référence peut être la branche courante, dont l'index prend l'arbre de travail.
- Écarté : l'arbre de travail, parce que deux générations sans commit entre elles différeraient et que la page locale divergerait de la page publiée (« git est la seule source »).
- Conséquence : écrit dans l'ADR du lot 1.

## 2026-12-07 : l'arrêt d'un chantier se juge dans la page, à l'affichage
- Contexte : l'AC-13 calcule l'âge à l'affichage, mais la liste des chantiers à l'arrêt en dépend.
- Écarté : un amendement, parce que l'AC-13 l'implique déjà ; un calcul à la génération, parce que la page publiée vieillit entre deux pushes.
- Conséquence : le modèle porte la date du dernier commit de chaque chantier commencé et le seuil ; `list --problems` juge à l'heure de la commande (lot 4).

## 2026-12-07 : un débrayage est oublié si son chantier est clos selon la version que montre `atelier list`
- Contexte : AC-14 ne dit pas dans quel arbre juger « clos ».
- Écarté : l'arbre de la branche de référence, parce qu'un chantier clos sur sa branche pas encore fusionnée garderait un débrayage qui ne sert plus.
- Conséquence : même règle que « Commencé, non commencé » du cadre (lot 4).

## 2026-12-07 : `--html [chemin]`, `.atelier/overview.html` par défaut
- Contexte : le mode injecté écrit dans `site/public/atelier/`, la spec ne prévoit que `.atelier/`.
- Écarté : un chemin fixe, parce qu'il interdit le mode injecté.
- Conséquence : option posée au lot 2, utilisée par le workflow du lot 8.

## 2026-12-08 : FEAT-100 s'insère après FEAT-86, avant les lots 5 et 6
- Contexte : le nettoyage des branches locales (FEAT-100, `atelier branches`) a besoin de la règle de l'AC-12 et de la recherche du commit de fusion ; amendement du 2026-12-08. Le plan de l'EPIC reste tel quel, l'écart est noté ici.
- Écarté : laisser FEAT-91 signaler sans supprimer, parce qu'après une fusion par squash l'utilisateur supprime à la main par `git branch -D`, sans aucune protection.
- Conséquence : FEAT-100 dépend de FEAT-86 et avance en parallèle de FEAT-87 ; FEAT-90 (lot 5) réutilise sa recherche du commit de fusion au lieu de la créer ; FEAT-91 (lot 6) dépend de FEAT-89 et FEAT-100, applique la règle de FEAT-100 aux refs distantes (sans les exclusions propres au local) et affiche le verdict ; FEAT-93 dépend aussi de FEAT-100.

## 2026-12-09 : la vérification croisée plan d'EPIC ↔ `rel_parent` va au lot 4 (FEAT-89), la colonne « Chantier » à FEAT-108
- Contexte : FEAT-107 (titres de session) prévoyait une colonne « Chantier » dans le tableau des lots du plan d'un EPIC, remplie par `/atelier:new`, et une vérification croisée entre cette colonne et les `rel_parent` des enfants. Cette vérification fait double emploi avec `atelier list --problems` du lot 4.
- Écarté : laisser le tout à FEAT-107, parce que la colonne ne lui sert qu'à trouver le lot d'un chantier et qu'on aurait eu deux canaux pour les incohérences ; tout mettre dans FEAT-89, parce que FEAT-107 attendrait alors la fin du lot 4.
- Conséquence : FEAT-108 « Lier les lots d'un EPIC à leurs chantiers », sans parent, ajoute la colonne, la commande qui écrit sa cellule, le passage par `/atelier:new` et le remplissage des EPIC ouverts. FEAT-89 (lot 4) ajoute à ses incohérences, hors des AC de l'EPIC : un chantier cité au plan dont le `rel_parent` n'est pas l'EPIC, un chantier cité par deux lots et un enfant absent du plan. FEAT-89 et FEAT-107 dépendent de FEAT-108. Le plan de l'EPIC reste tel quel, l'écart est noté ici.

## 2026-12-24 : lot 10, FEAT-143, tableaux exploitables dans la page
- Contexte : la page ne permet ni de compter, ni de trier, ni de filtrer les chantiers et les suites ; le filtre renvoyé par FEAT-87 au lot 4 ou 7 n'a été repris par aucun des deux.
- Décision (utilisateur) : un lot ajouté, numéroté 10 à la main (la CLI proposait 9), parce que le lot 9 est déjà pris par FEAT-117 sur sa branche, pas encore fusionnée. Les deux lots sont indépendants et peuvent être menés dans n'importe quel ordre.
- Conséquence : d'ici la fusion de FEAT-117, le plan passe du lot 8 au lot 10 ; à la fusion du second des deux, garder les deux lignes, le lot 9 avant le lot 10.
- Conséquence : le JavaScript de page, limité le 2026-12-07 à la recherche et à l'âge, s'étend au tri, aux filtres et à la popup, toujours sans framework (FEAT-143, SD14).

## 2026-12-31 : le lot 7 (FEAT-92) devient l'onglet « ADR », sans recherche dans les `decisions.md`
- Contexte : décision de l'utilisateur au cadrage de FEAT-92 ; amendement du 2026-12-31.
- Écarté : un lot à part pour cette recherche, parce qu'aucun besoin ne la porte.
- Conséquence : le plan de l'EPIC reste tel quel, l'écart est noté ici ; il n'y a pas d'index des `decisions.md`.
