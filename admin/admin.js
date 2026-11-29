const sb = supabase.createClient(
  'https://enlqvkhxwsefufkufzhq.supabase.co',
  'sb_publishable_wJtsIzIc-6cKxyGrcKyEFg_sUMNkh5N'
);

const $ = id => document.getElementById(id);
let evenements = [];

function afficherMsg(texte) { $('msg').textContent = texte; }

async function init() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    $('connexion').classList.add('hidden');
    $('admin').classList.remove('hidden');
    charger();
  } else {
    $('admin').classList.add('hidden');
    $('connexion').classList.remove('hidden');
  }
}

$('form-connexion').addEventListener('submit', async e => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({
    email: $('email').value.trim(),
    password: $('mdp').value
  });
  if (error) { alert('Connexion impossible : ' + error.message); return; }
  init();
});

$('deconnexion').addEventListener('click', async () => {
  await sb.auth.signOut();
  init();
});

async function charger() {
  const { data, error } = await sb.from('evenements').select('*').order('date', { ascending: true });
  if (error) { afficherMsg('Erreur de lecture : ' + error.message); return; }
  evenements = data;
  afficher();
}

function afficher() {
  const liste = $('liste');
  liste.innerHTML = '';
  if (!evenements.length) { liste.textContent = 'Aucun événement.'; return; }
  evenements.forEach(ev => {
    const div = document.createElement('div');
    div.className = 'card';
    const titre = document.createElement('strong');
    titre.textContent = ev.date + ' — ' + ev.titre + ' (' + (ev.categorie || '') + ')';
    const edit = document.createElement('button');
    edit.textContent = 'Modifier';
    edit.onclick = () => remplir(ev);
    const del = document.createElement('button');
    del.textContent = 'Supprimer';
    del.className = 'danger';
    del.onclick = () => supprimer(ev.id);
    div.append(titre, document.createElement('br'), edit, del);
    liste.appendChild(div);
  });
}

function remplir(ev) {
  $('evt-id').value = ev.id;
  $('titre').value = ev.titre;
  $('date').value = ev.date;
  $('heure').value = ev.heure || '';
  $('lieu').value = ev.lieu || '';
  $('categorie').value = ev.categorie || 'Trail';
  $('description').value = ev.description || '';
  afficherMsg('Modification de : ' + ev.titre);
  window.scrollTo(0, 0);
}

function reset() {
  $('form-evt').reset();
  $('evt-id').value = '';
  afficherMsg('');
}

$('form-evt').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('evt-id').value;
  const donnees = {
    titre: $('titre').value.trim(),
    date: $('date').value,
    heure: $('heure').value.trim() || null,
    lieu: $('lieu').value.trim() || null,
    categorie: $('categorie').value,
    description: $('description').value.trim() || null
  };
  const requete = id
    ? sb.from('evenements').update(donnees).eq('id', id)
    : sb.from('evenements').insert(donnees);
  const { error } = await requete;
  if (error) { afficherMsg('Erreur : ' + error.message); return; }
  reset();
  afficherMsg('Enregistré.');
  charger();
});

async function supprimer(id) {
  if (!confirm('Supprimer cet événement ?')) return;
  const { error } = await sb.from('evenements').delete().eq('id', id);
  if (error) { afficherMsg('Erreur : ' + error.message); return; }
  afficherMsg('Supprimé.');
  charger();
}

$('annuler').addEventListener('click', reset);
init();
