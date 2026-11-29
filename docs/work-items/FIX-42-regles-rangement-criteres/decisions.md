# Décisions : FIX-42 Règles de rangement des tests et du code, critères des TEC et REF

- 2026-11-29, relecture de la spec, écarté : `check-spec` accepte un `AC-n` cité n'importe où dans la section de critères (« tient AC-2 d'EPIC-17 » passe pour un critère). Défaut déjà présent pour FEAT et FIX ; corriger (n'accepter qu'un `AC-n` en tête d'élément de liste, comme `check-plan`) change leur comportement : idée de chantier séparé.
