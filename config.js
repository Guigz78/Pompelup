/* Pompelup — réglages de lancement. C'est le seul fichier à changer pour passer d'une édition à l'autre.
   edition : « complet » = les 1 380 titres connus (extraits iTunes et Deezer, interdits d'usage commercial)
             « libre »   = 70 airs du domaine public joués par Pompelup, exploitables commercialement
   ventes  : prix en euros (Stripe). À n'ouvrir qu'avec l'édition libre.
   emails  : inscription par email. À n'ouvrir qu'une fois un service d'envoi (SMTP) branché dans Supabase.
   effacer : bouton « Supprimer mon compte ». À ouvrir une fois la fonction delete_my_account (fin de schema.sql) installée dans Supabase.
   Pour essayer l'autre édition sans rien changer : ajouter ?edition=libre à l'adresse. */
window.POMPE = (() => {
  const reglages = { edition: 'complet', ventes: false, emails: false, effacer: false };
  const m = /[?&]edition=(libre|complet)\b/.exec(location.search), edition = m ? m[1] : reglages.edition;
  return { ...reglages, edition, libre: edition === 'libre', essai: edition !== reglages.edition, ventes: reglages.ventes && edition === 'libre' };
})();
