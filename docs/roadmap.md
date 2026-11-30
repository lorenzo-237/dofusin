# Roadmap — application DofusIn

Statut : document de travail, pas de calendrier. Les cases non cochées
sont à faire ; les points marqués **À décider** attendent un choix.

## 1. Motifs et précisions (tags) : rendre la saisie et la recherche compréhensibles

On **garde les tags libres** (chacun peut en créer). Le problème n'est pas
le principe mais la façon de les présenter : le mot « tag » ne parle pas aux
joueurs, la saisie passe par une modale, la liste n'est pas triée de façon
utile, et certains motifs se contredisent.

### État actuel (constaté dans le code)

- **Motifs** : cases à cocher multiples (`AVAILABILITY_PURPOSES`), rien
  n'empêche de cocher « Propose du PL » **et** « Cherche du PL », ni « Fait
  passer un donjon » **et** « Cherche un passage ».
- **Tags** : un bouton par groupe ouvre `TagPickerDialog` (modale), en
  Disponibilité comme en Recherche.
- **Ordre de la liste** : ni les plus récents, ni les plus utilisés.
  `GET /api/tags` renvoie « Tous » puis les **20 premiers par ordre
  alphabétique** du groupe (`orderBy: label asc, take: 20`), sans pagination.
- **« Mes tags »** : un joueur **ne voit pas** par défaut les tags qu'il a
  créés. `Tag` ne stocke pas son créateur, et la liste est la même pour tout
  le monde. Ses tags déjà choisis s'affichent en surbrillance seulement s'ils
  tombent dans ces 20 premiers ; sinon ils n'apparaissent qu'en pastilles
  sous la liste.
- **Fréquence** : rien n'est stocké. On pourrait compter les `AvailabilityTag`
  existants, mais ça ne refléterait que les dispos actuelles, sans
  historique.

### 1.1 Motifs exclusifs par paire

- [x] « Propose du PL » / « Cherche du PL » : c'est l'un **ou** l'autre.
      Cocher l'un décoche l'autre. Idem « Fait passer un donjon » / « Cherche
      un passage ». Les autres motifs restent cumulables (on peut être dispo
      pour une quête **et** du farm).
- [x] Même règle côté API (`availabilityInputSchema` : refuser une dispo qui
      contient les deux côtés d'une paire), sinon un ancien client ou un appel
      direct pourrait toujours créer la combinaison.
- Pas de migration des données : aucun utilisateur réel, la base sera
  remise à zéro à la sortie.

### 1.2 Disponibilité en 2 étapes

1. **Pourquoi es-tu dispo ?** : choix des motifs (avec la règle 1.1).
2. **Une section par motif choisi**, avec un titre propre au motif. Le mot
   « tag » n'apparaît nulle part à l'écran.

Libellés proposés (à ajuster), par **motif** et non par groupe, parce que
« propose » et « cherche » ne se formulent pas pareil :

| Motif | Titre de la section | Option « Tous » |
|---|---|---|
| Quête | Quelles quêtes ? | Toutes les quêtes |
| Farm | Que farmes-tu ? | N'importe quoi |
| Donjon en équipe | Quels donjons ? | N'importe quel donjon |
| Propose du PL | Où proposes-tu du PL ? | Partout |
| Cherche du PL | Où cherches-tu du PL ? | Peu importe |
| Fait passer un donjon | Quels donjons fais-tu passer ? | Tous les donjons |
| Cherche un passage | Quel donjon veux-tu passer ? | Peu importe |
| Autre | Précise | — |

- [x] Une constante `PURPOSE_COPY` dans `game-data.ts` (titre, texte de
      l'option « Tous », placeholder de la barre de recherche, bouton de
      création « Ajouter « … » ») réutilisée partout.
- [x] Les précisions déjà choisies par le joueur apparaissent **en premier**
      dans sa section. Pas besoin de stocker le créateur : ce sont celles de
      sa propre dispo, déjà connues.
- [x] Même sélecteur intégré qu'en Recherche (1.3), plus de modale.
      Chaque motif est une ligne **repliable** (titre + résumé de la
      sélection), une seule ouverte à la fois, pour que la carte reste
      courte quand plusieurs motifs sont cochés.
- [x] À l'activation, la dispo coche par défaut tous les motifs « d'aide »
      (côté « propose » des paires), plus les deux côtés à la fois.

### 1.3 Recherche : sélecteur intégré, sans modale

Une fois **un** motif choisi, la zone des précisions s'affiche dans le même
cadre que les filtres :

- titre adapté au motif (même `PURPOSE_COPY`) ;
- **barre de recherche** ;
- **grille** de précisions sous forme de pastilles, triées par **popularité**
  (1.4), avec « Tous » épinglé en premier ;
- **pagination** : une page de 8 pastilles (grille 2 colonnes) et un bouton « Voir plus », pas
  la liste entière.

- [x] Composant `PurposeDetailPicker` (inline) qui remplace
      `TagPickerDialog` en Recherche, en Disponibilité et dans l'assistant
      d'Entraide, puis suppression de la modale.
- [x] `GET /api/tags` : paramètres `page` / `pageSize`, réponse
      `{ items, hasMore }`. Pagination par numéro de page plutôt que par
      curseur, car le tri par popularité change d'ordre au fil des usages ;
      un léger décalage entre deux pages est acceptable pour ce cas. Mettre
      à jour `ApiClient.searchTags`, `HttpApiClient`, `MockApiClient`.
- [x] En Recherche, ne pas proposer la création d'une précision (on cherche
      parmi celles qui existent) ; la création reste réservée à la
      Disponibilité.

### 1.4 Popularité : stocker l'usage

Recommandé : **un compteur sur `Tag`**, plutôt que recalculer à partir des
dispos actuelles. Ça garde un historique et permet, avec le temps, de voir
quelles activités les joueurs proposent vraiment.

- [x] `Tag.usageCount Int @default(0)` + `Tag.lastUsedAt DateTime?`.
      Incrémenté quand une précision est **ajoutée** à une dispo (seulement
      la différence avec la dispo précédente, pour ne pas compter chaque
      réactivation quotidienne).
- [x] `Tag.searchCount Int @default(0)` : incrémenté quand la précision est
      utilisée comme filtre en Recherche (`GET /helpers`) ou ciblée par une
      demande d'entraide. Il mesure la **demande** là où `usageCount` mesure
      l'**offre**.
- [x] Tri croisé : chaque côté voit en premier ce que l'autre côté utilise,
      pour que le vocabulaire converge.

      | Écran | Tri | Pourquoi |
      |---|---|---|
      | Recherche | `usageCount` (offre) | Choisir une précision que des joueurs dispo ont vraiment, donc qui donne des résultats. Trier par `searchCount` mettrait en avant ce que d'autres cherchent, potentiellement sans aucun joueur dispo derrière. |
      | Disponibilité | `searchCount` (demande) | Le joueur dispo voit les mots que les chercheurs utilisent et les reprend, au lieu d'inventer une variante. |
      | Admin | Les deux côte à côte | Un tag très cherché mais peu proposé = un besoin non couvert. |

      Ordre complet : `isSystem desc`, puis le compteur de l'écran `desc`,
      puis `label asc`. `GET /api/tags` prend un paramètre `sort=usage|search`.
- [ ] Le compteur `searchCount` est approximatif : `GET /helpers` est rappelé
      à chaque changement de filtre (classe, niveau…), donc une même
      recherche peut compter plusieurs fois. Le classement relatif reste
      utile. À affiner (une fois par joueur/tag/jour) seulement si les
      chiffres deviennent trompeurs.
- Pas d'initialisation des compteurs : la base repart de zéro à la sortie.

### Ce qui reste un risque avec des tags libres

Les doublons et synonymes (« BR » / « Bouftou Royal ») restent possibles.
Le tri par popularité les atténue : la variante la plus utilisée remonte, et
les joueurs la choisissent plutôt que d'en créer une autre. Pour le reste,
l'admin fusionne (`admin-roadmap.md` § 2).

## 2. Taille de la fenêtre : tailles fixes au lieu d'une fenêtre redimensionnable

### Le problème

`tauri.conf.json` : `width: 430`, `height: 900`, `minWidth: 380`,
`minHeight: 700`, `resizable: true`. L'UI est entièrement pensée pour mobile
(une colonne). Redimensionner n'apporte rien et peut casser la mise en page
(fenêtre étirée en largeur, contenu perdu au milieu).

### Solution proposée

Deux tailles fixes, au choix dans **Paramètres** (`settings-store.ts`
existe déjà pour l'option de réduction) :

| Mode | Taille (logique) | Mise en page |
|---|---|---|
| **Compact** (défaut) | 430 × 860 | Mise en page actuelle, une colonne. |
| **Large** | ~900 × 860 | Deux colonnes sur les écrans où ça aide (voir ci-dessous). |

860 de haut plutôt que 900 pour tenir sur un écran 1080p avec la barre
des tâches, avec une marge.

### Étapes

- [ ] Phase 1 — **Compact fixe** : `resizable: false` (et retirer
      `minWidth` / `minHeight`) dans `tauri.conf.json`. Configurer
      `tauri-plugin-window-state` pour ne restaurer que la **position**
      (`StateFlags::POSITION`), sinon il restaure une ancienne taille et
      contredit la taille fixe. Limiter la hauteur à la zone de travail de
      l'écran si l'écran est plus petit (`currentMonitor()`).
- [ ] Phase 2 — **Mode Large** : réglage « Taille de la fenêtre » dans
      Paramètres → `getCurrentWindow().setSize(new LogicalSize(...))`
      (permission `core:window:allow-set-size` à ajouter dans
      `capabilities/default.json`), appliqué au démarrage et au changement.
- [ ] Phase 2 — mise en page large, écran par écran (breakpoint Tailwind
      sur la largeur de la fenêtre) :
  - Recherche : filtres à gauche, résultats à droite.
  - Mes persos / Mes métiers : liste à gauche, formulaire à droite au lieu
    du `Sheet` du bas.
  - Entraide : « Reçues » et « Mes réponses » côte à côte.
  - Les autres écrans restent en une colonne centrée (largeur max), sans
    effort supplémentaire.
- [ ] **À décider** : en mode Large, garder la navigation du bas ou passer
      à une barre latérale.

## 3. Expérience joueur : points sensibles

Issus d'une revue d'ensemble. Classés par priorité ; les points 3.1 à 3.4
viennent de problèmes constatés dans le code, les suivants relèvent de la
conception.

### 3.1 Fin de journée calée sur l'heure du serveur (priorité haute, correctif simple)

`todayISODate()` (`dofusin-api/src/lib/date.ts`) utilise l'heure **locale du
serveur**, et aucun fuseau n'est configuré (ni dans `ecosystem.config.cjs`
ni dans `.env`). Si le VPS est en UTC, toutes les dispos expirent à 1 h ou
2 h du matin heure française, en pleine soirée de jeu.

- [ ] Vérifier le fuseau du VPS ; définir `TZ=Europe/Paris` pour le
      process de l'API (`ecosystem.config.cjs`).
- [ ] **À décider** : garder « dispo jusqu'à minuit » ou passer à une
      durée fixe (ex. dispo valable N heures après activation).

### 3.2 Sauvegardes de dispo perdues ou silencieuses (priorité haute)

- L'écran Dispo n'affiche aucun message d'erreur (commenté comme tel dans
  `character-availability-card.tsx`).
- L'état affiché n'est mis à jour qu'au retour de l'API, et chaque
  sauvegarde repart de l'état affiché au moment du clic
  (`handleFieldChange` dans `routes/_authenticated/availability.tsx`).
  Deux clics rapides (deux précisions coup sur coup) : la seconde
  sauvegarde écrase la première. Le sélecteur de précisions intégré rend ce
  cas plus fréquent.

- [ ] Mise à jour optimiste de l'affichage + sauvegardes mises en file
      (une à la fois, chacune partant du dernier état voulu).
- [ ] Toast d'erreur si une sauvegarde échoue, avec retour à l'état serveur.

### 3.3 Joueurs « fantômes » (priorité haute, le plus important pour la confiance)

Une dispo ne se coupe que si le joueur ferme l'appli proprement (fenêtre de
confirmation → `deactivateAll`). Plantage, veille du PC, coupure de
Windows, ou appli réduite dans le systray alors que le joueur est parti :
la dispo reste affichée jusqu'à la fin de la journée. Pour celui qui
cherche, c'est le pire scénario (il écrit à quelqu'un qui n'est pas là).

- [ ] Présence : le serveur connaît déjà les connexions WebSocket actives.
      N'afficher en Recherche (et ne notifier) que les comptes vus depuis
      moins de X minutes, ou afficher « inactif depuis 20 min ».
- [ ] **À décider** : masquer les inactifs ou seulement les signaler.

### 3.4 Événements d'Entraide perdus après une coupure réseau

`ws-client.ts` se reconnecte seul (délai fixe de 3 s), mais les listes
d'Entraide ne sont rechargées par REST qu'à la connexion au compte. Les
demandes arrivées pendant la coupure (Wi-Fi, veille) n'apparaissent pas.

- [ ] Recharger les listes d'Entraide (`incoming`, `mine`, `accepted`) à
      chaque reconnexion du WebSocket.

### 3.5 Trop de notions à comprendre

Motifs, précisions, gratuit / payant, dispos persos et métiers, demandes
d'entraide avec places, xp, strikes, litiges… et **deux seuils de niveau**
faciles à confondre (`notifyMinLevel` du joueur vs `targetMinLevel` de la
demande).

- [ ] Prise en main courte (3 écrans) après l'inscription.
- [ ] Infobulle sur chaque notion non évidente (seuil de notification en
      priorité).

### 3.6 Démarrage avec peu de joueurs

Au lancement, la Recherche sera souvent vide.

- [ ] État vide utile en Recherche : « Personne de dispo pour ça → Lancer
      une demande d'entraide » (qui notifiera dès que quelqu'un se met dispo).
- [ ] Compteur visible « N joueurs dispo sur ton serveur ».

### 3.7 Le contact se fait hors de l'appli

On copie un message privé (`CopyCommandButton`) et on le colle en jeu, sans
retour sur la réussite du contact. Inévitable, mais à rendre limpide.

- [ ] Rendre l'étape de copie très explicite (ce qui est copié, où le
      coller) et la suite simple à confirmer (accepter puis valider la
      demande).

### 3.8 Installation et connexion

- [ ] Installeur probablement non signé → avertissement Windows
      SmartScreen. Signer l'installeur, ou au minimum garder le tuto de
      `dofusin-page` à jour sur ce point.
- [ ] Connexion Discord via un port fixe (48991, `src-tauri/src/oauth.rs`) :
      vérifier le comportement si le port est déjà pris ou bloqué par un
      pare-feu, et afficher un message d'erreur clair.
