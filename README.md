# La Grande Bibliothèque de Château-Suif

Site statique : les étagères de la Grande Bibliothèque, une fiche par ouvrage, une recherche, et les lectures de chaque joueur gardées dans son propre navigateur. Aucun serveur, aucune base de données.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | La page. |
| `style.css` | L'apparence : meuble, dos des livres, fiches. |
| `app.js` | Le fonctionnement : rangement sur les étagères, fiches, recherche, lectures, lanterne et poussière dorée. |
| `livres.js` | **Les données** : les 125 emplacements, dans l'ordre des étagères. C'est le seul fichier qui change quand on ajoute ou modifie un livre. |
| `fonts/` | Les polices IM Fell English et IM Fell English SC, et leur licence SIL OFL. |

## Mise en ligne sur GitHub Pages (interface web)

1. Sur github.com, **New repository**. Nom au choix (par exemple `bibliotheque`). Visibilité **Public** : GitHub Pages gratuit ne publie que les dépôts publics. Créer le dépôt.
2. Dans le dépôt vide, **uploading an existing file** (ou **Add file → Upload files**).
3. Glisser **le contenu** du dossier `bibliotheque-chateau-suif` : `index.html`, `style.css`, `app.js`, `livres.js`, `README.md` et le dossier `fonts` entier. Les fichiers doivent être à la racine du dépôt, pas dans un sous-dossier. **Commit changes**.
4. **Settings → Pages**. Sous *Build and deployment*, *Source* : **Deploy from a branch**. *Branch* : **main**, dossier **/ (root)**. **Save**.
5. Après une à deux minutes, l'adresse s'affiche en haut de la page *Pages* : `https://<compte>.github.io/<nom-du-dépôt>/`.

## Mise à jour des livres

1. À la racine du dépôt, **Add file → Upload files**, déposer le nouveau `livres.js` : il remplace l'ancien, qui porte le même nom. **Commit changes**.
2. Le site se met à jour en une à deux minutes. Un joueur qui avait déjà la page ouverte doit la recharger.

Les lectures sont mémorisées par identifiant de livre (`id` dans `livres.js`, dérivé du titre). Si le titre d'un livre change, son identifiant doit rester le même : sinon, la lecture déjà notée par les joueurs disparaît.

## À savoir

- Le dépôt étant public, `livres.js` est lisible par qui le cherche, bonus compris. Le site ne montre un bonus qu'après « J'ai lu ce livre ».
- Les lectures sont gardées dans le navigateur de chaque joueur : elles ne passent pas d'un appareil à l'autre, et un nettoyage des données du navigateur les efface.
- La recherche porte sur le titre, le contenu et le bonus. Elle ignore les accents, les majuscules, les mots de moins de trois lettres et les mots courants (« les », « pour », « dans »…), et trouve les mots qui commencent par ce qui est tapé (« dragon » trouve « dragons »). Plusieurs mots : un livre est retenu s'il contient l'un d'eux. Entrée amène au premier livre trouvé ; Échap efface.
