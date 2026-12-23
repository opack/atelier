# Décisions : TEC-136 Moins de git dans les utilitaires de test

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal. -->

## 2026-12-23 (Claude) : un seul repli sur `git`, quand la lecture de `.git` ne donne pas de branche
- Contexte : `looseBranchOf` (`test/helpers.mjs`) lit `.git/HEAD` et vérifie que la branche existe en fichier ; toute erreur de lecture ou absence rend `undefined`, et l'appelant lance `git` comme avant.
- Écarté : tester d'abord que `.git` est un dossier, parce que la lecture de `.git/HEAD` échoue déjà quand il est un fichier ou absent ; ne lire la branche qu'une fois dans `pointTo`, parce qu'il faudrait changer son paramètre par défaut.
- Conséquence : mesure de l'AC-3 (`npm run measure:tests`, fichiers répartis en 4 lots parallèles avant comme après, Linux, 2 841 tests) : de 52 879 à 48 135 `git`, soit 4 744 de moins (tests : de 50 641 à 45 897 ; CLI : 2 238, inchangé). À reporter au bilan.
