# 0006. Le TDD se décide par l'humain, tranche par tranche, et s'applique par les hooks

- Date : 2026-12-02
- Décision prise le : 2026-11-25
- Chantiers d'origine : TEC-1, FEAT-7, FIX-20
- Portée modifiée par : 0019 (FEAT-74) : le TDD se décide toujours par l'humain, tranche par tranche, mais la relecture des tests avant leur gel dépend désormais du niveau de supervision : humaine en `full`, confiée à un relecteur de tests en `light` et `minimal`
- Remplacée par : 0063

## Contexte
Écrire les tests d'abord protège la logique métier et coûte plus qu'il ne rapporte sur une page du site, une montée de version ou une configuration. Les consignes en prose (« n'écris pas d'implémentation », « ne touche pas aux tests ») se perdent ; un agent qui fait passer des tests en les modifiant défait le TDD sans bruit.

La règle a pris sa forme en trois temps : TEC-1 (2026-11-13) fait du TDD une décision humaine par chantier (`tdd: yes | no`) appliquée par les hooks ; FEAT-7 mène le cycle tranche par tranche ; FIX-20 (2026-11-25) laisse chaque tranche du plan se déclarer « TDD : oui » ou « TDD : non », parce qu'une tranche de documentation dans un chantier TDD ne pouvait pas avancer sans test de complaisance. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- Le TDD d'un chantier doit être décidé par l'utilisateur, jamais déduit du type : `/atelier:new` pose toujours la question avec une recommandation, et la réponse s'écrit par `atelier set-tdd`. Seule exception : un EPIC, qui n'implémente rien, est toujours en `tdd: no` (la question n'est pas posée et `set-tdd yes` est refusé).
- Chaque tranche du plan peut déclarer « TDD : oui » ou « TDD : non » ; la valeur effective (`slice_tdd`, sinon `tdd`) doit être écrite par la CLI seule et calculée par une seule règle (`effectiveTdd`).
- En tranche TDD, la phase doit être appliquée par les hooks : pendant l'écriture des tests, seuls les fichiers de test sont modifiables ; une fois les tests figés (`tests_commit`), ils ne doivent plus changer, sauf réouverture tracée (`/atelier:write-tests`, entrée « tests rouverts » dans la spec) ou passage du chantier en `tdd: no` par `atelier set-tdd no`, tracé en amendement (sans effet sur le gel à la revue du chantier ; refusé dans une tranche numérotée dont les tests sont figés).
- Après la signature, `tdd` ne doit changer que par `atelier set-tdd`, tracé en amendement.

## Alternatives rejetées
- Le statu quo de l'époque, le TDD comme consigne en prose : c'est l'oubli que la méthode veut éviter.
- Le TDD imposé par type de chantier (FEAT, FIX, REF oui ; TEC non) : il produit des tests inutiles là où le contenu ne s'y prête pas, et ne protège pas un TEC sensible.
- Le TDD décidé une fois pour tout le chantier (modèle de TEC-1 avant FIX-20) : une tranche de site ou de version dans un chantier TDD ne pouvait ni geler ni avancer.
- Une valeur par défaut silencieuse : l'humain doit trancher, pas hériter d'un choix qu'il n'a pas vu.

## Conséquences
- Les tests figés sont une preuve : l'implémentation ne peut pas les adapter à son code sans que ça se voie.
- Coût : une question de plus à l'ouverture de chaque chantier, et une ligne de plus par tranche dans le plan.
- Coût : corriger un test faux demande une réouverture, un nouveau gel et parfois une nouvelle relecture (par l'humain en `full`, par le relecteur de tests en `light` et `minimal` : ADR 0019).
- Limite : une implémentation codée en dur passe les tests ; seuls `overfit-checker` et la revue peuvent la repérer.
