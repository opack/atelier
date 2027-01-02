# Décisions : FEAT-69 Bascule réglable sur la branche créée par /atelier:new

## 2026-12-25 (Claude) : la détection d'une option non réglée est extraite dans `lib/common.mjs`
- Contexte : la spec laisse au plan le choix entre partager et copier la détection d'`agent-settings`.
- Écarté : exporter `isUnset` tel quel, parce que « recommandé (x) » passerait pour non réglé, sans l'avertissement d'AC-3 ; copier l'expression, parce qu'il y aurait deux définitions du placeholder à tenir.
- Conséquence : `isUnsetOption` sert aux deux modules ; `agent-settings` garde son cas « recommandé (…) ».

## 2026-12-25 (Claude) : tranche 2 sans TDD
- Contexte : le chantier est signé `tdd: yes`, mais la tranche 2 livre des consignes en prose, une option de configuration et de la documentation.
- Écarté : TDD sur la tranche, parce que la spec fait vérifier AC-6 à AC-14 par revue, essai manuel et validation du plugin, et qu'un test sur la formulation d'une skill ne protégerait aucun comportement (ADR 0058).
- Conséquence : deux tests de contrat durables y sont quand même écrits (manifeste et table du code, appel exact dans la skill).

## 2026-12-25 (Claude) : la branche d'origine vient de la CLI et le retour suit la tentative de push
- Contexte : la spec, signée avant l'ADR 0026, fait noter la branche d'origine par la skill au §1 et ne fixe pas l'ordre entre push et retour.
- Écarté : lire la branche par git, contraire à l'ADR 0026 ; revenir avant le push, parce que `project.push` dépend de la branche courante.
- Conséquence : `project.branch` d'`atelier remote --json` est lu au §3, avant la création de la branche (`null` : HEAD détachée) ; le retour a lieu quel que soit le résultat du push.

## 2026-12-25 (Claude) : en compagnon, le retour ne porte que sur le dépôt du projet
- Contexte : la spec ne nomme pas le mode compagnon, où la spec d'un chantier vit hors du dépôt du projet.
- Écarté : amender la spec, parce qu'appliquée telle quelle elle donne un seul comportement ; autoriser les retouches après le retour en compagnon, parce qu'AC-12 les renvoie à la branche du chantier sans exception.
- Conséquence : le projet revient sur sa branche d'origine, le compagnon ne change pas de branche ; « sans la spec » (AC-6) y est vrai d'office ; même message de fin.

## 2026-12-25 (Claude) : une valeur d'option inconnue est signalée même quand un paramètre l'emporte
- Contexte : AC-4 ne fixe que le mode ; rien ne dit si l'avertissement d'AC-3 reste avec `--switch` ou `--no-switch`.
- Écarté : se taire dans ce cas, parce que le réglage de l'utilisateur est faux de toute façon et le resterait sans qu'il le sache.
- Conséquence : même conduite qu'`agent-settings` ; aucun test ne fige ce choix.

## 2026-12-25 (Claude) : un `--user` répété n'est pas refusé
- Contexte : `agent-settings` refuse une option répétée ; ni la spec ni le plan ne le demandent ici.
- Écarté : le même refus, parce que seule la skill appelle la commande, avec un seul `--user` (ADR 0061).
- Conséquence : la dernière valeur l'emporte.

## 2026-12-25 (Claude) : pas de retour quand le commit de la spec échoue
- Contexte : la spec prévoit le retour « une fois la spec commitée », sans dire ce qui se passe si `atelier commit-docs` sort en erreur.
- Écarté : revenir quand même, parce que la spec non commitée suivrait la copie de travail sur la branche d'origine.
- Conséquence : la skill reste sur la branche du chantier tant que la spec n'est pas commitée.
