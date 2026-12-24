# Snake Challenges

Un mini-jeu Snake en français, jouable directement dans le navigateur, sans serveur ni dépendance à installer. Les icônes utilisent Font Awesome Free 6.7.2 depuis cdnjs.

## Lancer le jeu

Le jeu ne nécessite ni backend ni installation. Une connexion Internet est nécessaire pour charger les icônes Font Awesome. Pour le tester localement, lance un petit serveur statique depuis la racine du projet :

```bash
python -m http.server 8000
```

Puis visite <http://localhost:8000>. Il est aussi publiable tel quel avec GitHub Pages.

## Commandes

- Flèches ou `Z` `Q` `S` `D` : déplacer le serpent (clavier AZERTY).
- `Espace` : lancer ou reprendre une partie.
- `Échap` : mettre en pause.
- Écran tactile : balayer le plateau ou utiliser les boutons directionnels.

## Défis inclus

- 3 niveaux avec objectifs, obstacles et vitesse croissante.
- Le serpent grandit à chaque pomme ; toucher un mur, un obstacle ou son corps termine la partie.
- Le score augmente de 10 points par pomme.
- Le meilleur score est conservé dans le stockage local du navigateur.

## Personnaliser

Les objectifs, obstacles, vitesses et astuces des niveaux se trouvent dans `src/levels.js`. L'affichage du jeu est dans `index.html` et `style.css`, et la boucle de jeu dans `src/game.js`.

## Publier avec GitHub Pages

Dans le dépôt GitHub, ouvre **Settings → Pages**, choisis **Deploy from a branch**, puis sélectionne la branche `main` et le dossier `/ (root)`. Le site sera alors publié à l'adresse GitHub Pages du dépôt.
