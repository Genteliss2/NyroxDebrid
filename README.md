# NyroxDebrid

Application Windows pour utiliser des **IA en local**, directement sur votre ordinateur.
NyroxDebrid accepte les modèles dits **« abliterated »** ou **« uncensored »**.

> ⚠️ **Projet vibe-codé** : le code a été écrit avec l'aide d'une intelligence artificielle, puis relu et
> vérifié par un humain. Il peut malgré tout contenir des bugs ou des problèmes. Gardez des sauvegardes
> de vos données importantes.

## Fonctionnalités
- Conversations avec des modèles d'IA qui tournent sur votre PC (moteur [llama.cpp](https://github.com/ggml-org/llama.cpp), CUDA ou Vulkan).
- Bibliothèque de modèles GGUF (Hugging Face) : recherche, téléchargement, renommage, déplacement, suppression.
- Réglages automatiques selon votre matériel : répartition entre plusieurs cartes graphiques et la mémoire vive.
- Mémoire de conversation avec résumé automatique quand le contexte se remplit.
- Lecture de documents (PDF, etc.) et d'images (modèles avec vision).
- Outils de l'IA sur l'ordinateur, avec demande d'autorisation et garde-fous de sécurité.
- Recherche Internet par l'IA (DuckDuckGo), terminal intégré, 7 thèmes, Discord Rich Presence (désactivé par défaut).

## Installation
Téléchargez `NyroxDebrid-Setup-<version>.exe` dans les [Releases](https://github.com/Genteliss2/NyroxDebrid/releases) et lancez-le.

> ℹ️ **Avertissement Windows « éditeur inconnu »** : l'installateur n'est pas signé numériquement, car un
> certificat de signature coûte environ 200 € par an, ce qui n'est pas possible pour un logiciel offert
> gratuitement. Windows SmartScreen (ou un antivirus) peut donc afficher un avertissement : c'est un faux
> positif lié à l'absence de signature, pas à un virus. Cliquez sur « Informations complémentaires » puis
> « Exécuter quand même ». Le code source complet est disponible ici pour vérification.

## Configuration conseillée
- Windows 10 ou 11, 64 bits.
- Carte graphique NVIDIA (CUDA) recommandée ; les autres cartes passent par Vulkan.
- Assez de mémoire (carte graphique + RAM) pour le modèle choisi.

## Construire depuis les sources
```
npm install
npm start          # lancer en développement
npm run setup      # créer l'installateur Windows
```

## Données et vie privée
Vos conversations, documents et images restent sur votre ordinateur. NyroxDebrid ne collecte aucune
donnée. Les seuls accès à Internet sont détaillés dans [MENTIONS-LEGALES.txt](MENTIONS-LEGALES.txt).

## Responsabilité
NyroxDebrid ne fournit aucun modèle d'IA. **L'utilisateur est seul responsable** du choix des modèles qu'il
installe, du respect de leur licence, de l'usage qu'il fait du logiciel et des contenus générés, ainsi que
du respect des lois de son pays.

## Licence
[PolyForm Noncommercial 1.0.0](LICENSE.txt) : utilisation, modification et partage libres pour tout usage
**non commercial**. Toute utilisation commerciale est interdite sans l'accord écrit de l'auteur.

Copyright (c) 2026 Genteliss2
