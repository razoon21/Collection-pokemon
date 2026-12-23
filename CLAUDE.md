# Collection Pokémon — notes pour Claude

Appli perso de Jason pour suivre sa collection de cartes Pokémon. Réponds en français, en le tutoyant, sur un ton direct.

## Architecture
- Site statique servi par GitHub Pages : https://razoon21.github.io/Collection-pokemon/ (le C majuscule compte).
- Appli web installable (manifest.webmanifest + sw.js). Pas de build : index.html contient le HTML, le CSS et le JS.
- `config.js` : URL Supabase et clé anon publique, protégée par les règles d'accès de la base.
- Données : Supabase, projet `flqfxnkbsztoouctlwbl`, partagé avec TradeLab. Ne touche jamais à la table `tl_state`.
  - `pk_items` : un objet par ligne (cartes et scellés).
  - `pk_history` : relevés de valeur (owner, d, total, invested, by_lang, n).
  - `pk_catalog` : catalogues de cartes privés (owner, lang, data jsonb, src, up), clé (owner, lang), lecture/écriture propriétaire seulement. Ligne `ZH` = catalogue chinois compact `{v, sets:[[code, nom]], cards:[[i_série, num, total, nom_chinois, n°_pokédex, image]]}`.
  - Stockage photos : `pk-photos/<uid>/…`.
  - Règles d'accès : chaque utilisateur ne voit que ses lignes (`owner = auth.uid()`).
  - Plusieurs comptes possibles (ex. un collègue de Jason). Owner de Jason : `f5d102ae-adc6-4ee1-91c9-7676672c9989`. Inscription : le mail de confirmation de Supabase (SMTP par défaut) n'arrive qu'aux membres de l'équipe Supabase → Jason décoche « Confirm email » le temps de l'inscription, puis le recoche (et peut couper « Allow new users to sign up »). Pas de « mot de passe oublié » dans l'appli.
  - Nouvelle table : ce projet ne donne **aucun droit par défaut** aux rôles de l'API. Après `create table`, ajoute `grant select, insert, update, delete on table … to authenticated;` en plus des règles RLS, sinon l'appli reçoit « permission denied » (403). Le faux client des tests ne le détecte pas : vérifie avec `set local role authenticated` dans une transaction annulée.
- Images et cote Cardmarket : TCGdex (api.tcgdex.net / assets.tcgdex.net, CORS ouvert).
  - La recherche à l'ajout charge le catalogue complet d'une langue (`/v2/<lang>/cards`, environ 2 Mo) et cherche sur le téléphone.
  - Le service worker garde le catalogue en cache.
- Cartes chinoises simplifiées (ZH) : TCGdex `zh-cn` est quasi vide (pas de Gem Packs). Source = jeu de données [PTCG-CHS-Datasets](https://github.com/duanxr/ptcg-chs-datasets) (raw.githubusercontent.com, ~28 Mo, images 300×419 PNG). Ses conditions : usage non commercial, **pas de redistribution** → ne jamais le copier dans ce dépôt public (GitHub Pages). L'appli le télécharge une fois depuis la source (bouton « Télécharger le catalogue chinois », visible dès que « ZH · Chine » est choisi dans l'ajout), le compacte (~540 Ko) et le range dans `pk_catalog` ; repli TCGdex `zh-cn` si absent. Numéros des Gem Packs : « 13 07/07 » stocké `1307` + total `07` (la recherche « 1307/07 » marche). Nom français via le n° de Pokédex (`noms.json`) ; carte ajoutée en « À compléter » (cote PokéItem par la tâche des 3 h), image = PNG du jeu de données.
- `noms.json` : noms des 1025 Pokémon [FR, EN, JA] (PokéAPI). Sert à chercher une carte japonaise en tapant le nom français, et à afficher le nom français dans les résultats JP.
- Cote gradée : aucune source ouverte (surtout pour PCA). L'appli affiche la cote brute + un lien `app.pokeitem.fr/recherche?q=…` ; la vraie cote vient de PokéItem (tâche du dimanche ou Claude à la demande).
- Images manquantes dans TCGdex : URL `cdn.pokeitem.fr` ou `cdn.tcgapi.io`, récupérée via la balise og:image de la page PokéItem de la carte.

## Champs de pk_items
id, owner, kind (card|sealed), name, set_name, num, lang (FR, JP, ZH…), cond (NM… ou Gradée), ver (normal|reverse|holo|1st edition), qty, buy, val (valeur unitaire retenue), cm (Cardmarket), pi (PokéItem), src (source de val), img, photo, tid (id TCGdex), grader, grade, type, hist (jsonb [{d, v}]), up, created_at.

## Règle de prix (choix de Jason)
- Cartes FR non gradées : cote PokéItem dans la langue de la carte (src « PokéItem (FR) »).
- Cartes gradées et scellés : cote PokéItem.
- Cartes JP et autres langues non gradées : tendance Cardmarket (src « Cardmarket »).
- src « Manuel » : valeur fixée par Jason, ne jamais l'écraser.
- Une seule tâche planifiée Claude, toutes les 3 h (8 h 33 → 23 h 33) : complétion (images manquantes via TCGdex sinon og:image PokéItem, cote des gradées, cartes « À compléter » / « Cardmarket (provisoire) », 25 objets max par passage). Le dimanche à 20 h 33, elle fait en plus la mise à jour complète des prix et le relevé dans pk_history. Le bouton « Actualiser les prix » de l'appli ne met à jour que la cote Cardmarket.
- Tâches planifiées et comptes : la tâche des 3 h complète et met à jour les objets de tous les comptes (Jason en priorité, même quota PokéItem), avec un relevé pk_history par owner calculé sur ses seuls objets ; son message à Jason ne parle que de sa collection (rien sur les cartes ni les prix des autres). La veille du marché ne lit que les objets de Jason.

## Écrans
- Ajout : pastilles (état, version, gradeur, note), « Ajouter + une autre » pour enchaîner, photo appareil ou galerie, bouton + flottant sur iPhone, dernière langue retenue (localStorage `pk.lang`).
- Recherche : un « numéro/total » qui ne correspond au total d'aucune série est réessayé sans le total. Aucun résultat → bouton « Ajouter à la main » (numéro et nom pré-remplis).
- Gradeurs : texte libre en base. Un gradeur saisi via « Autre… » (ex. NXR) devient une pastille dès qu'une carte l'utilise.
- Filtre « Cartes » = cartes non gradées. Vues « Gradées » et « Scellé » en lignes avec bilan (par gradeur pour les gradées).
- Section « Plus-value » : par catégorie et palmarès, suit le filtre pays ; la courbe suit aussi le pays (by_lang de pk_history).

## Mises en ligne
- Change `APPV` (en haut du script d'index.html, affiché en bas de page « Version … ») et le numéro `CACHE` de sw.js à chaque mise en ligne.
- sw.js revalide les fichiers de l'appli (`cache: 'no-cache'`) ; au retour dans l'appli, `reg.update()` ; quand le nouveau service worker prend la main, la page se recharge seule (après fermeture de la fiche ouverte).

## Tests
`pktest/` (hors dépôt) : Playwright avec un faux client Supabase. Pour un changement d'interface, vérifie l'affichage en 390 px de large (iPhone) et en bureau.
