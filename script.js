// ====== IMAGES : collez vos liens ou "images/mon-fichier.jpg" ======
const IMAGES = {
  hero: "https://picsum.photos/id/10/1920/1080",
  contact: "https://picsum.photos/id/28/1920/1080"
};

// ====== CHIFFRES DU CLUB ======
// Pour masquer la section, mettez STATS = [];
const STATS = [
  { valeur: 15, suffixe: " ans", label: "d'existence" },
  { valeur: 80, suffixe: "", label: "adhérents passionnés" }
];

// ====== GALERIE : photos libres de droit (Wikimedia Commons) ======
// ATTENTION : noms de fichiers à vérifier un par un sur leur page Wikimedia
// (licence, auteur et contenu). Remplacez ceux qui ne fonctionnent pas.
// categorie : "Trail", "Montagne", "Groupe" ou "Stade"
const PHOTOS = [
  { src: "https://commons.wikimedia.org/wiki/Special:FilePath/Trail_runner_at_the_Ullswater_Trail_Race_2011.jpg?width=1200", categorie: "Trail", legende: "Sur les sentiers", alt: "Coureur de trail au bord d'un lac" },
  { src: "https://commons.wikimedia.org/wiki/Special:FilePath/Mountain_Runner_on_Becca_d%27Aver.jpg?width=1200", categorie: "Montagne", legende: "Entre les montagnes", alt: "Coureur en montagne" },
  { src: "https://commons.wikimedia.org/wiki/Special:FilePath/Tomas_Petrecek_-_Running_-_Jeseniky_mountains_2017.jpg?width=1200", categorie: "Montagne", legende: "Sous les crêtes", alt: "Coureur sur un sentier de montagne" },
  { src: "https://commons.wikimedia.org/wiki/Special:FilePath/Routeburn_Classic_2013_finish_line.jpg?width=1200", categorie: "Groupe", legende: "Ensemble jusqu'à l'arrivée", alt: "Coureurs à l'arrivée d'une course" },
  { src: "https://commons.wikimedia.org/wiki/Special:FilePath/Heat_1_of_the_Womens_100m_Semi-Final.jpg?width=1200", categorie: "Stade", legende: "Séance d'allures au stade", alt: "Coureuses sur une piste d'athlétisme" }
];

// ---------- Images ----------
document.documentElement.style.setProperty("--hero-img", `url('${IMAGES.hero}')`);
document.documentElement.style.setProperty("--contact-img", `url('${IMAGES.contact}')`);

// ---------- Chiffres ----------
const zoneChiffres = document.getElementById("chiffres");
if (STATS.length > 0) {
  zoneChiffres.hidden = false;
  zoneChiffres.innerHTML = STATS.map(s =>
    `<div class="chiffre"><strong data-valeur="${s.valeur}" data-suffixe="${s.suffixe || ""}">0</strong><span>${s.label}</span></div>`
  ).join("");
  zoneChiffres.querySelectorAll("strong").forEach(el => {
    const cible = Number(el.dataset.valeur);
    const debut = performance.now();
    const duree = 1600;
    function anime(t) {
      const p = Math.min((t - debut) / duree, 1);
      el.textContent = Math.round(cible * (1 - Math.pow(1 - p, 3))) + el.dataset.suffixe;
      if (p < 1) requestAnimationFrame(anime);
    }
    requestAnimationFrame(anime);
  });
}

// ---------- Dates ----------
// ---------- Supabase ----------
const sb = supabase.createClient(
  'https://enlqvkhxwsefufkufzhq.supabase.co',
  'sb_publishable_wJtsIzIc-6cKxyGrcKyEFg_sUMNkh5N'
);

// ---------- Dates ----------
const mois = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const jours = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];

let evenements = [];
let filtreActif = "Tous";

// Lit la table evenements dans Supabase
async function chargerEvenements() {
  const { data, error } = await sb
    .from('evenements')
    .select('*')
    .order('date', { ascending: true })
    .order('heure', { ascending: true });
  if (error) {
    console.error('Lecture des événements impossible :', error.message);
    return [];
  }
  return data || [];
}

// L'heure peut arriver sous la forme "18:30" ou "18:30:00"
function heureCourte(h) {
  return h ? String(h).slice(0, 5) : "00:00";
}

function aVenir() {
  const maintenant = new Date();
  return evenements
    .map((e, idx) => {
      const [h, m] = heureCourte(e.heure).split(":").map(Number);
      const debut = new Date(e.date + "T00:00:00");
      debut.setHours(h, m, 0, 0);
      return { ...e, idx, debut };
    })
    .filter(e => e.debut >= maintenant)
    .sort((a, b) => a.debut - b.debut);
}

// ---------- Compte à rebours ----------
const compte = document.getElementById("compte");
function majCompte() {
  const prochain = aVenir()[0];
  if (!prochain) { compte.hidden = true; return; }
  compte.hidden = false;
  const diff = prochain.debut - new Date();
  const j = Math.floor(diff / 864e5);
  const h = Math.floor(diff % 864e5 / 36e5);
  const m = Math.floor(diff % 36e5 / 6e4);
  const s = Math.floor(diff % 6e4 / 1e3);
  document.getElementById("c-j").textContent = j;
  document.getElementById("c-h").textContent = String(h).padStart(2, "0");
  document.getElementById("c-m").textContent = String(m).padStart(2, "0");
  document.getElementById("c-s").textContent = String(s).padStart(2, "0");
  document.getElementById("compte-prochain").textContent =
    `${prochain.titre} · ${heureCourte(prochain.heure).replace(":", "h")} · ${prochain.lieu || ""}`;
}

// ---------- Agenda ----------
const conteneur = document.getElementById("liste-evenements");

function afficherAgenda() {
  const liste = aVenir().filter(e => filtreActif === "Tous" || e.categorie === filtreActif);
  if (liste.length === 0) {
    conteneur.innerHTML = '<p class="vide">Aucun événement pour le moment. Revenez bientôt !</p>';
    return;
  }
  conteneur.innerHTML = liste.map(e => `
    <div class="evenement">
      <div class="date">
        <small>${jours[e.debut.getDay()]}</small>
        ${e.debut.getDate()}
        <small>${mois[e.debut.getMonth()]}</small>
      </div>
      <div>
        <h3>${e.titre} · ${heureCourte(e.heure).replace(":", "h")}</h3>
        <p>${e.lieu || ""} — ${e.description || ""}</p>
      </div>
      <div class="evenement-droite">
        <span class="type">${e.categorie || ""}</span>
        <button class="ics" data-id="${e.idx}">Ajouter à mon agenda</button>
      </div>
    </div>
  `).join("");
}

document.getElementById("filtres").addEventListener("click", e => {
  const bouton = e.target.closest("button[data-filtre]");
  if (!bouton) return;
  filtreActif = bouton.dataset.filtre;
  document.querySelectorAll("#filtres button").forEach(b => b.classList.toggle("actif", b === bouton));
  afficherAgenda();
});

conteneur.addEventListener("click", e => {
  const bouton = e.target.closest(".ics");
  if (!bouton) return;
  telechargerIcs(evenements[Number(bouton.dataset.id)]);
});

function telechargerIcs(e) {
  const [h, m] = heureCourte(e.heure).split(":").map(Number);
  const debut = new Date(e.date + "T00:00:00");
  debut.setHours(h, m, 0, 0);
  const fin = new Date(debut.getTime() + 90 * 60000);
  const fmt = d => d.getFullYear()
    + String(d.getMonth() + 1).padStart(2, "0")
    + String(d.getDate()).padStart(2, "0") + "T"
    + String(d.getHours()).padStart(2, "0")
    + String(d.getMinutes()).padStart(2, "0") + "00";
  const contenu = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SNHL//FR",
    "BEGIN:VEVENT",
    `UID:${e.id || e.date + "-" + e.heure}@snhl`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(debut)}`,
    `DTEND:${fmt(fin)}`,
    `SUMMARY:${e.titre} - Sport Nature Haute Lozère`,
    `LOCATION:${e.lieu || ""}`,
    `DESCRIPTION:${e.description || ""}`,
    "END:VEVENT", "END:VCALENDAR"
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([contenu], { type: "text/calendar;charset=utf-8" }));
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = "evenement-snhl.ics";
  lien.click();
  URL.revokeObjectURL(url);
}


// ---------- Menu mobile ----------
const burger = document.getElementById("burger");
const menu = document.getElementById("menu");
burger.addEventListener("click", () => menu.classList.toggle("ouverte"));
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => menu.classList.remove("ouverte")));

// ---------- Header, barre de progression, bouton retour ----------
const entete = document.getElementById("entete");
const progres = document.getElementById("progres");
const boutonHaut = document.getElementById("haut");
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  const hauteur = document.documentElement.scrollHeight - window.innerHeight;
  entete.classList.toggle("defile", y > 60);
  progres.style.transform = `scaleX(${hauteur > 0 ? y / hauteur : 0})`;
  boutonHaut.classList.toggle("visible", y > 600);
}, { passive: true });
boutonHaut.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// ---------- Apparition au défilement ----------
const observateur = new IntersectionObserver(entrees => {
  entrees.forEach(entree => {
    if (entree.isIntersecting) {
      entree.target.classList.add("visible");
      observateur.unobserve(entree.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach(el => observateur.observe(el));

// ---------- Galerie ----------
const galerieGrille = document.getElementById("galerie-grille");
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lbLegende = document.getElementById("lb-legende");
const lbCompteur = document.getElementById("lb-compteur");
let filtreGalerie = "Tous";
let visibles = [];
let indexLb = 0;

function rendreGalerie() {
  visibles = PHOTOS.filter(p => filtreGalerie === "Tous" || p.categorie === filtreGalerie);
  galerieGrille.innerHTML = visibles.map((p, i) => `
    <figure class="galerie-item${filtreGalerie === "Tous" && i === 0 ? " grand" : ""}" data-i="${i}">
      <img src="${p.src}" alt="${p.alt}" loading="lazy"
           onerror="this.closest('figure').classList.add('manquante')">
      <figcaption>${p.legende}</figcaption>
    </figure>`).join("");
}

document.getElementById("galerie-filtres").addEventListener("click", e => {
  const bouton = e.target.closest("button[data-galerie]");
  if (!bouton) return;
  filtreGalerie = bouton.dataset.galerie;
  document.querySelectorAll("#galerie-filtres button").forEach(b => b.classList.toggle("actif", b === bouton));
  rendreGalerie();
});

galerieGrille.addEventListener("click", e => {
  const photo = e.target.closest(".galerie-item");
  if (!photo) return;
  afficherPhoto(Number(photo.dataset.i));
  lightbox.classList.add("ouvert");
});

function afficherPhoto(i) {
  indexLb = (i + visibles.length) % visibles.length;
  const p = visibles[indexLb];
  lightboxImg.src = p.src;
  lightboxImg.alt = p.alt;
  lbLegende.textContent = p.legende;
  lbCompteur.textContent = `${indexLb + 1} / ${visibles.length}`;
}

lightbox.addEventListener("click", e => {
  const action = e.target.closest("[data-action]")?.dataset.action;
  if (action === "prec") afficherPhoto(indexLb - 1);
  else if (action === "suiv") afficherPhoto(indexLb + 1);
  else if (action === "fermer" || e.target === lightbox || e.target.classList.contains("lb-contenu")) {
    lightbox.classList.remove("ouvert");
  }
});

document.addEventListener("keydown", e => {
  if (!lightbox.classList.contains("ouvert")) return;
  if (e.key === "Escape") lightbox.classList.remove("ouvert");
  if (e.key === "ArrowLeft") afficherPhoto(indexLb - 1);
  if (e.key === "ArrowRight") afficherPhoto(indexLb + 1);
});

// Glisser le doigt pour changer de photo sur mobile
let xDebut = null;
lightbox.addEventListener("touchstart", e => { xDebut = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener("touchend", e => {
  if (xDebut === null) return;
  const dx = e.changedTouches[0].clientX - xDebut;
  if (Math.abs(dx) > 50) afficherPhoto(indexLb + (dx < 0 ? 1 : -1));
  xDebut = null;
});

rendreGalerie();

document.getElementById("annee").textContent = new Date().getFullYear();

// ---------- Démarrage ----------
chargerEvenements().then(donnees => {
  evenements = donnees;
  majCompte();
  setInterval(majCompte, 1000);
  afficherAgenda();
  setInterval(afficherAgenda, 60000);
});
