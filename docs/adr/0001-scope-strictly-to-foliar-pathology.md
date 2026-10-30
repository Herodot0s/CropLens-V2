# Scope Strictly to Foliar Pathology

The Eggplant dataset contains both foliar images and harvested fruit images (Defect Eggplant and Fresh Eggplant). We decided to strictly exclude fruit images and restrict the diagnostic scope to foliar conditions (diseases and leaf-borne pest feeding damage) across Okra, Tomato, and Eggplant, yielding a 24-class foliar taxonomy. Mixing reproductive organ imagery with vegetative leaf imagery forces the vision transformer to learn discordant visual domains, degrading field diagnostic accuracy for leaf pathology.
