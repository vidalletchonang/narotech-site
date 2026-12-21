// cart.js : le panier, gardé dans le navigateur du client (localStorage).
// Il contient seulement les identifiants et les quantités : les vrais prix
// sont relus par le serveur au moment du paiement (on ne fait jamais confiance au navigateur).

const Panier = {
  cle: 'narotech-panier',

  // Lit le panier : { "id-du-produit": quantite, ... }
  lire() {
    try { return JSON.parse(localStorage.getItem(this.cle)) || {}; }
    catch { return {}; }
  },

  ecrire(panier) {
    localStorage.setItem(this.cle, JSON.stringify(panier));
    this.majCompteur();
  },

  ajouter(id, quantite = 1) {
    const p = this.lire();
    p[id] = (p[id] || 0) + quantite;
    this.ecrire(p);
  },

  changer(id, quantite) {
    const p = this.lire();
    if (quantite <= 0) delete p[id]; else p[id] = quantite;
    this.ecrire(p);
  },

  vider() { this.ecrire({}); },

  // Nombre total d'articles, affiché dans le menu : Panier (2)
  nombre() { return Object.values(this.lire()).reduce((a, b) => a + b, 0); },

  majCompteur() {
    document.querySelectorAll('#cart-count').forEach(el => el.textContent = this.nombre());
  }
};

// Petit message "Ajouté au panier" en bas de l'écran.
function notifier(texte) {
  const n = document.createElement('div');
  n.className = 'toast';
  n.textContent = texte;
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 2500);
}

Panier.majCompteur();
