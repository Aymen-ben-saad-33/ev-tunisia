# Conception UX / UI — EV Tunisia

Auteur : Aymen Ben Saad

## 1. Besoin

Les conducteurs de voitures électriques en Tunisie ont besoin d'informations vérifiables sur les points de recharge. EV Tunisia rassemble un inventaire initial issu de sources identifiées; il ne prétend pas fournir la couverture nationale complète ni des informations opérationnelles en temps réel.

Objectifs : consulter les fiches géolocalisées, rechercher et filtrer les stations, voir leurs caractéristiques publiées et connaître les limites des données.

## 2. Parcours principaux

1. Rechercher une localité, un opérateur ou un gouvernorat, puis consulter la liste filtrée.
2. Afficher sur la carte les fiches géolocalisées de l'inventaire.
3. Ouvrir une fiche pour consulter les informations de la source, la date de vérification et les notes.
4. Utiliser les filtres par type, puissance, opérateur et gouvernorat.

## 3. Architecture de l'information

Navigation à 4 onglets : **Accueil · Carte/Liste · Statistiques · Profil**. La carte et la liste partagent les mêmes filtres; les détails d'une station restent accessibles depuis la liste.

## 4. Données et limites

La mise à jour du 29 novembre 2026 contient 31 fiches avec coordonnées, correspondant aux identifiants du GeoJSON prêt pour la carte. Les fiches sans coordonnées de l'inventaire d'origine ont été exclues du JSON et du CSV; aucune coordonnée manquante n'est remplacée par une position approximative. Les données ne représentent pas nécessairement 31 stations publiques uniques et confirmées. Les accès restreints, les doublons possibles, les connecteurs non publiés et les divergences connues sont explicités dans les fiches. Les positions Open Charge Map sont attribuées sous CC BY 4.0.

Le dataset ne fournit ni état opérationnel en temps réel, ni tarif, ni horaires, ni adresse complète. L'estimateur utilise un tarif indicatif modifiable de 0,60 TND/kWh et les paramètres saisis pour calculer une énergie, un coût indicatif et une durée théorique. Les puissances publiées d'une même fiche restent distinctes et ne sont pas additionnées. Aucune disponibilité n'est présumée et aucune réservation n'est envoyée ou confirmée; l'application peut seulement préparer un brouillon à transmettre à l'opérateur.

## 5. Écrans

Accueil · Carte · Liste · Détail d'une station avec estimateur et brouillon de demande · Filtres avancés · Statistiques · États vides · Profil.

## 6. Design system

- Couleurs, typographie, icônes et logos suivent les tokens du brand pack EV Tunisia.
- Le type de borne est accompagné d'un libellé et d'une icône; la couleur n'est jamais le seul indicateur.
- Le jeu de données intégré contient uniquement les fiches avec une position cartographiable.
- Interface responsive, HTML sémantique, focus visible et zones tactiles confortables.
