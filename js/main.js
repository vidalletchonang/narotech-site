// main.js : petit code commun à toutes les pages.

// 1. Menu sur téléphone : le bouton ☰ ajoute ou enlève la classe "open" sur le menu.
const bouton = document.querySelector('.menu-toggle');
const menu = document.querySelector('.menu');
if (bouton && menu) {
  bouton.addEventListener('click', () => menu.classList.toggle('open'));
}

// 2. Année automatique dans le pied de page.
const annee = document.getElementById('year');
if (annee) annee.textContent = new Date().getFullYear();
