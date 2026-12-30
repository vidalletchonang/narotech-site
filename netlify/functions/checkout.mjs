// checkout.mjs : fonction serveur Netlify (elle tourne sur le serveur, pas dans le navigateur).
// Elle reçoit le panier, relit les VRAIS prix dans data/products.json,
// puis crée une session de paiement Stripe Checkout et renvoie son adresse.
//
// À configurer dans Netlify (Project configuration → Environment variables) :
//   STRIPE_SECRET_KEY  = la clé secrète Stripe (sk_test_... pour les tests, sk_live_... en production)
// Optionnel :
//   STRIPE_AUTOMATIC_TAX = true  (si Stripe Tax est activé : TPS/TVQ/TVH calculées selon l'adresse)
//   LIVRAISON_CAD        = prix de la livraison et installation (100 par défaut)

export default async (req) => {
  if (req.method !== 'POST') return json({ erreur: 'Méthode non autorisée' }, 405);

  const cle = process.env.STRIPE_SECRET_KEY;
  if (!cle) return json({ erreur: 'Le paiement en ligne n\'est pas encore activé' }, 503);

  // 1. Lire le panier envoyé par le navigateur.
  let panier;
  try { ({ panier } = await req.json()); } catch { return json({ erreur: 'Panier invalide' }, 400); }

  // 2. Relire le catalogue sur le site lui-même (les prix ne viennent JAMAIS du navigateur).
  const site = new URL(req.url).origin;
  const catalogue = await (await fetch(`${site}/data/products.json`)).json();

  // 3. Construire les lignes de la commande au format attendu par Stripe.
  const params = new URLSearchParams();
  let i = 0;
  for (const [id, qte] of Object.entries(panier || {})) {
    const p = catalogue.find(x => x.id === id);
    const quantite = Math.floor(Number(qte));
    const max = Math.min(10, p?.stock ?? 10); // jamais plus que le stock disponible
    if (!p || quantite < 1 || quantite > max) continue;
    params.append(`line_items[${i}][quantity]`, quantite);
    params.append(`line_items[${i}][price_data][currency]`, 'cad');
    params.append(`line_items[${i}][price_data][unit_amount]`, Math.round(p.prix * 100)); // en cents
    params.append(`line_items[${i}][price_data][product_data][name]`, `${p.nom} (${p.etat})`);
    params.append(`line_items[${i}][price_data][product_data][images][0]`, p.image);
    i++;
  }
  if (i === 0) return json({ erreur: 'Votre panier est vide' }, 400);

  // 4. Réglages de la page de paiement.
  params.append('mode', 'payment');
  params.append('locale', 'fr-CA');
  params.append('success_url', `${site}/commande-reussie.html?session={CHECKOUT_SESSION_ID}`);
  params.append('cancel_url', `${site}/panier.html`);
  params.append('phone_number_collection[enabled]', 'true');
  params.append('shipping_address_collection[allowed_countries][0]', 'CA');
  const livraison = Math.round(Number(process.env.LIVRAISON_CAD || 100) * 100);
  params.append('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
  params.append('shipping_options[0][shipping_rate_data][display_name]', 'Livraison et installation (Gatineau, Aylmer, Ottawa)');
  params.append('shipping_options[0][shipping_rate_data][fixed_amount][amount]', livraison);
  params.append('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'cad');
  if (process.env.STRIPE_AUTOMATIC_TAX === 'true') params.append('automatic_tax[enabled]', 'true');

  // 5. Demander à Stripe de créer la session (appel à l'API de Stripe, sans librairie).
  const rep = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params
  });
  const session = await rep.json();
  if (!rep.ok) {
    console.error(session);
    return json({ erreur: 'Stripe a refusé la demande de paiement' }, 502);
  }
  return json({ url: session.url });
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}
