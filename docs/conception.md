# Conception UX / UI — EV Tunisia

Auteur : Aymen Ben Saad

## 1. Besoin

Les conducteurs de voitures électriques en Tunisie ont besoin d'informations vérifiables sur les points de recharge. EV Tunisia rassemble un inventaire initial issu de sources identifiées; il ne prétend pas fournir la couverture nationale complète ni des informations opérationnelles en temps réel.

Objectifs : consulter les fiches, distinguer les positions incluses dans le GeoJSON de la carte, rechercher et filtrer les stations, voir leurs caractéristiques publiées et connaître les limites des données.

## 2. Parcours principaux

1. Rechercher une localité, un opérateur ou un gouvernorat, puis consulter la liste filtrée.
2. Afficher sur la carte uniquement les fiches listées dans le GeoJSON prêt pour la carte.
3. Ouvrir une fiche pour consulter les informations de la source, la date de vérification et les notes.
4. Utiliser les filtres par type, puissance, opérateur, gouvernorat ou présence GPS.

## 3. Architecture de l'information

Navigation à 4 onglets : **Accueil · Carte/Liste · Statistiques · Profil**. La carte et la liste partagent les mêmes filtres; les détails d'une station restent accessibles depuis la liste.

## 4. Données et limites

La mise à jour du 29 novembre 2026 contient 66 fiches, dont 31 positions retenues dans le GeoJSON et 35 fiches sans coordonnées. Les fiches incluent des entrées Open Charge Map et des pistes issues de la presse / Electromaps; elles ne correspondent pas toutes à des stations publiques uniques et confirmées. Une coordonnée absente reste inconnue et n'est jamais remplacée par une position approximative. Les accès restreints, les doublons possibles, les connecteurs non publiés et les divergences connues sont explicités dans les fiches. Les positions Open Charge Map sont attribuées sous CC BY 4.0.

Le dataset ne fournit ni état opérationnel en temps réel, ni tarif, ni horaires, ni adresse complète. L'interface ne déduit ni ne fabrique ces données.

## 5. Écrans

Accueil · Carte · Liste · Détail d'une station · Filtres avancés · Statistiques · États vides · Profil.

## 6. Design system

- Couleurs, typographie, icônes et logos suivent les tokens du brand pack EV Tunisia.
- Le type de borne est accompagné d'un libellé et d'une icône; la couleur n'est jamais le seul indicateur.
- Les fiches sans position cartographiable portent le badge « Position non vérifiée ».
- Interface responsive, HTML sémantique, focus visible et zones tactiles confortables.
