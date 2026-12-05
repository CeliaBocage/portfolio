# 👩‍💻 Célia Bocage - Portfolio Web

Bienvenue sur le dépôt GitHub de mon portfolio en ligne. Ce site, conçu comme un CV interactif, détaille mon parcours d'étudiante en ingénierie informatique à l'EPITA, mes compétences techniques, ainsi que mes projets et engagements associatifs.

## 🎯 Objectif

Ce portfolio présente mon parcours d'élève ingénieure à l'EPITA (majeure Cybersécurité & Système) et d'**apprentie cybersécurité chez HORIBA ABX** (sept. 2026 - juil. 2029). Je ne suis pas en recherche de poste.

## 📂 Contenu du Portfolio

Le site est structuré autour de plusieurs axes détaillant mon profil :

### 🎓 **[Formations](navigation/formations.html)**
Un aperçu de mon parcours académique :
* **EPITA (2023 - 2029) :** cycle préparatoire, puis cycle ingénieur en apprentissage, majeure Cybersécurité & Système.
* **ATU Sligo, Irlande (Jan. - Juin 2025) :** Semestre international axé sur le Game Design et le développement logiciel.
* **Certifications :** BAFA (Spécialisation scoutisme) et TOEIC/TOEFL.

### 💼 **[Expériences Professionnelles](navigation/experiences.html)**
Mes expériences en entreprise :
* **Apprentissage cybersécurité - HORIBA ABX (sept. 2026 - juil. 2029) :** sécurité du logiciel embarqué de dispositifs médicaux (audits, conformité cryptographique, SBOM).
* **Stage AI Governance - Weborama (mai - août 2026) :** DB360, une base d'événements alimentée par un agent IA via MCP et mise en production ; encadrement de l'usage de l'IA.
* **Stage Data Science - ArtMajeur (oct. 2025 - mai 2026) :** analyse de données, embeddings BERT, SQL, Python et tableaux de bord.
* **Jobs d'été & saisonniers :** Commis de salle (Hôtel Eldorado 4*) et Réceptionniste en pharmacie. Développement de l'autonomie et de l'adaptabilité.

### 💻 **[Projets Techniques](navigation/projets.html)**
Présentation détaillée de mes réalisations académiques et personnelles :
* **DB360 (Node.js/MongoDB) :** journal d'événements horodatés pour expliquer les variations de trafic.
* **Villa d'Audenge (Next.js) :** site en quatre langues d'une maison de vacances, avec espace propriétaire.
* **Command-Taker La Cave (Next.js/Prisma) :** prise de commande au bar et bilan des soirées de l'association.
* **Kōan :** contribution à un agent IA open source d'Anantys.
* **Logiciel OCR (C) :** Résolution de mots cachés utilisant le Machine Learning et l'analyse d'image.
* **Jeu Vidéo 3D (Godot/C#) :** Modélisation Blender, scripts C# et gestion de menus dynamiques (JSON).
* **Application de Cuisine (C#/XAML) :** Gestion de recettes avec base de données SQL et LinQ.

### 🤝 **[Vie Associative](navigation/vie-associative.html)**
Mon engagement bénévole :
* **Staff' Communication EPITA :** Représentation de l'école et encadrement d'événements.
* **La Cave :** Présidence de l'association du terroir de l'EPITA (200 membres), dégustations et prestations traiteur.
* **Scouts et Guides de France :** Animation et encadrement de jeunes (Responsabilité & Pédagogie).

### 🚩 **[Passions & Cybersécurité](navigation/passions.html)**
* **Cybersécurité (Autodidacte) :** Pratique active de CTF et Pentesting sur **TryHackMe**, **HackTheBox**, **RootMe**.
* **Loisirs :** Photographie, Voyage, Rugby, Œnologie, Surf, Plongée.

---

## 🛠️ Technologies Utilisées

* **Front :** HTML5, CSS3 et JavaScript sans framework.
* **API :** fonctions serverless Node.js (dossier `api/`), hébergées sur Vercel.
* **Base de données :** Turso (libSQL), pour les cartes, les publications, les textes modifiables, les messages et les visites.
* **Tests :** `node:test`, lancés par GitHub Actions à chaque push et pull request.

## 🇬🇧 Version anglaise

Le site existe en anglais sous `/en/…` (`/en`, `/en/navigation/cv`…). Un bouton FR / EN, ajouté par `assets/js/i18n.js`, mène à la même page dans l'autre langue. Les pages déclarent leurs versions (`hreflang`), et le sitemap annonce les deux langues.

* **Pages statiques :** `en/` est **généré**, il ne se modifie pas à la main. Après un changement d'une page française, lancer :
  ```bash
  node scripts/build-en.js
  ```
  Les traductions sont des paires [français, anglais] dans `scripts/i18n/pages.en.js`. Si un texte français a changé, sa paire ne trouve plus rien : le script et les tests échouent en indiquant le texte à retraduire.
* **Textes écrits en JavaScript** (boutons, filtres, messages) : dictionnaire de `assets/js/i18n.js`.
* **Fiches et publications :** colonne `i18n` des tables `cards` et `posts` (`lib/i18n.js`), servie par l'API avec `?lang=en`. Un champ sans traduction garde le français. Les traductions sont dans `scripts/i18n/{cards,posts}.en.js`, les étiquettes dans `scripts/i18n/terms.en.js`. Pour les écrire en base :
  ```bash
  node --env-file=.env.local scripts/translate-en.js
  ```
  Sans option, le script n'écrit rien : il affiche ce qui changerait, et signale les fiches modifiées dans l'admin depuis leur traduction. Ajouter `--write` pour écrire.
* **Textes modifiables :** sur les pages anglaises, seules les clés préfixées `en.` de `site_content` s'appliquent (par exemple `en.home.role`).
* **Non traduits :** le CV PDF, les textes des schémas SVG, l'espace admin et les jeux cachés.

## 📰 Flux RSS

Les publications en ligne sont annoncées sur `/rss.xml` (en anglais : `/en/rss.xml`), généré depuis la base par [`api/rss.js`](api/rss.js) : titre, résumé, catégories et date, sans le texte complet. Les brouillons n'y figurent pas. Le flux est mis en cache une heure : une nouvelle publication peut donc tarder à y apparaître. Comme le sitemap, il ne fonctionne qu'avec Vercel.

## 🚀 Installation & Visualisation

1.  Cloner ce dépôt et installer les dépendances :
    ```bash
    git clone https://github.com/CeliaBocage/portfolio.git
    cd portfolio
    npm install
    ```
2.  Copier `.env.example` vers `.env.local` et renseigner les variables.
3.  Lancer le site avec son API (nécessite la [CLI Vercel](https://vercel.com/docs/cli)) :
    ```bash
    vercel dev
    ```

Ouvrir directement `index.html` ne suffit pas : les cartes et les publications viennent de l'API.

Pour lancer les tests (aucun accès à la base de production) :

```bash
npm test
```

## 🔐 Espace admin

Un tableau de bord privé permet de gérer le contenu sans toucher au code :

* **URL :** `/navigation/admin`
* **Fonctions :** modifier **tous les textes du site** (accueil, CV, CV express, introductions des pages, sous-titre…), créer / modifier / réordonner / supprimer les **cartes** et les **publications**, consulter les **statistiques de visites** et les **messages de contact**.
* **Accès :** protégé par mot de passe. Dans Vercel, définir `ADMIN_PASSWORD_HASH` (empreinte scrypt générée par `node scripts/hash-password.js`) ou, à défaut, `ADMIN_PASSWORD` en clair. Sans l'une des deux, toute écriture est refusée. Après 10 échecs en 15 minutes, l'adresse IP est bloquée un quart d'heure ; le formulaire de contact accepte 5 messages par heure et par adresse.
* **Édition avec aperçu :** l'onglet *Textes des pages* affiche la vraie page à côté de la liste de ses blocs ; on clique un texte dans l'aperçu pour le modifier (éditeur visuel ou HTML), le changement s'affiche en direct, puis *Tout enregistrer*. Les cartes et publications s'ouvrent dans un éditeur plein écran avec aperçu (ordinateur / téléphone), étiquettes avec suggestions, brouillon gardé automatiquement dans le navigateur.
* **Navigation :** `Ctrl K` recherche tout (textes, cartes, posts, pages), onglets dans l'URL (`#pages/cv`, `#cards/12`…), raccourcis `1`–`6`, `/`, `N`, `R`, `Ctrl+S`, `Échap`.

### Textes modifiables

Chaque élément HTML marqué `data-edit="clé"` (par ex. `<p data-edit="cv.intro">`) est un bloc modifiable. Le HTML du fichier reste le **texte d'origine** ; une valeur enregistrée dans la table `site_content` le remplace sur le site via `assets/js/content.js`, sans redéploiement. *Texte d'origine* dans l'admin supprime la ligne et rétablit le fichier.

Pour rendre un nouveau passage modifiable : ajouter `data-edit="page.nom"` sur l'élément (clé unique, en minuscules) et vérifier que la page charge `assets/js/content.js`. Il apparaît tout seul dans l'admin.

### Statistiques de visites

Chaque vue est enregistrée dans la table `visits` avec sa date. `visit_details` la complète (provenance, campagne `utm_*`, appareil, navigateur, pays et ville fournis par Vercel, temps passé, profondeur de lecture) et `visit_events` note les actions (CV téléchargé, liens externes, email, formulaire commencé ou envoyé, impression, copie, sections lues, filtres, thème, terminal, canards, jeux, CTF). Les deux tables sont créées automatiquement au premier appel ([`lib/analytics.js`](lib/analytics.js)) ; la collecte est dans [`assets/js/track.js`](assets/js/track.js). Les statistiques de plus de **13 mois** sont effacées automatiquement (`purgeOld`, lancée au passage des visites, au plus toutes les 6 heures) et l'identifiant du navigateur est renouvelé au même terme ; les messages de contact ne sont pas concernés. L'onglet *Visites* de l'admin les analyse par période (indicateurs et évolution, courbe, jours et heures, parcours vers le contact, qualité des visites par source, durée et profondeur des visites, fidélité, sources, pages et temps de chargement, sections lues, curiosités, adresses 404, parcours des visites, export CSV).

Pour savoir quel envoi amène des visites, ajouter un paramètre au lien partagé, par exemple `https://www.celiabocage.com/?utm_source=cv-pdf`. Les robots qui se déclarent ne sont pas comptés. À connaître aussi :

* Le **code de session** vit dans le `localStorage` du navigateur : un visiteur reste le même visiteur d'une visite à l'autre. Avant, il était en `sessionStorage` et chaque onglet comptait pour une personne différente.
* **Vos propres visites ne sont pas comptées.** Le drapeau est posé automatiquement à la connexion à l'espace admin. Pour le poser ou le retirer à la main sur un appareil : ouvrir n'importe quelle page avec `?notrack=1` ou `?notrack=0`.

L'ancien compteur sans dates (`visits_legacy`, 48 vues) a été abandonné : il est supprimé de la base au premier ménage automatique.

### Alerte email des messages

Chaque message du formulaire de contact est **écrit en base d'abord, envoyé par email ensuite** (via [Resend](https://resend.com)). Si l'envoi échoue ou n'est pas configuré, le message reste consultable dans l'espace admin, qui affiche l'état de l'envoi (`sent`, `failed`, `pending`, `disabled`) et le bouton **Tester l'envoi d'email** pour vérifier la configuration sans attendre un vrai message.

Sans `RESEND_API_KEY` ni `CONTACT_TO_EMAIL`, tout fonctionne : il n'y a simplement pas d'alerte email.

Les modifications sont écrites directement dans la base Turso et apparaissent sur le site **sans redéploiement**.

### Variables d'environnement

Voir [`.env.example`](.env.example). À définir dans Vercel :

* Obligatoires : `TURSO_DB_URL`, `TURSO_DB_TOKEN`, `ADMIN_PASSWORD_HASH` (ou `ADMIN_PASSWORD`).
* Pour l'alerte email : `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, et `MAIL_FROM` si le domaine d'envoi est vérifié dans Resend.

## 📦 SBOM

La page `/sbom`, derrière un verrou de CTF, liste les composants du site et leur fin de vie. Le verrou est un jeu : [`assets/sbom.json`](assets/sbom.json) (format CycloneDX) reste public.

Après une mise à jour de dépendance, ou pour revérifier les dates : modifier au besoin [`scripts/build-sbom.js`](scripts/build-sbom.js) (dont `CHECKED`), puis lancer `node scripts/build-sbom.js`. Un test échoue si le fichier ne correspond plus à `package-lock.json`.

## 🔗 Partage, mentions légales et signalement

* `middleware.js` fait passer les publications et les fiches par `api/page.js`, qui écrit leurs balises de partage (Open Graph) dans la page. Les images SVG sont remplacées par l'image du site. Ceci ne fonctionne que sur Vercel.
* Les données collectées sont décrites dans `navigation/mentions-legales.html`, à tenir à jour si elles changent.
* `.well-known/security.txt` indique où signaler une faille. Sa date `Expires` (1er décembre 2027) est à renouveler.

## 📧 Contact

Pour toute question ou envie d'échanger :

* **Email :** [celia.bocage.pro@gmail.com](mailto:celia.bocage.pro@gmail.com)
* **LinkedIn :** [Célia Bocage](https://www.linkedin.com/in/célia-bocage-549b082ab)
* **Localisation :** Le Kremlin-Bicêtre / Villejuif

---
*© 2026 Célia Bocage - Tous droits réservés.*