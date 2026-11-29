const sb = supabase.createClient(
  'https://enlqvkhxwsefufkufzhq.supabase.co',
  'sb_publishable_wJtsIzIc-6cKxyGrcKyEFg_sUMNkh5N'
);

const $ = s => document.querySelector(s);
const mois = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

let evenements = [];
let filtre = "Tous";
let recherche = "";
let editId = null;
let idASupprimer = null;

// Protège l'affichage contre le HTML injecté dans les champs
const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const heureCourte = h => (h ? String(h).slice(0, 5) : "");
const aujourdhui = () => new Date().toLocaleDateString("en-CA"); // AAAA-MM-JJ, heure locale

// ---------- Notifications ----------
function toast(message, type = "ok") {
  const t = document.createElement("div");
  t.className = `toast ${type === "erreur" ? "erreur" : ""}`;
  t.textContent = message;
  $("#toasts").appendChild(t);
  setTimeout(() => {
    t.classList.add("sortie");
    setTimeout(() => t.remove(), 300);
  }, 3000);
}

// ---------- Connexion ----------
$("#form-connexion").addEventListener("submit", async e => {
  e.preventDefault();
  $("#erreur-connexion").textContent = "";
  const bouton = e.submitter;
  bouton.disabled = true;
  const { error } = await sb.auth.signInWithPassword({
    email: $("#email").value.trim(),
    password: $("#mot-de-passe").value
  });
  bouton.disabled = false;
  if (error) {
    $("#erreur-connexion").textContent = "Identifiants incorrects.";
    $("#mot-de-passe").value = "";
  }
});

$("#btn-deconnexion").addEventListener("click", () => sb.auth.signOut());

// Affiche le bon écran à chaque changement de session (y compris au chargement)
sb.auth.onAuthStateChange((_evenement, session) => {
  $("#ecran-connexion").hidden = !!session;
  $("#tableau").hidden = !session;
  $("#utilisateur").textContent = session?.user?.email || "";
  if (session) charger();
});

// ---------- Lecture ----------
async function charger() {
  $("#liste").innerHTML = '<div class="squelette"></div><div class="squelette"></div><div class="squelette"></div>';
  const { data, error } = await sb
    .from("evenements")
    .select("*")
    .order("date", { ascending: true })
    .order("heure", { ascending: true });
  if (error) {
    toast("Chargement impossible : " + error.message, "erreur");
    return;
  }
  evenements = data || [];
  rendre();
}

// ---------- Affichage ----------
function statsMaj() {
  const venir = evenements.filter(e => e.date >= aujourdhui());
  $("#stat-total").textContent = evenements.length;
  $("#stat-venir").textContent = venir.length;
  $("#stat-prochain").textContent = venir[0]
    ? `${venir[0].titre} · ${heureCourte(venir[0].heure).replace(":", "h")}`
    : "Aucun";
}

function carte(e, i) {
  const d = new Date(e.date + "T00:00:00");
  const passe = e.date < aujourdhui();
  return `
    <article class="carte-evt ${passe ? "passe" : ""}" style="--i:${i}">
      <div class="vignette">
        <div class="jour">${d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</div>
        <div class="num">${d.getDate()}</div>
        <div class="mois">${mois[d.getMonth()]}</div>
      </div>
      <div class="corps">
        <h3>${esc(e.titre)}</h3>
        <div class="meta">
          <span>${esc(heureCourte(e.heure).replace(":", "h"))}</span>
          <span>${esc(e.lieu || "Lieu non précisé")}</span>
          <span class="pastille">${esc(e.categorie || "—")}</span>
        </div>
        ${e.description ? `<p class="description">${esc(e.description)}</p>` : ""}
      </div>
      <div class="actions-carte">
        <button class="icone-btn" data-action="modifier" data-id="${e.id}" title="Modifier">✎</button>
        <button class="icone-btn suppr" data-action="supprimer" data-id="${e.id}" title="Supprimer">🗑</button>
      </div>
    </article>`;
}

function rendre() {
  statsMaj();
  const q = recherche.toLowerCase();
  const liste = evenements.filter(e =>
    (filtre === "Tous" || e.categorie === filtre) &&
    (!q || (e.titre || "").toLowerCase().includes(q) || (e.lieu || "").toLowerCase().includes(q))
  );
  $("#liste").innerHTML = liste.length
    ? liste.map(carte).join("")
    : `<div class="vide-liste">${evenements.length ? "Aucun événement ne correspond à ce filtre." : "Aucun événement pour le moment. Créez le premier !"}</div>`;
}

// ---------- Filtres et recherche ----------
$("#filtres").addEventListener("click", e => {
  const bouton = e.target.closest("button[data-filtre]");
  if (!bouton) return;
  filtre = bouton.dataset.filtre;
  document.querySelectorAll("#filtres button").forEach(b => b.classList.toggle("actif", b === bouton));
  rendre();
});

$("#recherche").addEventListener("input", e => {
  recherche = e.target.value.trim();
  rendre();
});

// ---------- Fenêtres ----------
function ouvrir(id) { $(id).classList.add("ouvert"); $(id).setAttribute("aria-hidden", "false"); }
function fermer(id) { $(id).classList.remove("ouvert"); $(id).setAttribute("aria-hidden", "true"); }

function ouvrirFormulaire(ev = null) {
  editId = ev?.id ?? null;
  $("#titre-modal").textContent = ev ? "Modifier l'événement" : "Nouvel événement";
  $("#f-titre").value = ev?.titre || "";
  $("#f-date").value = ev?.date || "";
  $("#f-heure").value = heureCourte(ev?.heure) || "18:30";
  $("#f-categorie").value = ev?.categorie || "Piste";
  $("#f-lieu").value = ev?.lieu || "";
  $("#f-description").value = ev?.description || "";
  ouvrir("#modal-form");
  setTimeout(() => $("#f-titre").focus(), 150);
}

$("#btn-nouveau").addEventListener("click", () => ouvrirFormulaire());

$("#liste").addEventListener("click", e => {
  const bouton = e.target.closest("button[data-action]");
  if (!bouton) return;
  const id = Number(bouton.dataset.id);
  const ev = evenements.find(x => x.id === id);
  if (!ev) return;
  if (bouton.dataset.action === "modifier") {
    ouvrirFormulaire(ev);
  } else {
    idASupprimer = id;
    $("#suppr-texte").textContent = `« ${ev.titre} » du ${new Date(ev.date + "T00:00:00").toLocaleDateString("fr-FR")} sera définitivement supprimé.`;
    ouvrir("#modal-suppr");
  }
});

document.querySelectorAll("[data-fermer]").forEach(b =>
  b.addEventListener("click", () => b.closest(".modal").classList.remove("ouvert"))
);
document.querySelectorAll(".modal").forEach(m =>
  m.addEventListener("click", e => { if (e.target === m) m.classList.remove("ouvert"); })
);
document.addEventListener("keydown", e => {
  if (e.key === "Escape") document.querySelectorAll(".modal.ouvert").forEach(m => m.classList.remove("ouvert"));
});

// ---------- Enregistrer (création ou modification) ----------
$("#form-evenement").addEventListener("submit", async e => {
  e.preventDefault();
  const payload = {
    titre: $("#f-titre").value.trim(),
    date: $("#f-date").value,
    heure: $("#f-heure").value,
    categorie: $("#f-categorie").value,
    lieu: $("#f-lieu").value.trim(),
    description: $("#f-description").value.trim()
  };
  const bouton = $("#btn-enregistrer");
  bouton.disabled = true;
  const requete = editId
    ? sb.from("evenements").update(payload).eq("id", editId)
    : sb.from("evenements").insert(payload);
  const { error } = await requete;
  bouton.disabled = false;
  if (error) {
    toast("Enregistrement impossible : " + error.message, "erreur");
    return;
  }
  fermer("#modal-form");
  toast(editId ? "Événement modifié" : "Événement ajouté");
  charger();
});

// ---------- Supprimer ----------
$("#btn-confirmer-suppr").addEventListener("click", async () => {
  const bouton = $("#btn-confirmer-suppr");
  bouton.disabled = true;
  const { error } = await sb.from("evenements").delete().eq("id", idASupprimer);
  bouton.disabled = false;
  fermer("#modal-suppr");
  if (error) {
    toast("Suppression impossible : " + error.message, "erreur");
    return;
  }
  toast("Événement supprimé");
  charger();
});
