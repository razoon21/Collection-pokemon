# Collection Pokémon — notes pour Claude

Appli perso de Jason pour suivre sa collection de cartes Pokémon. Réponds en français, en le tutoyant, sur un ton direct.

## Architecture
- Site statique servi par GitHub Pages : https://razoon21.github.io/Collection-pokemon/ (le C majuscule compte).
- Appli web installable (manifest.webmanifest + sw.js). Pas de build : index.html contient le HTML, le CSS et le JS.
- `config.js` : URL Supabase et clé anon publique, protégée par les règles d'accès de la base.
- Données : Supabase, projet `flqfxnkbsztoouctlwbl`, partagé avec TradeLab. Ne touche jamais à la table `tl_state`.
  - `pk_items` : un objet par ligne (cartes et scellés).
  - `pk_history` : relevés de valeur (owner, d, total, invested, by_lang, n).
  - Stockage photos : `pk-photos/<uid>/…`.
  - Règles d'accès : chaque utilisateur ne voit que ses lignes (`owner = auth.uid()`).
- Images et cote Cardmarket : TCGdex (api.tcgdex.net / assets.tcgdex.net, CORS ouvert).
  - La recherche à l'ajout charge le catalogue complet d'une langue (`/v2/<lang>/cards`, environ 2 Mo) et cherche sur le téléphone.
  - Le service worker garde le catalogue en cache.
- Images manquantes dans TCGdex : URL `cdn.pokeitem.fr` ou `cdn.tcgapi.io`, récupérée via la balise og:image de la page PokéItem de la carte.

## Champs de pk_items
id, owner, kind (card|sealed), name, set_name, num, lang (FR, JP, ZH…), cond (NM… ou Gradée), ver (normal|reverse|holo|1st edition), qty, buy, val (valeur unitaire retenue), cm (Cardmarket), pi (PokéItem), src (source de val), img, photo, tid (id TCGdex), grader, grade, type, hist (jsonb [{d, v}]), up, created_at.

## Règle de prix (choix de Jason)
- Cartes FR non gradées : cote PokéItem dans la langue de la carte (src « PokéItem (FR) »).
- Cartes gradées et scellés : cote PokéItem.
- Cartes JP et autres langues non gradées : tendance Cardmarket (src « Cardmarket »).
- src « Manuel » : valeur fixée par Jason, ne jamais l'écraser.
- Une tâche planifiée Claude met à jour les cotes PokéItem chaque dimanche soir. Le bouton « Actualiser les prix » de l'appli ne met à jour que la cote Cardmarket.

## Tests
`pktest/` (hors dépôt) : Playwright avec un faux client Supabase. Pour un changement d'interface, vérifie l'affichage en 390 px de large (iPhone) et en bureau.
