# Décisions : FIX-104 Signataire juste en session cloud

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : le nom de l'humain qui décide vient d'`ATELIER_USER`, partout
- Contexte : en cloud, `git config user.name` est le nom de l'agent, et les options du plugin n'atteignent pas les commandes lancées par Bash (ADR 0032)
- Écarté : `ATELIER_USER` avec repli sur `user.name` en local, parce que la règle différerait entre local et cloud ; une option du plugin passée en argument par les skills, parce qu'elle ne vaut pas pour une commande lancée seule
- Conséquence : sans nom, signature et acceptation ou rejet d'un ADR sont refusés
- Portée : projet, ADR 0065

## 2026-12-23 : nommer chaque décideur se fait dans un autre chantier
- Contexte : le périmètre élargi noté le 2026-12-10 visait toute trace de décision ; amendements, validations de revue et entrées de `decisions.md` ne nomment aujourd'hui aucun humain
- Écarté : tout faire dans FIX-104, parce que la correction des signatures attendrait une rupture de format
- Conséquence : FIX-104 couvre `signed_by`, la trace d'un ADR et « Validé par » du bilan ; une FEAT suivra pour le reste

## 2026-12-23 : le nom se règle par `/atelier:set-user`, et la CLI le relit dans les réglages de l'utilisateur
- Contexte : `init` ne tourne ni sur un projet déjà installé ni chez un collègue qui le clone ; une variable ajoutée aux réglages n'atteint pas à coup sûr la session déjà ouverte
- Écarté : tout régler dans `init`, pour la raison ci-dessus ; faire demander et enregistrer le nom par `sign`, `adr` et `close`, parce que la même logique serait recopiée dans chaque skill ; passer la variable en préfixe de chaque commande, parce que cela repose sur l'agent
- Conséquence : une commande `atelier set-user` et une skill réservée à l'utilisateur ; les autres skills y renvoient ; le fichier de réglages l'emporte sur la variable de la session
- Portée : projet, ADR 0065

## 2026-12-23 : relecture de la spec, les 9 points corrigés
- Contexte : premier passage de spec-critic (SB1, SB2, SD1 à SD7), tous retenus par l'utilisateur
- SB1 : l'ADR 0065 invoquait à tort l'exception de l'ADR 0032 ; il dit maintenant que le nom n'est pas un réglage au sens de cet ADR. Écarté : remplacer l'ADR 0032, parce que sa règle ne change pas
- SB2 : `close-check` et `set-status done` refusent aussi sans nom (ADR 0026). Écarté : contrôler que « Validé par » est égal au nom réglé, disproportionné
- SD5 : la skill ne propose plus `git config user.name`
- Conséquence : SD1 (essai et clôture avec le plugin de la branche), SD2, SD3, SD4, SD6 et SD7 sont dans la spec

## 2026-12-23 : les tests sont isolés de la machine dans `test/helpers.mjs`
- Contexte : sans nom, `sign`, `adr`, `close-check` et `set-status done` refusent, et le réglage du poste l'emporte sur la variable ; les tests existants ont besoin d'un nom stable
- Écarté : `scripts/git-test-env.mjs`, parce que la garde le refuse pendant l'écriture des tests et qu'il ne vaut pas pour un fichier lancé seul
- Conséquence : les tests ont `Opack` pour nom par défaut ; ceux du refus retirent la variable

## 2026-12-23 : `status --json` garde `{ "installed": false }` dans un dépôt sans atelier
- Contexte : la spec ajoute `userName` à `status --json` sans parler de ce cas
- Écarté : y ajouter `userName`, parce que cela change une réponse déjà vérifiée par un test pour un faible gain
- Conséquence : `/atelier:set-user` sans argument y demande le nom sans montrer l'actuel ; avec un nom, elle marche partout

## 2026-12-23 : plan en quatre tranches, TDD pour les deux premières
- Contexte : la spec porte `tdd: yes` ; les tranches 3 (skills, essai en cloud) et 4 (site, version) ne livrent que de la prose et un essai manuel
- Écarté : le TDD sur les tranches 3 et 4, parce qu'AC-8 à AC-10 se vérifient en revue ou par un essai ; une phrase dans `site/agent/collaborer.md`, parce qu'elle est hors de la spec
- Conséquence : toutes les modifications de tests existants se font en tranche 1

## 2026-12-23 : le refus faute de nom sort en code 2 pour les six commandes
- Contexte : `sign`, `close-check` et `set-status` refusent en code 2, les refus d'`adr` sortent en code 1
- Écarté : le code 1 pour `adr accept` et `adr reject`, parce que le même refus aurait deux codes
- Conséquence : `requireUserName()` porte seule le message et le code

## 2026-12-23 : une valeur d'`ATELIER_USER` qui n'est pas un texte compte comme absente
- Contexte : un nombre dans les réglages ferait échouer `atelier status`, ce que la spec interdit
- Écarté : la convertir en texte, parce qu'elle ne désigne pas un nom
- Conséquence : la lecture passe à la variable, sinon à `null`

## 2026-12-23 : `status --json` ne rend pas `userName` quand le compagnon est inutilisable
- Contexte : cette sortie est imprimée à part, avant le résumé ordinaire ; la spec ne parle pas de ce cas
- Écarté : l'y ajouter, parce que les skills s'arrêtent déjà sur le problème du compagnon
- Conséquence : en tranche 3, `sign` et `close` traitent `companionProblem` avant de lire `userName`

## 2026-12-23 : `set-user` ne crée les réglages que si le fichier est absent
- Contexte : la lecture du nom traite un fichier illisible comme absent ; l'écriture risquerait alors d'écraser les réglages
- Écarté : traiter de même un fichier illisible (droits, dossier à sa place), pour cette raison ; un message dédié, parce que le cas est improbable
- Conséquence : l'erreur du système s'affiche telle quelle, rien n'est écrit ; un fichier vide est refusé comme JSON invalide

## 2026-12-23 : `set-user` réécrit les réglages indentés de deux espaces
- Contexte : le fichier est lu, modifié, puis réécrit en entier
- Écarté : une édition du texte qui garderait la mise en forme d'origine, trop complexe pour le gain
- Conséquence : toutes les clés et leur ordre sont gardés, pas l'indentation d'origine

## 2026-12-23 : les refus de `set-user` sortent en code 2, et le cloud se reconnaît dans `lib/cli/user.mjs`
- Contexte : les autres refus liés au nom sortent en code 2 ; `lib/title.mjs` compare déjà `CLAUDE_CODE_REMOTE` à `true`
- Écarté : le code 1 ; exporter la constante du titre, parce que le domaine `user` dépendrait du domaine du titre
- Conséquence : la comparaison à `true` existe à deux endroits

## 2026-12-23 : OD1, `set-user` refuse un nom qui commence par `-`
- Contexte : `atelier set-user --help` réussissait et remplaçait le nom réglé par `--help`, que les signatures suivantes auraient porté
- Écarté : accepter la limite, parce qu'un agent qui découvre une commande essaie souvent `--help` et que la valeur écrasée est celle qui signe
- Conséquence : tests rouverts pour ce seul cas ; aucun nom ne peut commencer par un tiret

## 2026-12-23 : `/atelier:set-user` passe tout le texte donné comme un seul nom
- Contexte : la CLI refuse plus d'un argument, et un nom en deux mots se tape souvent sans guillemets
- Écarté : transmettre les arguments tels quels, parce que ce nom serait refusé, ou que des guillemets tapés y entreraient
- Conséquence : la skill retire les guillemets autour du nom et le passe entre apostrophes

## 2026-12-23 : `init` et `adr` ne parlent du nom qu'à un endroit
- Contexte : `init` a deux variantes, `adr` a trois refus possibles faute de nom
- Écarté : répéter la consigne à la fin de chaque variante ou à chaque refus, parce que ces copies divergeraient
- Conséquence : une phrase en tête d'`init`, une règle au §1 d'`adr`

## 2026-12-23 : relecture de l'ADR 0065, les 5 points corrigés
- Contexte : premier passage de spec-critic (AD1 à AD5, aucun bloquant), retenus par l'utilisateur
- AD1 : seul l'utilisateur donne le nom, l'agent ne le choisit ni ne le propose
- AD2 : le refus vaut aussi pour une commande qui enregistre ou contrôle une décision dont la trace porte le nom (`close-check`, `set-status done`)
- AD3 : le critère de l'ADR 0032 est cité en entier. Écarté : remplacer « régler » par « renseigner » partout, parce que la commande affiche « Nom réglé »
- AD4 : un fichier propre à atelier rejoint les alternatives rejetées
- AD5 : le même nom partout suppose une saisie identique. Écarté : citer la variable commitée dans les réglages d'un projet, cas trop improbable

## 2026-12-23 : ADR 0065 acceptée par Opack

## 2026-12-23 : AC-9, essai en session cloud réussi
- Contexte : session cloud avec le plugin de la branche, sans `ATELIER_USER` dans l'environnement ni dans les réglages au départ
- Déroulé : `/atelier:adr 0065` refuse et renvoie à `/atelier:set-user`, sans rien écrire ; l'utilisateur lance `/atelier:set-user Opack` ; `/atelier:adr 0065 accepter`, relancée dans la même session, aboutit et écrit « ADR 0065 acceptée par Opack »
- Conséquence : la partie d'AC-9 à essayer est vérifiée ; il reste à vérifier en revue que la skill est réservée à l'utilisateur et ne propose aucun nom tiré de git

## 2026-12-23 : la rupture s'annonce dans `reference/mises-a-jour.md`, pour la version 0.44
- Contexte : `main`, fusionnée avant la tranche 3, est en 0.43 et réunit les annonces de rupture dans cette page
- Écarté : garder l'annonce dans `projet/installation.md`, comme au plan, parce que cette page n'a plus de section de mise à jour par version
- Conséquence : tranche 4 du plan modifiée ; `projet/installation.md` ne décrit que le réglage du nom

## 2026-12-23 : la règle du nom vit dans `reference/configuration.md`, le réglage dans `projet/installation.md`
- Contexte : huit pages du site parlent du nom de la personne qui décide
- Écarté : tout mettre dans `installation.md`, parce que l'ordre de lecture et les refus relèvent de la référence
- Conséquence : les autres pages renvoient à ces deux sections

## 2026-12-23 : le démarrage rapide gagne une étape « Régler son nom »
- Contexte : sans nom réglé, la première signature est refusée
- Écarté : un paragraphe dans « Signer », parce qu'il cacherait une action à faire une fois par poste
- Conséquence : les étapes suivantes passent de 3-7 à 4-8 ; aucun lien du site ne visait leurs ancres

## 2026-12-23 : après la clôture, `main` fusionnée et version montée en 0.45.0
- Contexte : FEAT-114, fusionné entre-temps, a pris le numéro 0.44.0 et touchait les mêmes lignes (deux imports, deux lignes de `reference/commandes.md`)
- Écarté : une nouvelle revue, parce que la résolution garde les ajouts des deux côtés sans autre changement et que l'obsolescence de la revue est sans effet après `done` (ADR 0045)
- Conséquence : l'annonce de rupture passe à « Mise à jour vers 0.45 »
