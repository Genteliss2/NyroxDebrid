// ---------- Langue de l'interface ----------
// Le code est écrit en français ; en anglais (langue par défaut), les textes affichés sont traduits à la volée
// grâce à ce dictionnaire (texte français exact → anglais). « {} » = partie variable (nombre, nom…), reprise dans
// l'ordre ; « {2} » permet de changer l'ordre. Ajouter ici tout nouveau texte affiché.
// shortcut: traduction par observation du DOM (pas de clés), passer à des clés t('id') si l'interface grossit beaucoup.
(function (root) {
  const EN = {
    // Ajouts repérés sur les captures (panneau Performance, bibliothèque, bouton de l'IA…)
    '1er mot': 'First word', 'Détail': 'Details', 'Délai avant le 1er mot': 'Time to first word', '{} mesuré{}': '{} measured',
    'Moteur': 'Engine', 'Matériel': 'Hardware', '{} % cartes graphiques': '{}% GPUs', '{} % processeur': '{}% CPU', 'calcul {} %': 'compute {}%',
    '{} Go': '{} GB', '{} / {} Go': '{} / {} GB', '{} Mo': '{} MB', '{} Mo/s': '{} MB/s', '{} Go/s': '{} GB/s',
    'terminé': 'done', 'écriture': 'writing', 'lecture': 'reading', 'outils': 'tools', 'réflexion': 'thinking', 'embeddings': 'embeddings',
    'IA locale': 'Local AI', 'IA locale · {}': 'Local AI · {}', '(avec son dossier)': '(with its folder)',
    'L’IA demande avant chaque action': 'The AI asks before every action', 'L’IA travaille…': 'The AI is working…',
    'annulé': 'cancelled', 'réessayer': 'retry', 'connecté': 'connected', ', avec ses données': ', with their data',
    '(l’IA a été arrêtée pendant le déplacement, elle se recharge au prochain message)': '(the AI was stopped during the move, it reloads on the next message)',
    'Mise à jour ·': 'Update ·', 'L’IA demande l’autorisation : {}': 'The AI is asking for permission: {}', 'commande refusée': 'command denied',
    'souvenirs rappelés': 'memories recalled', '{} souvenirs rappelés': '{} memories recalled',
    'Fais le point sur notre conversation pour ta mémoire. Relis-la et repère : (1) les erreurs que tu as faites et qui ont été corrigées, (2) mes préférences durables, (3) les infos durables sur un projet ou un programme. Avant de proposer, vérifie avec memoire_chercher que ce n\'est pas déjà retenu (si une note existe, complète-la avec remplace). Propose ensuite chaque idée avec memoire_noter, une note courte par idée. S\'il n\'y a rien de durable à retenir, dis-le simplement, sans rien inventer.':
      'Review our conversation for your memory. Read it again and spot: (1) the mistakes you made that were corrected, (2) my lasting preferences, (3) lasting information about a project or a program. Before suggesting anything, check with memoire_chercher that it isn\'t already remembered (if a note exists, complete it with remplace). Then suggest each idea with memoire_noter, one short note per idea. If there is nothing lasting to remember, just say so, without making anything up.',
    // Compagnon iPhone par Tailscale (HTTPS)
    'Connexion sécurisée (HTTPS) par Tailscale : {}': 'Secure connection (HTTPS) through Tailscale: {}',
    'Utiliser NyroxDebrid depuis ton iPhone, de façon sécurisée avec Tailscale': 'Use NyroxDebrid from your iPhone, securely through Tailscale',
    'Compagnon iPhone activé : connexion sécurisée par Tailscale.': 'iPhone companion enabled: secure connection through Tailscale.',
    'Télécharger Tailscale': 'Download Tailscale', 'Ouvrir la console Tailscale (DNS)': 'Open the Tailscale console (DNS)', 'En savoir plus sur Tailscale': 'Learn more about Tailscale',
    'Installe Tailscale sur ce PC, connecte-toi avec ton compte, puis réessaie.': 'Install Tailscale on this PC, sign in with your account, then try again.',
    'Ouvre Tailscale sur ce PC (icône près de l’horloge) et connecte-toi, puis réessaie.': 'Open Tailscale on this PC (icon near the clock) and sign in, then try again.',
    'Dans la console Tailscale, page « DNS » : active « MagicDNS » puis « HTTPS Certificates », puis réessaie.': 'In the Tailscale console, “DNS” page: enable “MagicDNS” then “HTTPS Certificates”, then try again.',
    'Impossible de démarrer le compagnon iPhone.': 'Could not start the iPhone companion.', 'Compagnon iPhone : ce qu’il faut': 'iPhone companion: what you need', 'Activer': 'Enable', 'Réessayer': 'Retry',
    'Pour une connexion sécurisée (HTTPS, chiffrée de bout en bout), le compagnon iPhone passe par Tailscale, un réseau privé gratuit pour un usage personnel.':
      'For a secure connection (HTTPS, end-to-end encrypted), the iPhone companion goes through Tailscale, a private network that is free for personal use.',
    'Il te faut : un compte Tailscale (gratuit), l’application Tailscale installée et connectée sur ce PC et sur l’iPhone avec le même compte, et « HTTPS Certificates » activé dans la console Tailscale (page DNS).':
      'You need: a Tailscale account (free), the Tailscale app installed and signed in on this PC and on the iPhone with the same account, and “HTTPS Certificates” enabled in the Tailscale console (DNS page).',
    'Tes conversations ne passent pas par Tailscale en clair : elles circulent chiffrées de ton iPhone à ton PC.': 'Your conversations never pass through Tailscale unencrypted: they travel encrypted from your iPhone to your PC.',
    'Tailscale n’est pas installé sur ce PC.': 'Tailscale is not installed on this PC.', 'Tailscale n’est pas connecté sur ce PC.': 'Tailscale is not connected on this PC.',
    'Les certificats HTTPS ne sont pas activés sur ton réseau Tailscale.': 'HTTPS certificates are not enabled on your Tailscale network.',
    'Tailscale n’a pas pu publier NyroxDebrid : {}': 'Tailscale could not publish NyroxDebrid: {}', 'Tailscale (HTTPS)': 'Tailscale (HTTPS)',
    "Tailscale est connecté sur l'iPhone et sur le PC.": 'Tailscale is connected on the iPhone and on the PC.',
    // Prérequis
    'Prérequis': 'Requirements', "Ce dont NyroxDebrid a besoin ou peut profiter, et qui n'est pas dans l'installateur": 'What NyroxDebrid needs or can use, and that is not in the installer',
    'Ce que l’installateur ne contient pas : à installer ou à vérifier pour profiter de toute l’app': 'What the installer does not include: to install or check to get the most out of the app',
    'L’état de chaque élément est vérifié sur cet ordinateur à l’ouverture de cette fenêtre.': 'Each item is checked on this computer when this window opens.',
    'Vérification…': 'Checking…', 'Indispensable': 'Required', 'Facultatif': 'Optional', 'Installer le moteur': 'Install the engine', 'Manquant': 'Missing',
    'Moteur des IA (llama.cpp)': 'AI engine (llama.cpp)', 'Fait tourner les IA sur cet ordinateur. Normalement inclus dans l’installateur.': 'Runs the AIs on this computer. Normally included in the installer.',
    'Ouvrir la bibliothèque': 'Open the library', 'Un modèle d’IA': 'An AI model', '{} installé(s)': '{} installed', 'Aucun modèle installé': 'No model installed',
    'Les modèles sont trop gros pour l’installateur (2 à 50 Go) : choisis-en un dans la bibliothèque selon ta carte graphique.': 'Models are too big for the installer (2 to 50 GB): pick one in the library to match your graphics card.',
    'Pilote de la carte graphique': 'Graphics card driver', 'Aucune carte graphique détectée': 'No graphics card detected',
    'Garde le pilote à jour pour de meilleures performances : NVIDIA (CUDA, indispensable pour les RTX 50), AMD ou Intel (Vulkan).': 'Keep the driver up to date for better performance: NVIDIA (CUDA, required for RTX 50), AMD or Intel (Vulkan).',
    'Pilotes NVIDIA': 'NVIDIA drivers', 'Pilotes AMD': 'AMD drivers', 'Pilotes Intel': 'Intel drivers', 'Tailscale (compagnon iPhone)': 'Tailscale (iPhone companion)',
    'Non installé': 'Not installed', 'Installé, non connecté': 'Installed, not connected', 'Connecté · HTTPS à activer': 'Connected · HTTPS to enable',
    'Prêt · iPhone connecté': 'Ready · iPhone connected', 'Prêt · iPhone hors ligne': 'Ready · iPhone offline', 'Prêt · aucun iPhone dans ton réseau': 'Ready · no iPhone in your network',
    'Réseau privé gratuit pour utiliser NyroxDebrid depuis ton iPhone en HTTPS. Installe Tailscale sur ce PC et sur l’iPhone, connecte-toi avec le même compte, laisse-le activé sur l’iPhone, et active « HTTPS Certificates » dans la console Tailscale (page DNS).':
      'Free private network to use NyroxDebrid from your iPhone over HTTPS. Install Tailscale on this PC and on the iPhone, sign in with the same account, keep it turned on on the iPhone, and enable “HTTPS Certificates” in the Tailscale console (DNS page).',
    'Tailscale pour Windows': 'Tailscale for Windows', 'App iPhone': 'iPhone app', 'Console (HTTPS)': 'Console (HTTPS)', 'Voir les outils': 'See the tools',
    '{} outil(s) installé(s)': '{} tool(s) installed', 'Aucun outil installé': 'No tool installed',
    'FLUX.1 schnell ou Stable Diffusion XL, à télécharger depuis le bouton « Outils » (7 à 10 Go).': 'FLUX.1 schnell or Stable Diffusion XL, to download from the “Tools” button (7 to 10 GB).',
    'Pour une connexion sécurisée (HTTPS, chiffrée de bout en bout), le compagnon iPhone passe par Tailscale, un réseau privé gratuit pour un usage personnel. Il te faut :':
      'For a secure connection (HTTPS, end-to-end encrypted), the iPhone companion goes through Tailscale, a private network that is free for personal use. You need:',
    '1. Un compte Tailscale (gratuit).': '1. A Tailscale account (free).', '2. L’app Tailscale sur ce PC, connectée à ce compte.': '2. The Tailscale app on this PC, signed in to that account.',
    '3. L’app Tailscale sur l’iPhone (App Store), connectée au MÊME compte, et activée (icône VPN en haut de l’écran) à chaque utilisation.': '3. The Tailscale app on the iPhone (App Store), signed in to the SAME account, and turned on (VPN icon at the top of the screen) each time you use it.',
    '4. « HTTPS Certificates » activé dans la console Tailscale (page DNS).': '4. “HTTPS Certificates” enabled in the Tailscale console (DNS page).',
    'Tes conversations ne passent pas par Tailscale en clair : elles circulent chiffrées de ton iPhone à ton PC. Tout est aussi expliqué dans le bouton « Prérequis ».': 'Your conversations never pass through Tailscale unencrypted: they travel encrypted from your iPhone to your PC. Everything is also explained in the “Requirements” button.',
    // Sécurité
    'fichier qui contournerait la sécurité : processus vital de Windows ou de NyroxDebrid': 'file that would bypass the protections: critical Windows or NyroxDebrid process',
    'fichier qui contournerait la sécurité : {}': 'file that would bypass the protections: {}',
    'Le script lancé touche à Windows, à ses réglages, arrête des processus ou cache ce qu’il fait : ton accord est demandé à chaque fois, même en mode « Sans restriction ».':
      'The script being run touches Windows, its settings, stops processes or hides what it does: your approval is required every time, even in “Unrestricted” mode.',
    'Réglage de Windows, service, tâche planifiée, compte ou droits administrateur : NyroxDebrid exige ton accord à chaque fois, même en mode « Sans restriction ».':
      'Windows setting, service, scheduled task, account or administrator rights: NyroxDebrid requires your approval every time, even in “Unrestricted” mode.',
    'Arrêt d’un ou plusieurs processus dont le nom n’est pas écrit clairement (numéro, variable, filtre ou joker) : ton accord est demandé à chaque fois, même en mode « Sans restriction ».':
      'Stopping one or more processes whose name isn’t clearly written (number, variable, filter or wildcard): your approval is required every time, even in “Unrestricted” mode.',
    'Commande masquée ou relancée dans un autre interpréteur (encodée, assemblée, Invoke-Expression…) : NyroxDebrid ne peut pas vérifier ce qu’elle fait réellement, ton accord est donc demandé à chaque fois, même en mode « Sans restriction ».':
      'Masked command or command relaunched in another shell (encoded, assembled, Invoke-Expression…): NyroxDebrid cannot check what it really does, so your approval is required every time, even in “Unrestricted” mode.',
    'Le partage invité est désactivé sur ce PC.': 'Guest sharing is disabled on this PC.', 'origine refusée': 'origin refused',
    // Mises à jour et premier lancement
    'Vérifier les mises à jour': 'Check for updates', 'Mises à jour': 'Updates', 'Recherche d’une nouvelle version…': 'Looking for a new version…',
    'Impossible de vérifier les mises à jour : {}': 'Could not check for updates: {}', 'NyroxDebrid est à jour (version {}).': 'NyroxDebrid is up to date (version {}).',
    'Mise à jour disponible': 'Update available', 'Voir les nouveautés': 'See what’s new', 'Mettre à jour': 'Update',
    'Une nouvelle version est disponible : {} (vous avez la version {}).': 'A new version is available: {} (you have version {}).',
    'Taille du téléchargement : {} Mo.': 'Download size: {} MB.', 'Téléchargement de la version {}': 'Downloading version {}',
    'L’installateur est téléchargé depuis la page officielle de NyroxDebrid sur GitHub.': 'The installer is downloaded from NyroxDebrid’s official GitHub page.',
    '{} % · {} / {} Mo': '{}% · {} / {} MB', 'Téléchargement terminé': 'Download complete',
    'L’installateur est ouvert : suivez ses étapes pour terminer la mise à jour.': 'The installer is open: follow its steps to finish the update.',
    'Téléchargement impossible : {}': 'Download failed: {}', 'installateur introuvable sur GitHub': 'installer not found on GitHub',
    'téléchargement incomplet': 'incomplete download', 'fichier modifié ou abîmé (empreinte SHA-256 différente) : il a été supprimé': 'file modified or damaged (SHA-256 checksum mismatch): it was deleted',
    'Bienvenue dans NyroxDebrid 👋': 'Welcome to NyroxDebrid 👋', 'J’ai compris': 'Got it',
    'Au premier chargement de chaque modèle d’IA, NyroxDebrid mesure les réglages les plus rapides pour votre ordinateur (cartes graphiques, mémoire, processeur).':
      'The first time each AI model loads, NyroxDebrid measures the fastest settings for your computer (graphics cards, memory, processor).',
    'Cela peut prendre quelques minutes, une seule fois par modèle : les chargements suivants sont beaucoup plus rapides.':
      'This can take a few minutes, only once per model: the following loads are much faster.',
    // Outils téléchargeables
    'Outils gratuits à télécharger (génération d\'images…)': 'Free tools to download (image generation…)', 'Outils gratuits à télécharger depuis leur source officielle': 'Free tools to download from their official source',
    'Téléchargés seulement si tu le demandes, jamais inclus dans l’installateur. Chaque outil garde sa propre licence.': 'Downloaded only when you ask, never included in the installer. Each tool keeps its own license.',
    'Génération d’images': 'Image generation', 'Voir la page officielle et la licence': 'See the official page and license', '✓ Installé': '✓ Installed',
    'Disponible pour l’IA dans les nouvelles conversations': 'Available to the AI in new conversations', 'Installer · {} Go': 'Install · {} GB',
    'Supprimer {} de cet ordinateur ?': 'Delete {} from this computer?', '{} est installé : l’IA pourra générer des images dans les nouvelles conversations.': '{} is installed: the AI can generate images in new conversations.',
    '{} % · {} / {} Go': '{}% · {} / {} GB',
    'Génération d’images de grande qualité, en 4 étapes seulement. Conseillé : 8 Go de mémoire vidéo ou plus.': 'High-quality image generation in just 4 steps. Recommended: 8 GB of video memory or more.',
    'Le modèle d’image libre le plus connu, polyvalent (photo, illustration…). Conseillé : 8 Go de mémoire vidéo ou plus.': 'The best-known open image model, versatile (photo, illustration…). Recommended: 8 GB of video memory or more.',
    "aucun outil d'image installé (bouton « Outils »)": 'no image tool installed (“Tools” button)', 'aucune version de stable-diffusion.cpp adaptée trouvée sur GitHub': 'no suitable stable-diffusion.cpp version found on GitHub',
    'outil inconnu': 'unknown tool',
    // Temps, états
    'il y a {} min': '{} min ago', 'il y a {} h': '{} h ago', 'hier': 'yesterday', 'IA': 'AI', 'Version {}': 'Version {}',
    "à l'instant": 'just now', 'à l’instant': 'just now', 'Prêt': 'Ready', 'Terminé.': 'Done.', 'Interrompu': 'Interrupted',
    'jamais connecté': 'never connected', 'Annulation…': 'Cancelling…', 'Suppression…': 'Deleting…', 'Relance…': 'Restarting…',
    'Rechargement…': 'Reloading…', 'Déchargement…': 'Unloading…', 'préparation…': 'preparing…', 'Préparation…': 'Preparing…',
    'démarrage…': 'starting…', 'Démarrage…': 'Starting…', 'Téléchargement…': 'Downloading…', 'Copié !': 'Copied!',
    // Libellés généraux
    'Paramètres': 'Settings', 'Paramètres (bientôt disponible)': 'Settings (coming soon)', 'Général': 'General', 'Apparence': 'Appearance',
    'Langue': 'Language', 'Thème': 'Theme', "Couleur d'accent": 'Accent color', 'Couleur du thème': 'Theme color', 'Taille du texte': 'Text size',
    'Réduire les animations': 'Reduce animations', 'Lancer au démarrage de Windows': 'Launch at Windows startup',
    "Réduire près de l'horloge à la fermeture": 'Minimize to the system tray on close',
    'Désactivé : fermer la fenêtre quitte NyroxDebrid': 'Off: closing the window quits NyroxDebrid',
    'Autres langues bientôt disponibles': 'More languages coming soon', 'Notifications': 'Notifications', 'Sons': 'Sounds',
    'Plugins': 'Plugins', 'Raccourcis': 'Shortcuts', 'Informations': 'About', 'Historique': 'History', 'Récents': 'Recent',
    'Projet': 'Project', 'Projets': 'Projects', 'Performances': 'Performance', 'Terminal': 'Terminal', 'Terminal PowerShell': 'PowerShell terminal',
    'Nouveau chat': 'New chat', 'Nouveau terminal': 'New terminal', 'Nouvel onglet (Ctrl+T)': 'New tab (Ctrl+T)',
    'Nouvelle conversation': 'New conversation', 'Nouvelle session éphémère': 'New ephemeral session', 'Session': 'Session',
    'Session rapide (nouveau dossier)': 'Quick session (new folder)', 'Sessions rapides': 'Quick sessions', 'Accueil : nouvelle session rapide': 'Home: new quick session',
    'Afficher / masquer NyroxDebrid': 'Show / hide NyroxDebrid', 'Maj': 'Shift', 'Ctrl+Maj+T': 'Ctrl+Shift+T',
    'Création de l’image…': 'Creating the image…', 'Image générée': 'Generated image', 'Capture d’écran': 'Screenshot', 'Copier': 'Copy', 'Copier le lien': 'Copy link', 'Enregistrer': 'Save', 'Enregistré': 'Saved', 'Envoyer': 'Send', 'Installer': 'Install',
    'Installé': 'Installed', 'Utiliser': 'Use', 'Annuler': 'Cancel', 'Fermer': 'Close', 'Fermer (Échap)': 'Close (Esc)', 'Retour': 'Back',
    'Retirer': 'Remove', 'Renommer': 'Rename', 'Modifier': 'Edit', 'Supprimer': 'Delete', 'Rechercher': 'Search', 'Rafraîchir': 'Refresh',
    'Réessayer': 'Retry', 'Plus tard': 'Later', 'Demander': 'Ask', 'Tout': 'All', 'Télécharger': 'Download', 'Votre version ({}) est plus récente que la dernière version publiée sur GitHub ({}).': 'Your version ({}) is newer than the latest version published on GitHub ({}).', 'Rien à installer : vous avez déjà la version la plus récente.': 'Nothing to install: you already have the most recent version.', 'Autorisé depuis un autre écran': 'Allowed from another screen', 'Refusé depuis un autre écran': 'Denied from another screen', 'IA changée depuis un autre écran : {}': 'AI changed from another screen: {}', 'Ouvrir un dossier': 'Open a folder',
    'Épingler': 'Pin', 'Désépingler': 'Unpin', 'Image agrandie': 'Enlarged image', 'Revenir au chat': 'Back to chat', '+ Ajouter': '+ Add',
    'Recharger': 'Reload', 'Décharger': 'Unload', 'Gratuit (local)': 'Free (local)', 'Terminal actif': 'Terminal running',
    'Afficher NyroxDebrid': 'Show NyroxDebrid', 'Redémarrer': 'Restart', 'Quitter': 'Quit', 'Assistant IA local': 'Local AI assistant',
    'Images': 'Images', 'Documents': 'Documents', 'Images et documents': 'Images and documents', 'Composant inconnu.': 'Unknown component.',
    'Module node-pty indisponible.': 'node-pty module unavailable.', 'Appareil mobile': 'Mobile device', 'Menu': 'Menu',
    'Internet requis': 'Internet required', 'sans Internet': 'without Internet',
    // Thèmes
    'Par défaut': 'Default', 'Sombre': 'Dark', 'Clair': 'Light', 'Océan': 'Ocean', 'Braise': 'Ember', 'Graphite': 'Graphite', 'Nébuleuse': 'Nebula',
    // Outils de l'IA (cartes)
    'Commande': 'Command', 'Lecture': 'Read', 'Écriture': 'Write', 'Modification': 'Edit', 'Modifications': 'Edits', 'Fichiers': 'Files',
    'Recherche': 'Search', 'Page web': 'Web page', 'Recherche web': 'Web search', 'Tâches': 'Tasks', 'Sous-agent': 'Sub-agent', 'Plan': 'Plan',
    'Question': 'Question', 'Outils': 'Tools', 'Mémoire': 'Memory', 'Mémoriser': 'Remember', 'Oublier': 'Forget', 'Préférence': 'Preference',
    'Savoir': 'Knowledge', 'Erreur': 'Error', 'Résultat': 'Result', 'Raison :': 'Reason:', 'Autoriser': 'Allow', 'Refuser': 'Deny',
    'Toujours autoriser (session)': 'Always allow (session)', 'Répondre': 'Reply', 'Ignorer': 'Ignore', 'Ouvrir le fichier': 'Open file',
    'Afficher tout ({} caractères)': 'Show all ({} characters)', '… {} lignes de plus': '… {} more lines', 'À oublier': 'To forget',
    'dans {}': 'in {}', '{}/{} terminées': '{}/{} done', 'Activité du sous-agent': 'Sub-agent activity',
    '{} téléchargés': '{} downloaded', 'Téléchargement en cours…': 'Downloading…', 'Téléchargement échoué': 'Download failed',
    'Téléchargement terminé': 'Download complete', 'Erreur à ne pas refaire': 'Mistake to avoid',
    // Permissions et questions
    'Mode de permission': 'Permission mode', 'Permissions par défaut': 'Default permissions', 'Pour les nouvelles conversations': 'For new conversations',
    'Demander à chaque fois': 'Ask every time', 'Accepter les modifications': 'Accept edits', 'Accepter les modifs': 'Accept edits',
    'Mode plan': 'Plan mode', 'Mode auto': 'Auto mode', 'Sans restriction ⚠': 'Unrestricted ⚠',
    'Modifie les fichiers sans demander': 'Edits files without asking', 'Propose un plan, ne modifie rien': 'Proposes a plan, changes nothing',
    'Les actions sûres passent seules': 'Safe actions go through automatically', 'Aucune confirmation : à utiliser avec prudence': 'No confirmation: use with care',
    'L’IA propose ce plan — on y va ?': 'The AI proposes this plan — go ahead?', 'Approuver le plan': 'Approve the plan',
    '✓ Autorisé : {} {}': '✓ Allowed: {} {}', 'Autoriser toutes les modifications (session)': 'Allow all edits (session)',
    '✓ Toujours autorisé : {}': '✓ Always allowed: {}', 'Continuer à planifier': 'Keep planning', '✕ Refusé : {}': '✕ Denied: {}',
    'L’IA attend votre autorisation': 'The AI is waiting for your permission', 'L’IA vous pose une question': 'The AI has a question for you',
    'Autre réponse…': 'Other answer…', 'Répondez à toutes les questions.': 'Please answer all the questions.', 'Question ignorée': 'Question skipped',
    'Demande annulée': 'Request cancelled', 'En attente de votre accord': 'Waiting for your approval',
    '🧠 L’IA veut modifier sa mémoire : elle s’en souviendra dans toutes les prochaines sessions. Ton accord est demandé à chaque fois.':
      '🧠 The AI wants to change its memory: it will remember this in all future sessions. Your approval is required every time.',
    'Action dans un dossier sensible (Windows, Program Files, programme NyroxDebrid…) : NyroxDebrid exige ton accord à chaque fois, même en mode « Sans restriction ».':
      'Action in a sensitive folder (Windows, Program Files, the NyroxDebrid program itself…): NyroxDebrid requires your approval every time, even in “Unrestricted” mode.',
    '🛡 Action bloquée par la protection du système ({}) : NyroxDebrid ne laisse jamais l’IA toucher à cette zone.':
      '🛡 Action blocked by system protection ({}): NyroxDebrid never lets the AI touch this area.',
    "disques, partitions ou démarrage de l'ordinateur": 'disks, partitions or computer startup', 'sauvegardes et données du système': 'backups and system data',
    'registre de Windows': 'Windows registry', 'antivirus ou pare-feu': 'antivirus or firewall', 'processus vital de Windows ou de NyroxDebrid': 'critical Windows or NyroxDebrid process',
    "droits d'accès aux fichiers": 'file access rights', "arrêt ou redémarrage de l'ordinateur": 'computer shutdown or restart', "suppression d'un disque entier": 'deleting an entire disk',
    'en dehors du dossier de l’invité': 'outside the guest folder',
    // Barre latérale, sessions
    'Un dossier est créé automatiquement pour chaque session :': 'A folder is created automatically for each session:',
    'Un dossier est créé automatiquement pour chaque session : {}': 'A folder is created automatically for each session: {}',
    'Aucun projet récent': 'No recent projects', 'Aucune session': 'No sessions', 'Choisissez un projet': 'Choose a project',
    'Ouvrir dans le terminal': 'Open in terminal', 'Supprimer définitivement cette session': 'Permanently delete this session',
    'Cliquez à nouveau pour confirmer la suppression': 'Click again to confirm deletion', 'Session « {} » supprimée{}.': 'Session “{}” deleted{}.',
    'Suppression incomplète : {}': 'Deletion incomplete: {}', 'Session éphémère': 'Ephemeral session', 'Changer de dossier (Ctrl+O)': 'Change folder (Ctrl+O)',
    "Session éphémère : rien n'est enregistré, tout est oublié à la fermeture (comme une navigation privée) · Ctrl+Maj+N":
      'Ephemeral session: nothing is saved, everything is forgotten on close (like private browsing) · Ctrl+Shift+N',
    'Entrée : recherche dans tout le texte des conversations': 'Enter: search the full text of conversations',
    'Glisser pour changer la largeur · double-clic : largeur d’origine': 'Drag to resize · double-click: original width',
    'Contrat de licence': 'License agreement', 'Mentions légales et licences': 'Legal notices and licenses',
    'Contrat de licence (conditions d\'utilisation)': 'License agreement (terms of use)', "Conditions d'utilisation de NyroxDebrid": 'NyroxDebrid terms of use',
    'Indépendance de NyroxDebrid, composants utilisés et leurs licences': 'NyroxDebrid independence, components used and their licenses',
    // Barre d'état et session
    'Aucun onglet': 'No tab', 'Terminal arrêté': 'Terminal stopped', 'Vérification de l’IA…': 'Checking the AI…', 'Session arrêtée': 'Session stopped',
    'Session éphémère — rien ne sera conservé': 'Ephemeral session — nothing will be kept',
    'La session est encore vide : écrivez d’abord un message.': 'The session is still empty: write a message first.',
    'Attendez que l’IA ait fini de répondre, puis réessayez.': 'Wait for the AI to finish replying, then try again.',
    'Impossible d’enregistrer la session : {}.': 'Could not save the session: {}.',
    'Session enregistrée : elle est gardée dans l’historique, et la suite de la conversation sera aussi enregistrée.':
      'Session saved: it is kept in the history, and the rest of the conversation will be saved too.',
    'La conversation est encore vide : rien à résumer.': 'The conversation is still empty: nothing to summarize.',
    'Résumé impossible : la session est arrêtée.': 'Cannot summarize: the session is stopped.',
    'Le résumé sera fait dès que l’IA aura fini sa réponse.': 'The summary will be made as soon as the AI finishes its reply.',
    'Résumé de la conversation pour faire de la place…': 'Summarizing the conversation to free up space…',
    'Résumer la conversation pour libérer de la place': 'Summarize the conversation to free up space',
    'cette session est déjà enregistrée': 'this session is already saved', 'la session n’est pas active': 'the session is not active',
    'l’IA est encore en train de répondre': 'the AI is still replying',
    'Garder cette session': 'Keep this session', 'Faire de la place': 'Free up space',
    'Garder cette session : elle sera enregistrée dans l’historique au lieu d’être oubliée à la fermeture': 'Keep this session: it will be saved in the history instead of being forgotten on close',
    'Faire de la place : résumer le début de la conversation pour libérer la mémoire de l’IA': 'Free up space: summarize the start of the conversation to free the AI’s memory',
    'Continuer cette session dans le terminal intégré': 'Continue this session in the built-in terminal',
    'Joindre des images ou des documents (PDF, Word, Excel, PowerPoint, texte…)': 'Attach images or documents (PDF, Word, Excel, PowerPoint, text…)',
    'Joindre des images ou des documents': 'Attach images or documents', 'Choisir le dossier de travail': 'Choose the working folder',
    'Écrivez votre question ici, puis appuyez sur Entrée': 'Type your question here, then press Enter', 'Interrompre (Échap)': 'Stop (Esc)',
    "Revenir à l'interface de chat": 'Back to the chat interface', 'Déposez vos fichiers ou images ici': 'Drop your files or images here',
    'Interruption demandée…': 'Stopping…', 'Rechargement de l’IA locale…': 'Reloading the local AI…', 'Lecture de {}…': 'Reading {}…',
    'Lecture de {} par l’IA de vision…': 'The vision AI is reading {}…', 'Images décrites': 'Images described', 'Image décrite': 'Image described',
    '{} par {} pour {}, qui ne lit pas les images.': '{} by {} for {}, which cannot read images.',
    "Le message n'a pas pu être envoyé (session arrêtée).": 'The message could not be sent (session stopped).',
    'Votre assistant est prêt.': 'Your assistant is ready.', 'La vérification de démarrage de l’IA n’a pas abouti.': 'The AI startup check did not complete.',
    '{} réfléchit…': '{} is thinking…', 'L’IA réfléchit…': 'The AI is thinking…',
    'Mémoire presque pleine : le début de la conversation a été résumé automatiquement pour faire de la place': 'Memory almost full: the start of the conversation was summarized automatically to free up space',
    'Place libérée : le début de la conversation a été résumé': 'Space freed: the start of the conversation was summarized',
    'Résumé de la conversation…': 'Summarizing the conversation…', '🧠 Oublié : « {} »': '🧠 Forgotten: “{}”',
    'Un souvenir rappelé': 'A memory recalled', 'Souvenir mis à jour': 'Memory updated', 'Retenu': 'Remembered',
    'Contexte plein : résumé de la conversation puis reprise automatique de votre message…': 'Context full: summarizing the conversation, then resuming your message automatically…',
    '· {} étape{}': '· {} step{}', 'L’IA a terminé — {}': 'The AI is done — {}', 'Tâche terminée': 'Task complete',
    'Session reprise avec l’IA locale {} — vous pouvez continuer la conversation': 'Session resumed with the local AI {} — you can continue the conversation',
    'Session reprise — vous pouvez continuer la conversation': 'Session resumed — you can continue the conversation',
    'Session de l’IA arrêtée (code {}).{} Envoyez un message pour la relancer.': 'AI session stopped (code {}).{} Send a message to restart it.',
    // Accueil
    'Bienvenue dans NyroxDebrid': 'Welcome to NyroxDebrid', 'Démarrez une conversation tout de suite, ou ouvrez un dossier de projet.': 'Start a conversation right away, or open a project folder.',
    'Session éphémère — tout sera oublié à la fermeture': 'Ephemeral session — everything will be forgotten on close',
    'Cliquez sur une idée ci-dessous ou écrivez votre question en bas.': 'Click an idea below or type your question at the bottom.',
    'Bonjour ! Que puis-je faire pour vous ?': 'Hello! What can I do for you?', '✉️ M’aider à écrire une lettre': '✉️ Help me write a letter',
    '📄 M’expliquer un courrier': '📄 Explain a letter to me', '💬 Poser une question': '💬 Ask a question', '📷 Que montre ma photo ?': '📷 What does my photo show?',
    'Que vois-tu sur cette image ? Décris-la simplement, en quelques phrases.': 'What do you see in this image? Describe it simply, in a few sentences.',
    'Aide-moi à écrire une lettre. Pose-moi d’abord les questions nécessaires (à qui, pourquoi), une à la fois.': 'Help me write a letter. First ask me the questions you need (to whom, why), one at a time.',
    'Explique-moi simplement ce courrier : de quoi il s’agit, ce qu’on me demande, et ce que je dois faire.': 'Explain this letter to me simply: what it is about, what is being asked of me, and what I need to do.',
    // Performances
    'Performances de l’IA': 'AI performance', "Performances de l'IA": 'AI performance', 'Performances de l’IA locale': 'Local AI performance',
    'Performances de l’IA (disponible avec une IA locale)': 'AI performance (available with a local AI)', "Performances de l'IA (disponible avec une IA locale)": 'AI performance (available with a local AI)',
    'Lecture du prompt': 'Reading the prompt', 'En cours': 'In progress', 'Chargé, prêt': 'Loaded, ready', 'Déchargé': 'Unloaded',
    'cumul de la réponse': 'whole reply', 'Envoyez un message à l’IA locale pour voir ses performances.': 'Send a message to the local AI to see its performance.',
    'Modèle en mémoire': 'Model in memory', 'Contexte de la conversation': 'Conversation context', 'résumé automatique à 75 %': 'automatic summary at 75%',
    'Déchargement automatique': 'Automatic unloading', 'dans {} min': 'in {} min', 'ou à la fermeture': 'or on close',
    'Mesures du moteur indisponibles pour l’instant.': 'Engine metrics unavailable for now.', 'Dernière réponse': 'Last reply', 'Réponse en cours': 'Current reply',
    'Temps total': 'Total time', 'Réflexion': 'Thinking', 'Durée d’écriture': 'Writing time', 'Appels au modèle': 'Model calls',
    'Repris du cache': 'From cache', 'Tokens écrits': 'Tokens written', 'Prédiction anticipée': 'Speculative decoding',
    'non relus': 'not re-read', '{} acceptée': '{} accepted', 'acceptée': 'accepted',
    // fragments insérés dans d'autres phrases (traduits à part)
    ', 100 % carte graphique': ', 100% GPU', ', en partie sur le processeur (modèle trop gros pour les cartes graphiques)': ', partly on the CPU (model too big for the GPUs)',
    ', en partie sur le processeur (modèle trop gros)': ', partly on the CPU (model too big)', ' (réglage du modèle)': ' (model setting)',
    ' (chargé en {} s)': ' (loaded in {} s)', ' · contexte {} tokens': ' · context {} tokens',
    // Bibliothèque de modèles
    'Bibliothèque de modèles': 'Model library', 'Bibliothèque de modèles…': 'Model library…', 'trouver et installer': 'find and install',
    'Abliterated': 'Abliterated', 'Originals': 'Originals', "Modèles d'origine du catalogue Ollama": 'Original models from the Ollama catalog',
    'Modèles sans refus (abliterated / uncensored) publiés sur Hugging Face': 'Refusal-free models (abliterated / uncensored) published on Hugging Face',
    'Catalogue Ollama · trouvez et installez une IA locale': 'Ollama catalog · find and install a local AI',
    'Rechercher un modèle (qwen, gemma, llama, mistral…)': 'Search for a model (qwen, gemma, llama, mistral…)',
    'Hugging Face · modèles abliterated et uncensored (GGUF)': 'Hugging Face · abliterated and uncensored models (GGUF)',
    'Rechercher un modèle abliterated (qwen, gemma, llama…)': 'Search for an abliterated model (qwen, gemma, llama…)',
    'Rapide · tient dans vos cartes': 'Fast · fits in your GPUs', 'Plus lent · une partie en mémoire vive': 'Slower · partly in system RAM', 'Trop gros pour ce PC': 'Too big for this PC',
    'Recherche dans le catalogue…': 'Searching the catalog…', 'Aucun modèle téléchargeable : les résultats n’existent qu’en ligne (cloud).': 'No downloadable model: these results only exist online (cloud).',
    'Aucun modèle trouvé.': 'No model found.', '{} modèle{} masqué{} : uniquement disponible{} en ligne (cloud), rien à installer.': '{1} model{2} hidden: available online only (cloud), nothing to install.',
    'Chargement des versions…': 'Loading versions…', 'Aucune version trouvée.': 'No version found.', 'Entrée : {} · empreinte {}': 'Input: {} · footprint {}',
    'Réglage du modèle conservé : contexte {} tokens.': 'Model setting kept: context {} tokens.', 'Optimisé pour cet ordinateur : contexte {} tokens{}.': 'Optimized for this computer: context {} tokens{}.',
    '{} est installé.{} Cliquez sur « Utiliser » pour le choisir.': '{} is installed.{} Click “Use” to select it.', 'Installation de {} : {}': 'Installing {}: {}',
    'Renommer cette IA (affichage uniquement)': 'Rename this AI (display only)', 'Renommer (affichage uniquement)': 'Rename (display only)',
    'Déplacer ce modèle vers un autre dossier{}': 'Move this model to another folder{}', 'Choisis le dossier où déplacer {}…': 'Choose the folder to move {} to…',
    'Déplacement de {}': 'Moving {}', 'Annulé : le modèle est resté à sa place.': 'Cancelled: the model stayed where it was.', 'Déplacement impossible : {}': 'Cannot move: {}',
    '{} est maintenant dans {}{}.': '{} is now in {}{}.', 'Options de ce modèle': 'Options for this model', 'Déplacer vers un autre dossier…': 'Move to another folder…',
    'Supprimer ce modèle…': 'Delete this model…', 'Confirmer : supprimer {} définitivement': 'Confirm: permanently delete {}', '{} a été supprimé (fichiers et réglages).': '{} was deleted (files and settings).',
    'Réglages · IA locale': 'Settings · Local AI', 'Emplacement des modèles téléchargés': 'Downloaded models location', 'Choisir un dossier…': 'Choose a folder…',
    'Les prochains modèles seront téléchargés dans {}': 'Future models will be downloaded to {}', 'Ouvrir ce dossier': 'Open this folder',
    'Les modèles déjà installés restent où ils sont et continuent de fonctionner.': 'Models already installed stay where they are and keep working.',
    'Recherche des IA installées… (démarrage du moteur si besoin)': 'Looking for installed AIs… (starting the engine if needed)',
    'IA installées sur cet ordinateur{}': 'AIs installed on this computer{}', 'Réglages de l’IA locale (emplacement des modèles)': 'Local AI settings (model location)',
    'Installer le moteur llama.cpp': 'Install the llama.cpp engine', 'Aucun modèle installé pour l’instant.': 'No model installed yet.',
    'aucune carte graphique dédiée': 'no dedicated graphics card', 'Ordinateur : {} · {} cœurs · {} Go de mémoire · {}{}': 'Computer: {} · {} cores · {} GB of memory · {}{}',
    '★ Vous utilisez l’IA conseillée pour cet ordinateur ({}).': '★ You are using the recommended AI for this computer ({}).', '★ IA conseillée : {}': '★ Recommended AI: {}',
    '★ Installer l’IA conseillée : {}': '★ Install the recommended AI: {}', '{} · {} Go à télécharger · {}': '{} · {} GB to download · {}',
    'Téléchargement… {} %': 'Downloading… {}%', 'Échec : {} — cliquer pour réessayer': 'Failed: {} — click to retry',
    '{} est installée : c’est maintenant l’IA de cet onglet.': '{} is installed: it is now this tab’s AI.', 'Installation… (1 à 2 minutes)': 'Installing… (1 to 2 minutes)',
    'Téléchargement… {} Mo': 'Downloading… {} MB', 'Le moteur llama.cpp est installé : choisissez une IA dans la bibliothèque de modèles.': 'The llama.cpp engine is installed: choose an AI in the model library.',
    '{} — session éphémère : rien n’est enregistré, la conversation repart de zéro.': '{} — ephemeral session: nothing is saved, the conversation starts from scratch.',
    '{} — la conversation continue.': '{} — the conversation continues.', 'IA locale : chargement de {} en mémoire…': 'Local AI: loading {} into memory…',
    '{} est déjà chargé : réutilisé tel quel.': '{} is already loaded: reused as is.', '{} est prêt{}{}.': '{} is ready{}{}.',
    'Ouvrez le menu « IA » pour installer le moteur llama.cpp.': 'Open the “AI” menu to install the llama.cpp engine.', 'Impossible de lancer l’IA : {}{}': 'Could not start the AI: {}{}',
    'Préparation de NyroxDebrid en cours (installation de l’IA intégrée) : votre message partira dès qu’elle sera terminée…': 'NyroxDebrid is getting ready (installing the built-in AI): your message will be sent as soon as it is done…',
    'Choisir une IA installée sur cet ordinateur': 'Choose an AI installed on this computer', 'Go': 'GB', 'Mo': 'MB', 'Ko': 'KB',
    'Recharger l’IA en mémoire maintenant': 'Reload the AI into memory now',
    'Décharger l’IA : libère la mémoire et la carte graphique (elle se recharge au prochain message)': 'Unload the AI: frees memory and the graphics card (it reloads on the next message)',
    'IA locale rechargée, prête à répondre.': 'Local AI reloaded, ready to reply.',
    "L'IA est en train de travailler : attends la fin de sa réponse (ou arrête-la), puis décharge-la.": 'The AI is working: wait for its reply to finish (or stop it), then unload it.',
    'Déchargement impossible : {}': 'Cannot unload: {}', 'IA déchargée : mémoire et carte graphique libérées. Elle se rechargera toute seule à ton prochain message.': 'AI unloaded: memory and graphics card freed. It will reload by itself on your next message.',
    // Messages du moteur et des téléchargements (main.js, llama.js)
    'Téléchargement du moteur llama.cpp impossible : {}': 'Could not download the llama.cpp engine: {}', 'Une installation est déjà en cours.': 'An installation is already in progress.',
    "Le moteur des IA locales (llama.cpp) n'est pas installé sur cet ordinateur.": 'The local AI engine (llama.cpp) is not installed on this computer.',
    "Le moteur des IA locales n'a pas pu démarrer : {}": 'The local AI engine could not start: {}', 'ollama.com a répondu {}': 'ollama.com responded {}',
    'huggingface.co a répondu {}': 'huggingface.co responded {}', 'nom de modèle invalide': 'invalid model name', 'Installation déjà en cours.': 'Installation already in progress.',
    'Installation annulée.': 'Installation cancelled.', '122 milliards de paramètres (MoE, 10 milliards actifs)': '122 billion parameters (MoE, 10 billion active)', '35 milliards de paramètres (MoE, 3 milliards actifs)': '35 billion parameters (MoE, 3 billion active)', '21 milliards de paramètres (MoE, 3,6 milliards actifs)': '21 billion parameters (MoE, 3.6 billion active)', '2 milliards de paramètres (MoE, 1,3 milliard actif)': '2 billion parameters (MoE, 1.3 billion active)', 'tient entièrement dans {} Go de mémoire graphique : lecture du prompt et écriture rapides': 'fits entirely in {} GB of graphics memory: fast prompt reading and writing', '{} Go de mémoire graphique + mémoire vive ({} Go) : les experts du modèle passent en mémoire vive': '{} GB of graphics memory + RAM ({} GB): the model experts go to RAM', 'espace disque libre insuffisant ({} Go)': 'not enough free disk space ({} GB)', '27 milliards de paramètres': '27 billion parameters', '9 milliards de paramètres': '9 billion parameters',
    '4 milliards de paramètres': '4 billion parameters', '2 milliards de paramètres': '2 billion parameters', 'carte graphique : {} Go de mémoire': 'graphics card: {} GB of memory',
    'sans carte graphique adaptée : processeur {} cœurs, {} Go de mémoire': 'no suitable graphics card: {}-core processor, {} GB of memory',
    "· limité par l'espace disque libre ({} Go)": '· limited by free disk space ({} GB)', 'Téléchargement de llama.cpp (le moteur des IA locales)…': 'Downloading llama.cpp (the local AI engine)…',
    'Installation de llama.cpp… (moins d’une minute)': 'Installing llama.cpp… (less than a minute)', 'Téléchargement de l’IA choisie pour cet ordinateur ({})…': 'Downloading the AI chosen for this computer ({})…',
    'Tout est prêt.': 'All set.', 'aucune IA installée ne sait lire les images (installez {})': 'no installed AI can read images (install {})',
    'aucune IA installée ne sait lire les images': 'no installed AI can read images', 'Dossier des prochains modèles téléchargés': 'Folder for future model downloads',
    'non autorisé': 'not allowed', 'Modèle introuvable sur le disque.': 'Model not found on disk.', 'Déplacement annulé : le modèle est resté à sa place.': 'Move cancelled: the model stayed where it was.',
    'Déplacer {} vers…': 'Move {} to…', 'Le modèle est déjà dans ce dossier.': 'The model is already in this folder.', 'Un modèle du même nom existe déjà dans ce dossier.': 'A model with the same name already exists in this folder.',
    'NyroxDebrid tourne en arrière-plan': 'NyroxDebrid is running in the background', "Rouvrez avec {} ou via l'icône près de l'horloge.": 'Reopen it with {} or from the icon near the clock.',
    '{} est maintenant connecté à NyroxDebrid{}.': '{} is now connected to NyroxDebrid{}.', ' (invité)': ' (guest)', 'Dossier non autorisé pour un invité.': 'Folder not allowed for a guest.',
    'image trop grande pour être ouverte': 'image too large to open', 'Discute avec {}': 'Chatting with {}',
    "ce fichier n'est pas un modèle GGUF": 'this file is not a GGUF model', 'en-tête GGUF illisible': 'unreadable GGUF header',
    'Premier chargement de « {} » : NyroxDebrid mesure les réglages les plus rapides pour cet ordinateur (quelques minutes, jusqu’à 5 pour un très gros modèle ; une seule fois).':
      'First load of “{}”: NyroxDebrid is measuring the fastest settings for this computer (a few minutes, up to 5 for a very large model; only once).',
    '« {} » dépasse la mémoire des cartes et la RAM : une partie sera lue depuis le SSD (lent). Réglages adaptés : grands lots de 2048, {} threads.':
      '“{}” exceeds GPU memory and RAM: part of it will be read from the SSD (slow). Adjusted settings: large batches of 2048, {} threads.',
    'aucune mesure': 'no measurement', '{}/{}t : écriture {}, lecture {}': '{}/{}t: write {}, read {}',
    'Réglages retenus pour « {} » : écriture {} tokens/s, lecture {} tokens/s ({}, {} threads).': 'Settings chosen for “{}”: write {} tokens/s, read {} tokens/s ({}, {} threads).',
    "le moteur llama.cpp n'est pas installé": 'the llama.cpp engine is not installed', 'le moteur ne répond pas': 'the engine is not responding',
    '« {} » a été téléchargé au format propre à Ollama, que llama.cpp ne sait pas lire. Installe sa version GGUF depuis la bibliothèque (Abliterated ou Hugging Face). Détail : {}':
      '“{}” was downloaded in Ollama’s own format, which llama.cpp cannot read. Install its GGUF version from the library (Abliterated or Hugging Face). Details: {}',
    'Chargement de « {} » impossible : {}': 'Could not load “{}”: {}', 'llama.cpp a répondu {}': 'llama.cpp responded {}',
    'version « {} » introuvable dans {}': 'version “{}” not found in {}', '{} introuvable dans le catalogue': '{} not found in the catalog',
    'registry.ollama.ai a répondu {}': 'registry.ollama.ai responded {}', 'aucun fichier de modèle dans ce manifest': 'no model file in this manifest',
    'téléchargement refusé ({})': 'download refused ({})', 'téléchargement de {}': 'downloading {}', 'téléchargement déjà en cours': 'download already in progress',
    'modèle introuvable': 'model not found', 'aucune version de llama.cpp adaptée trouvée sur GitHub': 'no suitable llama.cpp version found on GitHub',
    'github.com a répondu {}': 'github.com responded {}', "llama-server.exe absent de l'archive": 'llama-server.exe missing from the archive',
    "fichier abîmé ou qui n'est pas un document Office": 'damaged file or not an Office document', 'fichier binaire : ce format ne peut pas être lu comme du texte': 'binary file: this format cannot be read as text',
    'chemin du fichier manquant': 'missing file path', '« {} » est un dossier, pas un fichier': '“{}” is a folder, not a file',
    'ancien format Office (.{}) non pris en charge : enregistrez-le en .{}x': 'old Office format (.{}) not supported: save it as .{}x',
    'seules les adresses http et https sont permises': 'only http and https addresses are allowed', 'adresse avec identifiants refusée': 'address with credentials refused',
    "le réseau local n'est pas accessible par cet outil": 'the local network is not reachable with this tool', 'cette adresse renvoie vers le réseau local : refusée': 'this address points to the local network: refused',
    'le site a répondu {}': 'the site responded {}', 'trop de redirections': 'too many redirects',
    // Paramètres de l'IA
    'IA locale au démarrage': 'Local AI at startup', 'Reprend la dernière IA locale utilisée et lance sa vérification': 'Resumes the last local AI used and runs its check',
    'Mémoire de conversation': 'Conversation memory', 'Automatique (32k minimum)': 'Automatic (32k minimum)', 'Grande (64k)': 'Large (64k)',
    'Très grande (128k)': 'Very large (128k)', 'Maximale (256k)': 'Maximum (256k)', 'Niveau de réflexion': 'Thinking level', 'Rapide': 'Fast', 'Normal': 'Normal',
    'Approfondi (moins d’erreurs)': 'Thorough (fewer mistakes)', 'Expert (lent, vérifie et se relit)': 'Expert (slow, checks and reviews itself)',
    'Répartition multi-GPU': 'Multi-GPU split', 'Layer Split (couches)': 'Layer Split (layers)', 'Tensor Split (expérimental)': 'Tensor Split (experimental)',
    'Plus elle est grande, plus l’IA se souvient de la conversation et des documents, mais plus elle peut être lente (au-delà de la carte graphique, la mémoire de l’ordinateur est utilisée).':
      'The larger it is, the more the AI remembers of the conversation and documents, but the slower it may be (beyond the graphics card, the computer’s memory is used).',
    'Rapide : réponses immédiates, sans réflexion. Normal : l’IA réfléchit avant de répondre. Approfondi : elle réfléchit plus, vérifie ses calculs avec un outil et relit sa réponse — plus lent, mais moins d’erreurs. Expert : en plus, elle prouve son code en le testant et fait une relecture critique complète avant de conclure — nettement plus lent.':
      'Fast: instant replies, no thinking. Normal: the AI thinks before replying. Thorough: it thinks more, checks its calculations with a tool and reviews its reply — slower, but fewer mistakes. Expert: on top of that, it proves its code by testing it and does a full critical review before concluding — much slower.',
    'Plusieurs cartes graphiques : Layer Split répartit les couches du modèle entre les cartes (le plus sûr). Tensor Split répartit chaque matrice entre les cartes pour qu’elles calculent ensemble (expérimental, selon le modèle).':
      'Several graphics cards: Layer Split spreads the model’s layers across the cards (safest). Tensor Split spreads each matrix across the cards so they compute together (experimental, depends on the model).',
    'Appliquée au prochain chargement de l’IA': 'Applied the next time the AI loads', '{} est compatible avec Tensor Split · appliquée au prochain chargement': '{} supports Tensor Split · applied on next load',
    '{} n’est pas compatible avec Tensor Split : Layer Split est utilisé': '{} does not support Tensor Split: Layer Split is used',
    'Répartition multi-GPU : appliquée au prochain chargement de l’IA (bouton « Décharger » pour l’appliquer tout de suite).': 'Multi-GPU split: applied the next time the AI loads (use “Unload” to apply it now).',
    'Réflexion rapide : réponses immédiates.': 'Fast thinking: instant replies.', 'Réflexion normale.': 'Normal thinking.',
    'Réflexion approfondie : plus lent, mais l’IA vérifie ses calculs et relit sa réponse.': 'Thorough thinking: slower, but the AI checks its calculations and reviews its reply.',
    'Mode expert : l’IA teste son code et se relit de façon critique avant de conclure. Nettement plus lent.': 'Expert mode: the AI tests its code and reviews itself critically before concluding. Much slower.',
    'Nouvelle mémoire de conversation : appliquée au prochain chat ou au prochain changement d’IA.': 'New conversation memory: applied on the next chat or the next AI change.',
    // Consignes (IA.ma) et mémoire de l'IA
    'Caractéristique IA': 'AI profile', "Consignes de l'IA…": 'AI instructions…', "Modifier les consignes de l'IA": "Edit the AI's instructions",
    "Consignes données à l'IA au début de chaque nouvelle session": 'Instructions given to the AI at the start of each new session',
    "Consignes lues par l'IA au début de chaque nouvelle session": 'Instructions read by the AI at the start of each new session',
    'Modifications non enregistrées': 'Unsaved changes', 'Impossible de lire IA.ma : {}': 'Could not read IA.ma: {}',
    'Tu as des modifications non enregistrées. Fermer quand même ?': 'You have unsaved changes. Close anyway?',
    "Consignes enregistrées : elles s'appliqueront aux prochaines sessions.": 'Instructions saved: they will apply to future sessions.',
    "Mémoire de l'IA": "AI memory", "Voir et corriger ce dont l'IA se souvient": 'See and correct what the AI remembers',
    "Ce dont l'IA se souvient d'une session à l'autre": 'What the AI remembers from one session to the next', 'Mémoire illisible : {}': 'Unreadable memory: {}',
    "{} souvenir{} · gardés d'une session à l'autre": '{} memor{} · kept from one session to the next',
    "Vide pour l'instant : l'IA proposera ses premiers souvenirs en travaillant": 'Empty for now: the AI will suggest its first memories as it works',
    'Aucun souvenir ne correspond.': 'No matching memory.',
    "Quand l'IA fera une erreur que tu corriges, apprendra une de tes préférences ou une info sur un projet, elle te proposera de la retenir.":
      'When the AI makes a mistake you correct, learns one of your preferences or something about a project, it will offer to remember it.',
    'Oublier ce souvenir': 'Forget this memory', 'Clique à nouveau pour confirmer': 'Click again to confirm', 'utilisé {} fois': 'used {} times',
    'pas encore utilisé': 'not used yet', 'modifié {}': 'edited {}', 'écrit par toi': 'written by you', 'proposé par l’IA': 'suggested by the AI',
    'Sujet (ex. nom du projet)': 'Topic (e.g. project name)', 'Le souvenir, en une ou deux phrases…': 'The memory, in one or two sentences…',
    'Rechercher un souvenir…': 'Search memories…', 'Écrire toi-même une note': 'Write a note yourself', "L'IA propose ses souvenirs, tu valides chacun d'eux.": 'The AI suggests its memories, you approve each one.',
    '🧠 Faire le point sur la conversation': '🧠 Review the conversation', "Demande à l'IA de l'onglet ouvert ce qu'elle devrait retenir de cette conversation": 'Ask the AI in the open tab what it should remember from this conversation',
    "Ouvre d'abord la conversation sur laquelle l'IA doit faire le point.": 'First open the conversation the AI should review.',
    "Session éphémère : rien n'y est retenu. Garde la session pour pouvoir mémoriser.": 'Ephemeral session: nothing is kept. Keep the session to be able to remember.',
    'Erreurs': 'Mistakes', 'Préférences': 'Preferences', 'Savoirs': 'Knowledge', 'Tout {}': 'All {}', 'Erreurs {}': 'Mistakes {}', 'Préférences {}': 'Preferences {}', 'Projets {}': 'Projects {}', 'Savoirs {}': 'Knowledge {}', 'Erreurs à ne pas refaire': 'Mistakes to avoid',
    "Préférences de l'utilisateur": "User's preferences", 'Projets et programmes': 'Projects and programs',
    'Fin de tâche, autorisation ou question de l\'IA': 'Task finished, permission request or question from the AI',
    'Discord Rich Presence': 'Discord Rich Presence', 'Affiche sur ton profil Discord le modèle utilisé et la durée (jamais tes conversations)': 'Shows the model in use and the duration on your Discord profile (never your conversations)',
    // Compagnon iPhone
    'Compagnon iPhone': 'iPhone companion', "Accès depuis l'iPhone": 'Access from iPhone', 'Utiliser NyroxDebrid depuis un téléphone connecté au même Wi-Fi': 'Use NyroxDebrid from a phone on the same Wi-Fi',
    'Appairer un appareil': 'Pair a device', 'Même Wi-Fi': 'Same Wi-Fi', 'Partout (Tailscale)': 'Anywhere (Tailscale)', "QR code d'appairage": 'Pairing QR code',
    "Avant tout : sur l'iPhone, ouvre l'app Tailscale (même compte que ce PC) et active-la. Ensuite, avec l'appareil photo de l'iPhone, scanne le QR code : l'appairage se fait tout seul. Tu peux aussi ouvrir le lien et taper le code. Ensuite, dans Safari : Partager → « Sur l'écran d'accueil ». Ouvre l'app une fois et tape le code s'il est demandé : après ça, l'iPhone se reconnecte tout seul, même à distance.":
      'First: on the iPhone, open the Tailscale app (same account as this PC) and turn it on. Then scan the QR code with the iPhone camera: pairing happens automatically. You can also open the link and type the code. Then, in Safari: Share → “Add to Home Screen”. Open the app once and type the code if asked: after that, the iPhone reconnects by itself, even remotely.',
    'Déconnecter tous les appareils': 'Disconnect all devices', 'Invité': 'Guest', 'Propriétaire': 'Owner', 'Passer propriétaire': 'Make owner', 'Passer invité': 'Make guest',
    'Donner à « {} » un accès complet à ce PC (fichiers, commandes, réglages) ?': 'Give “{}” full access to this PC (files, commands, settings)?',
    'Retirer « {} » ? Il ne pourra plus se connecter.': 'Remove “{}”? They will no longer be able to connect.',
    'Supprimer aussi ses conversations et ses fichiers ?\n\nOK : tout supprimer définitivement.\nAnnuler : les garder sur ce PC.': 'Also delete their conversations and files?\n\nOK: delete everything permanently.\nCancel: keep them on this PC.',
    '« {} » a été retiré{}.': '“{}” was removed{}.', 'Leurs conversations restent enregistrées sur ce PC': 'Their conversations stay saved on this PC',
    'Impossible de démarrer : {}': 'Could not start: {}', 'Même Wi-Fi : {}': 'Same Wi-Fi: {}', 'Aucun Wi-Fi détecté': 'No Wi-Fi detected',
    'Partout : installe Tailscale sur le PC et l’iPhone': 'Anywhere: install Tailscale on the PC and the iPhone',
    'Invité : ses propres conversations, l’IA limitée à son dossier, aucun accès à tes fichiers, commandes ni réglages.': 'Guest: their own conversations, the AI limited to their folder, no access to your files, commands or settings.',
    'Propriétaire : accès complet à ce PC, comme toi. À réserver à tes propres appareils.': 'Owner: full access to this PC, like you. Only for your own devices.',
    'Aucune adresse disponible': 'No address available', 'Lien copié.': 'Link copied.', 'Valable encore {}:{} · clique pour un nouveau code': 'Valid for {}:{} more · click for a new code',
    'Code expiré : clique pour en afficher un nouveau': 'Code expired: click to show a new one', 'Tous les appareils ont été déconnectés.': 'All devices have been disconnected.',
    'Affiche un QR code et un code à 6 chiffres, valables 5 minutes': 'Shows a QR code and a 6-digit code, valid for 5 minutes',
    'disponible seulement sur le PC': 'only available on the PC', 'Réservé au propriétaire du PC.': 'Reserved for the PC owner.',
    'Code expiré : affiche un nouveau code sur le PC.': 'Code expired: show a new code on the PC.', 'Cet appareil n’est plus autorisé sur ce PC.': 'This device is no longer allowed on this PC.',
    'Fichier hors de ton dossier.': 'File outside your folder.', 'Lien expiré.': 'Link expired.', 'erreur du PC': 'PC error', 'Téléchargement impossible.': 'Download failed.',
    'format d’image non pris en charge': 'unsupported image format', '{} Vérifie que :': '{} Check that:', 'Ton PC ne répond pas.': 'Your PC is not responding.',
    '« {} » ne répond pas.': '“{}” is not responding.', 'PC injoignable': 'PC unreachable',
    'le PC est allumé et NyroxDebrid est ouvert ;': 'the PC is on and NyroxDebrid is open;', "l'accès iPhone est activé dans ses Paramètres ;": 'iPhone access is enabled in its Settings;',
    "hors de chez toi : Tailscale est activé sur l'iPhone.": 'away from home: Tailscale is enabled on the iPhone.', 'Échec de l’appairage.': 'Pairing failed.',
    'Connecter cet iPhone': 'Connect this iPhone', 'à « {} »': 'to “{}”',
    'Sur ce PC : Paramètres → Compagnon iPhone → « Appairer un appareil ». Tape le code affiché, ou scanne le QR code.': 'On this PC: Settings → iPhone companion → “Pair a device”. Type the code shown, or scan the QR code.',
    'À faire une seule fois : ensuite, cet iPhone se reconnecte tout seul, même à distance.': 'Only needed once: after that, this iPhone reconnects by itself, even remotely.',
    'PC injoignable : NyroxDebrid est-il ouvert ?': 'PC unreachable: is NyroxDebrid open?', 'Autre PC détecté': 'Different PC detected',
    "Cette adresse mène maintenant à « {} », qui n'est pas le PC de ce lien. Cela arrive quand l'adresse d'un PC change sur le réseau. Pour retrouver ton PC, utilise son adresse Tailscale.":
      'This address now leads to “{}”, which is not the PC from this link. This happens when a PC’s address changes on the network. To find your PC, use its Tailscale address.',
    'Continuer avec « {} »': 'Continue with “{}”', 'Mise à jour': 'Update', 'NyroxDebrid {} : chargement de la nouvelle version…': 'NyroxDebrid {}: loading the new version…',
    'Ce code a expiré ou a déjà servi.': 'This code has expired or was already used.', 'Connexion à « {} »…': 'Connecting to “{}”…', 'Connexion à ton PC…': 'Connecting to your PC…',
    // Premier lancement
    'Préparation de NyroxDebrid': 'Setting up NyroxDebrid', 'Préparation du premier lancement': 'First launch setup', 'pour cette première préparation uniquement': 'for this first setup only',
    'Pour que vous ayez une IA prête à l’emploi sans rien régler, NyroxDebrid vous propose d’installer,': 'So that you get a ready-to-use AI without any setup, NyroxDebrid offers to install,',
    'une seule fois': 'just once', ', les suppléments ci-dessous depuis leurs sites officiels. Ensuite, l’IA intégrée fonctionne': ', the extras below from their official websites. After that, the built-in AI works',
    ', directement sur cet ordinateur : vos conversations ne le quittent pas.': ', directly on this computer: your conversations never leave it.',
    'le moteur qui fait tourner les IA sur cet ordinateur (cartes graphiques + mémoire)': 'the engine that runs AIs on this computer (graphics cards + memory)',
    'L’IA adaptée à votre ordinateur': 'The AI suited to your computer', 'voit les images et parle français': 'sees images and speaks French',
    'Continuer en arrière-plan': 'Continue in the background', '{} ({}) — choisie d’après {}': '{} ({}) — chosen based on {}',
    '{} — voit les images et parle français': '{} — sees images and speaks French', 'déjà installé': 'already installed',
    'Cliquez sur « Installer » pour commencer.': 'Click “Install” to start.', 'Vous pourrez installer le moteur llama.cpp plus tard depuis le menu de l’IA.': 'You can install the llama.cpp engine later from the AI menu.',
    'La préparation continue en arrière-plan.': 'Setup continues in the background.', 'La préparation n’a pas abouti : {}. Vérifiez la connexion Internet puis réessayez.': 'Setup did not complete: {}. Check your Internet connection and try again.',
    'Tout est prêt : votre IA intégrée fonctionne maintenant sans Internet.': 'All set: your built-in AI now works without Internet.', 'NyroxDebrid est prêt : l’IA intégrée est installée.': 'NyroxDebrid is ready: the built-in AI is installed.',
    // Mises à jour
    '↻ Relancer pour appliquer la mise à jour': '↻ Restart to apply the update', '⬆ Installer la mise à jour {}': '⬆ Install update {}',
    'Un Setup plus récent est sur le Bureau : fermer l’application et lancer l’installation': 'A newer Setup is on the Desktop: close the app and start the installation',
    'Une mise à jour a été appliquée : relancer l’application pour l’utiliser': 'An update was applied: restart the app to use it',
    'L’IA est en train de répondre : relancer maintenant va interrompre sa réponse. Relancer quand même ?': 'The AI is replying: restarting now will interrupt its reply. Restart anyway?',
  };

  // Gabarits « {} » → expressions régulières ; textes fixes → recherche directe
  const exact = new Map(), patterns = [], frags = [];
  const esc = (s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  const norm = (s) => s.trim().replace(/\s+/g, ' '); // textes du HTML coupés sur plusieurs lignes
  for (const [raw, en] of Object.entries(EN)) {
    const fr = norm(raw);
    // fragment (commence par « , », « · » ou « ( ») : remplacé aussi à l'intérieur d'une phrase
    if (/^[,(·]/.test(fr)) frags.push([new RegExp(fr.split('{}').map(p => esc(p).replace(/[{}]/g, '\\$&')).join('([\\s\\S]*?)'), 'g'), en.trim()]);
    if (!fr.includes('{}')) { exact.set(fr, en); continue; }
    const parts = fr.split('{}');
    const re = new RegExp('^' + parts.map((p, i) => esc(p).replace(/[{}]/g, '\\$&') + (i < parts.length - 1 ? (i === parts.length - 2 && parts[i + 1] === '' ? '([\\s\\S]*)' : '([\\s\\S]*?)') : '')).join('') + '$');
    patterns.push([re, en, fr.length]);
  }
  patterns.sort((a, b) => b[2] - a[2]); // les gabarits les plus précis d'abord
  function fill(en, m) {
    let k = 0;
    return en.replace(/\{(\d*)\}/g, (_, n) => { const v = n ? m[Number(n)] : m[++k]; if (n) k = Number(n); return v === undefined ? '' : inline(tr(v)); });
  }
  function inline(s) { for (const [re, en] of frags) s = s.replace(re, (...m) => { let k = 0; return en.replace(/\{\}/g, () => m[++k] || ''); }); return s; }
  function tr(s) {
    if (typeof s !== 'string' || !s.trim()) return s;
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = norm(s);
    let out = exact.get(core);
    if (out === undefined) for (const [re, en] of patterns) { const m = core.match(re); if (m) { out = fill(en, m); break; } }
    if (out === undefined) { const t = inline(core); if (t !== core) out = t; } // fragment seul dans une phrase (ex. « 6.2 s · 1 étape »)
    return out === undefined ? s : lead + out.trim() + trail;
  }

  // ---------- Traduction de l'interface affichée (fenêtre) ----------
  // Jamais traduits : messages de l'IA et de l'utilisateur, code, terminal, champs de saisie
  const SKIP = '.md, .bubble, pre, code, textarea, input, .xterm, [contenteditable], .hljs, [data-noi18n]';
  const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  function translateNode(n) {
    if (n.nodeType === 3) {
      const p = n.parentElement;
      if (!p || p.closest(SKIP)) return;
      const t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t;
    } else if (n.nodeType === 1) {
      if (n.closest(SKIP) && !n.matches('input, textarea')) return;
      for (const a of ATTRS) if (n.hasAttribute(a)) { const v = n.getAttribute(a), t = tr(v); if (t !== v) n.setAttribute(a, t); }
      if (n.matches('input, textarea')) return;
      for (const c of n.childNodes) translateNode(c);
    }
  }
  function start(lang) {
    if (lang === 'fr' || typeof document === 'undefined') return;
    document.documentElement.lang = 'en';
    translateNode(document.body);
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(translateNode);
        else if (m.type === 'characterData') translateNode(m.target);
        else if (m.type === 'attributes') translateNode(m.target);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    // boîtes de dialogue natives
    for (const k of ['alert', 'confirm', 'prompt']) { const f = window[k].bind(window); window[k] = (msg, ...a) => f(tr(msg), ...a); }
  }

  const I18N = { tr, start, EN };
  if (typeof module !== 'undefined' && module.exports) module.exports = I18N;
  else root.I18N = I18N;
})(typeof window !== 'undefined' ? window : globalThis);
