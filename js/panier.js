// panier.js : affiche le contenu du panier et lance le paiement Stripe.

const zone = document.getElementById('cart-items');
const resume = document.getElementById('cart-summary');
let catalogue = [];

function prixCAD(n) {
  return n.toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' });
}

function afficherPanier() {
  const panier = Panier.lire();
  // On ne garde que les appareils qui existent encore dans le catalogue.
  const lignes = Object.entries(panier)
    .map(([id, qte]) => ({ produit: catalogue.find(p => p.id === id), qte }))
    .filter(l => l.produit);

  if (lignes.length === 0) {
    zone.innerHTML = '<p>Votre panier est vide.</p><div class="buttons"><a href="boutique.html" class="btn btn-primary">Voir la boutique</a></div>';
    resume.hidden = true;
    return;
  }

  zone.innerHTML = lignes.map(({ produit: p, qte }) => `
    <div class="cart-item">
      <img src="${p.image}" alt="${p.nom}">
      <div>
        <h3>${p.nom}</h3>
        <span class="tag">${p.etat}</span>
        <div class="qty">
          <button data-moins="${p.id}" aria-label="Retirer un">−</button>
          <strong>${qte}</strong>
          <button data-plus="${p.id}" aria-label="Ajouter un">+</button>
          <button class="remove" data-suppr="${p.id}">Retirer</button>
        </div>
      </div>
      <strong>${prixCAD(p.prix * qte)}</strong>
    </div>`).join('');

  const sousTotal = lignes.reduce((s, l) => s + l.produit.prix * l.qte, 0);
  document.getElementById('subtotal').textContent = prixCAD(sousTotal);
  resume.hidden = false;
}

// Boutons + / − / Retirer
zone.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const panier = Panier.lire();
  if (b.dataset.plus) {
    const p = catalogue.find(x => x.id === b.dataset.plus);
    const max = p?.stock ?? 10; // on ne dépasse pas le stock disponible
    Panier.changer(b.dataset.plus, Math.min((panier[b.dataset.plus] || 0) + 1, max));
  }
  if (b.dataset.moins) Panier.changer(b.dataset.moins, (panier[b.dataset.moins] || 0) - 1);
  if (b.dataset.suppr) Panier.changer(b.dataset.suppr, 0);
  afficherPanier();
});

// Bouton "Payer" : on envoie seulement les identifiants et les quantités.
// La fonction serveur (netlify/functions/checkout.mjs) relit les vrais prix
// et demande à Stripe une page de paiement sécurisée.
document.getElementById('checkout').addEventListener('click', async () => {
  const bouton = document.getElementById('checkout');
  const erreur = document.getElementById('checkout-error');
  erreur.textContent = '';
  bouton.disabled = true;
  bouton.textContent = 'Redirection vers le paiement…';
  try {
    const rep = await fetch('/.netlify/functions/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ panier: Panier.lire() })
    });
    const data = await rep.json().catch(() => ({})); // si la réponse n'est pas du JSON
    if (!rep.ok || !data.url) throw new Error(data.erreur || 'Paiement indisponible');
    window.location.href = data.url; // page de paiement Stripe
  } catch (e) {
    erreur.textContent = e.message + '. Appelez-nous au (819) 484-0106 pour réserver.';
    bouton.disabled = false;
    bouton.textContent = 'Payer en ligne';
  }
});

fetch('data/products.json')
  .then(r => r.json())
  .then(data => { catalogue = data; afficherPanier(); });
