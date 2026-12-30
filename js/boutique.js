// boutique.js : affiche les appareils de data/products.json sous forme de cartes.
// Utilisé sur l'accueil (3 appareils en vedette) et sur la page Boutique (tous, avec filtres).

const liste = document.getElementById('product-list');
let produits = [];

// Formate un nombre en dollars canadiens : 1999 -> "1 999 $"
function prixCAD(n) {
  return n.toLocaleString('fr-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
}

// Crée le HTML d'une carte produit.
function carte(p) {
  const pourcent = p.prixMarche ? Math.round((1 - p.prix / p.prixMarche) * 100) : 0;
  const economie = p.prixMarche ? `<span class="old-price"><s>${prixCAD(p.prixMarche)}</s> — Épargnez ${pourcent} %</span>` : '';
  const epuise = p.stock !== undefined && p.stock < 1;
  const stock = epuise ? '<span class="stock out">Épuisé</span>'
                       : `<span class="stock">${p.stock ?? 1} en stock</span>`;
  return `
    <article class="card product">
      ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
      <img src="${p.image}" alt="${p.nom}" loading="lazy">
      <div class="card-body">
        <span class="tag">${p.etat} · ${p.categorie}</span>
        <h3>${p.nom}</h3>
        <span class="price">${prixCAD(p.prix)}</span>
        ${economie}
        ${stock}
        <div class="buttons" style="margin-top:auto">
          <button class="btn btn-primary" data-add="${p.id}" ${epuise ? 'disabled' : ''}>Ajouter au panier</button>
          <button class="btn btn-outline" data-id="${p.id}">Voir la fiche</button>
        </div>
      </div>
    </article>`;
}

// Affiche une liste de produits dans la grille.
function afficher(liste_a_afficher) {
  const limite = Number(liste.dataset.limit) || liste_a_afficher.length;
  liste.innerHTML = liste_a_afficher.slice(0, limite).map(carte).join('');
  const compteur = document.getElementById('product-count');
  if (compteur) compteur.textContent = `${liste_a_afficher.length} appareil(s) en vente`;
}

// Applique la recherche et les filtres de la page Boutique.
function filtrer() {
  const texte = (document.getElementById('search')?.value || '').toLowerCase();
  const etat = document.getElementById('filter-etat')?.value || '';
  const cat = document.getElementById('filter-cat')?.value || '';
  const [min, max] = (document.getElementById('filter-prix')?.value || '0-999999').split('-').map(Number);
  afficher(produits.filter(p =>
    p.nom.toLowerCase().includes(texte) &&
    (!etat || p.etat === etat) &&
    (!cat || p.categorie === cat) &&
    p.prix >= min && p.prix <= max));
}

// Remplit la liste des catégories à partir des appareils (Réfrigérateur, Congélateur, ...).
function remplirCategories() {
  const select = document.getElementById('filter-cat');
  if (!select) return;
  [...new Set(produits.map(p => p.categorie))].sort().forEach(c => select.add(new Option(c, c)));
}

// Ouvre la fiche détaillée dans la fenêtre <dialog>.
function ouvrirFiche(id) {
  const p = produits.find(x => x.id === id);
  const fenetre = document.getElementById('product-modal');
  if (!p) return;
  if (!fenetre) { window.location.href = 'boutique.html#' + id; return; } // sur l'accueil : on va à la boutique
  const images = [p.image, ...(p.galerie || [])];
  document.getElementById('modal-content').innerHTML = `
    <img class="modal-main" id="modal-main" src="${p.image}" alt="${p.nom}">
    <div class="thumbs">${images.map(src => `<img src="${src}" alt="">`).join('')}</div>
    <div class="modal-body">
      <span class="tag">${p.etat}</span>
      <h2>${p.nom}</h2>
      <p class="price">${prixCAD(p.prix)}</p>
      <p>${p.description}</p>
      <ul style="margin:12px 0 0 18px">${p.points.map(x => `<li>${x}</li>`).join('')}</ul>
      <div class="buttons">
        <button class="btn btn-primary" data-add="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>Ajouter au panier</button>
        <a class="btn btn-outline" href="tel:+18194840106">Appeler pour réserver</a>
      </div>
    </div>`;
  // Cliquer sur une miniature change la grande image.
  document.querySelectorAll('.thumbs img').forEach(img =>
    img.addEventListener('click', () => document.getElementById('modal-main').src = img.src));
  fenetre.showModal();
}

// Démarrage : on charge le fichier JSON, puis on affiche.
fetch('data/products.json')
  .then(reponse => reponse.json())
  .then(data => {
    produits = data;
    remplirCategories();
    filtrer();
    // Si l'adresse contient #id-du-produit, on ouvre directement sa fiche.
    if (location.hash) ouvrirFiche(location.hash.slice(1));
  })
  .catch(() => liste.innerHTML = '<p>Impossible de charger les appareils. Appelez-nous au (819) 484-0106.</p>');

// Un seul écouteur pour tous les boutons de la page (délégation d'événement) :
// "Voir la fiche" (data-id) et "Ajouter au panier" (data-add), y compris dans la fiche.
document.addEventListener('click', e => {
  const fiche = e.target.closest('button[data-id]');
  if (fiche) ouvrirFiche(fiche.dataset.id);
  const ajout = e.target.closest('button[data-add]');
  if (ajout) {
    Panier.ajouter(ajout.dataset.add);   // Panier vient de js/cart.js
    notifier('Ajouté au panier ✓');
  }
});

// Filtres et fermeture de la fiche.
['search', 'filter-etat', 'filter-cat', 'filter-prix'].forEach(id =>
  document.getElementById(id)?.addEventListener('input', filtrer));
document.querySelector('#product-modal .close')?.addEventListener('click', () =>
  document.getElementById('product-modal').close());
