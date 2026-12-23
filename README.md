# Mes prochains départs : RER C, bus 189, bus 185, TVM et T9

Page statique affichant en temps réel (API « Prochains passages » de PRIM, Île-de-France Mobilités) :

- RER C : de Choisy-le-Roi vers Issy-Val de Seine, Paris Austerlitz, Saint-Michel Notre-Dame et Bibliothèque François Mitterrand ;
- bus 189 : Issy-Val de Seine – Le Jour se Lève ;
- bus 185 : Quartier du Port – Dauphin - Anatole France ;
- TVM depuis Choisy-le-Roi RER et T9 depuis Rouget de Lisle, avec les arrivées estimées aux arrêts.

Chaque trajet peut être inversé.

## Clé API

Créez un compte et un jeton sur https://prim.iledefrance-mobilites.fr, puis saisissez la clé dans la page.
Au choix :

- la coller dans `config.js` : la page fonctionne sans saisie, mais **la clé est lisible par tous** ;
- laisser `config.js` vide et la saisir dans la page : elle reste dans le navigateur.

## Publication sur GitHub Pages

1. Poussez ces fichiers sur un dépôt GitHub.
2. Dans le dépôt : Settings > Pages > Source « Deploy from a branch », branche `main`, dossier `/ (root)`.

## En local

Ouvrez `index.html`. Ajoutez `?demo` à l'adresse pour des horaires fictifs.
