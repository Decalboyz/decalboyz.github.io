# Decalboyz website

Customer website for Decalboyz, Lipa City, Batangas. Live at https://decalboyz.github.io/

- `index.html`: the website
- `admin.html`: admin page (Google login) for reviews, prices, hours and before/after photos
- `decal-order.html`: custom decal order form; orders are saved in Firestore `web_orders` and read in `admin.html#orders` (`orders.js`)
- `defaults.js`: built-in prices, hours and photos (the admin page overrides them)
- `firebase-config.js`: Firebase project decalboyz-shop
