// Every visible sentence, as [English, French]. Add a line here to add a text.
const TEXT = {
  app_title: ['Pharmacy duty desk', 'Gestion des pharmacies de garde'],
  brand: ['Duty desk', 'Gardes'],
  nav_duty: ['Duty board', 'Planning de garde'],
  nav_pharmacies: ['Pharmacies', 'Pharmacies'],
  nav_matching: ['Matching', 'Rapprochement'],
  nav_imports: ['Imports', 'Importations'],
  language: ['Language', 'Langue'],
  sign_out: ['Sign out', 'Se déconnecter'],
  local_only: ['Saved in this browser only. Connect Supabase to share it.', 'Enregistré dans ce navigateur uniquement. Connectez Supabase pour le partager.'],
  city: ['City', 'Ville'],
  find: ['Find a pharmacy', 'Chercher une pharmacie'],
  loading: ['Loading…', 'Chargement…'],
  not_saved: ['Not saved. {error}', 'Non enregistré. {error}'],
  almost: ['Almost there', 'Presque terminé'],
  not_allowed: ['This account is not allowed yet. In Supabase, open SQL Editor and run:', 'Ce compte n’est pas encore autorisé. Dans Supabase, ouvrez SQL Editor et exécutez :'],
  ran_it: ['I ran it', 'C’est fait'],
  email: ['Email', 'E-mail'],
  password: ['Password', 'Mot de passe'],
  sign_in: ['Sign in', 'Se connecter'],
  bad_login: ['Email or password is not right.', 'E-mail ou mot de passe incorrect.'],

  shift_DAY: ['Day', 'Jour'],
  shift_EXTENDED: ['Until midnight', 'Jusqu’à minuit'],
  shift_FULL: ['24 hours', '24h/24'],
  shift_NIGHT: ['Night', 'Nuit'],
  all_day: ['All day and night', 'Jour et nuit'],
  status_unchecked: ['Not checked', 'Non vérifiée'],
  status_matched: ['Matched', 'Trouvée'],
  status_review: ['To review', 'À vérifier'],
  status_not_found: ['Not found', 'Introuvable'],
  copy_number: ['Copy number', 'Copier le numéro'],
  no_phone: ['No phone', 'Sans téléphone'],
  to: ['{a} to {b}', 'du {a} au {b}'],

  no_weeks: ['No duty weeks yet', 'Aucune semaine de garde'],
  no_weeks_text: ['Import a duty file and the on-call pharmacies appear here, week by week.', 'Importez un fichier de garde : les pharmacies s’affichent ici, semaine par semaine.'],
  import_file: ['Import a file', 'Importer un fichier'],
  duty_week: ['Duty week', 'Semaine de garde'],
  duty_day: ['Duty day', 'Jour de garde'],
  whole_week: ['Whole week', 'Toute la semaine'],
  today: ['today', 'aujourd’hui'],
  this_week: ['this week', 'cette semaine'],
  open_now: ['Open right now ({n})', 'Ouvertes maintenant ({n})'],
  export_list: ['Export list', 'Exporter la liste'],
  filter_hours: ['Filter by opening hours', 'Filtrer par horaires'],
  nobody: ['Nobody matches', 'Aucun résultat'],
  nobody_text: ['No pharmacy for these hours. Choose another week or clear the filter.', 'Aucune pharmacie pour ces horaires. Choisissez une autre semaine ou retirez le filtre.'],

  col_area: ['Area', 'Quartier'],
  col_pharmacy: ['Pharmacy', 'Pharmacie'],
  col_arabic: ['Arabic name', 'Nom en arabe'],
  col_hours: ['Hours', 'Horaires'],
  col_phone: ['Phone', 'Téléphone'],
  col_address: ['Address', 'Adresse'],
  col_from: ['From', 'Du'],
  col_to: ['To', 'Au'],
  col_status: ['Status', 'Statut'],
  col_db_id: ['Database ID', 'ID dans la base'],
  col_variants: ['Spellings (variants)', 'Orthographes (variantes)'],

  search_ph: ['Name or phone number', 'Nom ou numéro de téléphone'],
  search_label: ['Search pharmacies', 'Rechercher des pharmacies'],
  area: ['Area', 'Quartier'],
  all_areas: ['All areas', 'Tous les quartiers'],
  match_status: ['Match status', 'Statut de rapprochement'],
  any_status: ['Any status', 'Tous les statuts'],
  count_of: ['{n} of {total}', '{n} sur {total}'],
  no_pharmacy: ['No pharmacy found', 'Aucune pharmacie trouvée'],
  no_pharmacy_text: ['Try fewer letters, or the last six digits of the phone.', 'Essayez avec moins de lettres, ou les six derniers chiffres du téléphone.'],

  close: ['Close', 'Fermer'],
  name: ['Name', 'Nom'],
  address: ['Address', 'Adresse'],
  phones: ['Phone numbers', 'Numéros de téléphone'],
  commas: ['Separate with commas', 'Séparez par des virgules'],
  other_names: ['Other names used for it', 'Autres noms utilisés'],
  notes: ['Notes', 'Remarques'],
  in_db: ['In your database', 'Dans votre base'],
  db_name: ['Name in the database', 'Nom dans la base'],
  will_try: ['Spellings the search will try', 'Orthographes que la recherche va essayer'],
  duty_weeks: ['Duty weeks', 'Semaines de garde'],
  save: ['Save changes', 'Enregistrer'],
  saved: ['Saved', 'Enregistré'],

  api_waiting: ['Bulk search is waiting for your database API. Until then, search your database yourself with the phone and spellings below, then mark each pharmacy.', 'La recherche groupée attend l’API de votre base. En attendant, cherchez vous-même avec le téléphone et les orthographes ci-dessous, puis marquez chaque pharmacie.'],
  searching: ['Searching {i} of {n}: {name}', 'Recherche {i} sur {n} : {name}'],
  stopped: ['Stopped at {name}. {error}', 'Arrêt à {name}. {error}'],
  nothing_match: ['Nothing to match yet', 'Rien à rapprocher pour l’instant'],
  import_first: ['Import a duty file first.', 'Importez d’abord un fichier de garde.'],
  export_search: ['Export search list', 'Exporter la liste de recherche'],
  stop: ['Stop', 'Arrêter'],
  search_these: ['Search these {n}', 'Rechercher ces {n}'],
  nothing_under: ['Nothing under “{status}”', 'Rien dans « {status} »'],
  th_spellings: ['Pharmacy and spellings', 'Pharmacie et orthographes'],
  th_phone_first: ['Phone first', 'Téléphone d’abord'],
  mark: ['Mark', 'Marquer'],
  nothing_yet: ['Nothing yet', 'Rien pour l’instant'],
  api_signin: ['Sign in first', 'Connectez-vous d’abord'],
  api_failed: ['The database search failed (code {code}).', 'La recherche dans la base a échoué (code {code}).'],

  drop_title: ['Drop a duty file here, or choose one', 'Déposez un fichier de garde ici, ou choisissez-en un'],
  drop_text: ['Excel or CSV. You check it before anything is saved.', 'Excel ou CSV. Vous le vérifiez avant tout enregistrement.'],
  load_sample: ['Load the Casablanca file', 'Charger le fichier de Casablanca'],
  template: ['Download empty template', 'Télécharger le modèle vide'],
  no_rows: ['The file has no rows.', 'Le fichier ne contient aucune ligne.'],
  wrong_type: ['Use an .xlsx or .csv file.', 'Utilisez un fichier .xlsx ou .csv.'],
  unreadable: ['This file could not be read. Open it in Excel, save it again as .xlsx and retry.', 'Impossible de lire ce fichier. Ouvrez-le dans Excel, réenregistrez-le en .xlsx et réessayez.'],
  nothing_saved: ['Nothing was saved. {error}', 'Rien n’a été enregistré. {error}'],
  check_file: ['Check {file}', 'Vérifier {file}'],
  rows_read: ['Rows read', 'Lignes lues'],
  new_pharmacies: ['New pharmacies', 'Nouvelles pharmacies'],
  slots_added: ['Duty slots added', 'Gardes ajoutées'],
  already_saved: ['Already saved', 'Déjà enregistrées'],
  to_look: ['{n} to look at', '{n} point(s) à vérifier'],
  importing: ['Importing…', 'Importation…'],
  import: ['Import', 'Importer'],
  already_imported: ['Already imported', 'Déjà importé'],
  cancel: ['Cancel', 'Annuler'],
  files: ['Imported files', 'Fichiers importés'],
  th_file: ['File', 'Fichier'],
  th_slots: ['Duty slots', 'Gardes'],
  th_imported: ['Imported', 'Importé le'],
  undo: ['Undo', 'Annuler'],
  undo_import: ['Undo import', 'Annuler l’import'],
  remove_slots: ['Remove its {n} slots', 'Supprimer ses {n} gardes'],
  keep: ['Keep', 'Conserver'],

  line_skipped: ['Line {line} skipped: {why}', 'Ligne {line} ignorée : {why}'],
  missing_cols: ['Missing column(s): {list}', 'Colonne(s) manquante(s) : {list}'],
  city_empty: ['city is empty', 'la ville est vide'],
  name_empty: ['name is empty', 'le nom est vide'],
  bad_start: ['start date "{v}" is not a date', 'la date de début « {v} » n’est pas une date'],
  bad_end: ['end date "{v}" is not a date', 'la date de fin « {v} » n’est pas une date'],
  end_before: ['end date is before start date', 'la date de fin précède la date de début'],
  bad_shift: ['shift "{v}" is not DAY, EXTENDED, FULL or NIGHT', 'l’horaire « {v} » n’est pas DAY, EXTENDED, FULL ou NIGHT'],
  warn_new_phone: ['Line {line}: {name} has a different phone than before. Both numbers are kept.', 'Ligne {line} : {name} a un numéro différent d’avant. Les deux sont conservés.'],
  warn_shared: ['Line {line}: {name} shares a phone with {other}. Added separately, please check.', 'Ligne {line} : {name} a le même numéro que {other}. Ajoutée séparément, à vérifier.'],
  warn_no_phone: ['Line {line}: {name} has no phone number.', 'Ligne {line} : {name} n’a pas de numéro de téléphone.'],
} as const

export type Lang = 'en' | 'fr'
export type TextKey = keyof typeof TEXT

const KEY = 'pharma-garde-lang'
function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'en' || saved === 'fr') return saved
  } catch { /* storage blocked */ }
  return typeof navigator !== 'undefined' && navigator.language?.startsWith('fr') ? 'fr' : 'en'
}
let lang: Lang = initial()

export const getLang = () => lang
export const locale = () => (lang === 'fr' ? 'fr-FR' : 'en-GB')
export function setLang(next: Lang) {
  lang = next
  try { localStorage.setItem(KEY, next) } catch { /* lasts until reload */ }
}
export function t(key: TextKey, vars: Record<string, string | number> = {}): string {
  return TEXT[key][lang === 'fr' ? 1 : 0].replace(/\{(\w+)\}/g, (all, k) => String(vars[k] ?? all))
}
