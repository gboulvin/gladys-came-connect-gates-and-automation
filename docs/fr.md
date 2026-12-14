# CAME Connect

Portails, barrières et volets motorisés CAME, pilotés via le cloud CAME Connect.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **CAME Connect** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Identifiant** et **Mot de passe** : votre compte CAME Connect.
- **Identifiant client** et **Secret client** : les valeurs publiques `clientId` et `clientSecret` de l'application web CAME Connect (elles se trouvent dans le JavaScript de la page de connexion de cameconnect.net ; CAME ne les publie pas). Elles servent à la connexion.
- **Intervalle de rafraîchissement** : fréquence de lecture de l'état des portails (une minute minimum).
- **Id de commandes** (avancé) : les commandes CAME envoyées pour ouvrir, fermer et arrêter. Par défaut : 2, 5 et 129. Les clients communautaires ne sont pas d'accord sur le couple ouvrir/fermer : si votre portail fait l'inverse, échangez-les.

Enregistrez, puis cliquez sur **Tester la connexion**. L'intégration passe uniquement par le cloud : il faut Internet et les serveurs de CAME. Elle n'est pas officielle et repose sur l'API non documentée de l'application web CAME Connect, que CAME peut modifier à tout moment. Elle fonctionne dans tous les pays.

## Utilisation

Ouvrez l'onglet **Découverte** et ajoutez vos portails. Chaque portail a une fonction **Portail** (ouvrir, fermer, arrêter) et une **Position** en lecture seule (0 à 100 %). L'état est lu à chaque intervalle d'interrogation. CAME ne signale les changements en temps réel que pendant le mouvement du portail.

## Scènes et tableaux de bord

- **Déclencheur « État du portail modifié »** : émis quand un portail passe à ouvert, fermé, en ouverture, en fermeture ou arrêté. Filtrez sur le portail et le nouvel état. Variables : `state`, `position`.
- **Action « Ouvrir, fermer ou arrêter un portail »** : envoie une commande. Sortie : `sent`.
- **Action « Lire l'état d'un portail »** : lit le portail maintenant. Sorties : `state`, `position`.
- **Widget « Portails »** : l'état de chaque portail (quatre au plus) avec des boutons ouvrir et fermer.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-came-connect-gates-and-automation/issues).
