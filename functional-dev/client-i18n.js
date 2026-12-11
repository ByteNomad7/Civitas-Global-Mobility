'use strict';
(()=>{
 const fr=Object.freeze({
  "Your relocation workspace": "Votre espace de relocalisation",
  "Local synthetic client view. Case information is read-only; synthetic display preferences are editable. No real authentication, immigration advice or document submission.": "Espace client de démonstration local. Les dossiers sont en lecture seule ; les préférences d’affichage sont modifiables. Aucune authentification réelle, aucun conseil en immigration ni dépôt de documents.",
  "Synthetic client session token": "Jeton de session client de démonstration",
  "Connect / refresh": "Connexion / actualisation",
  "Disconnect": "Déconnexion",
  "Not connected": "Non connecté",
  "Destination": "Destination",
  "Relocation journey": "Parcours de relocalisation",
  "Preparation checklist": "Liste de préparation",
  "Case timeline": "Historique du dossier",
  "Appointments": "Rendez-vous",
  "Messages": "Messages",
  "Budget estimates": "Estimations budgétaires",
  "Preferences": "Préférences",
  "Document requirements": "Documents requis",
  "Your case": "Votre dossier",
  "Customer-visible milestones only.": "Étapes visibles par le client uniquement.",
  "Staff-managed synthetic appointments. No external bookings.": "Rendez-vous de démonstration gérés par le personnel. Aucune réservation externe.",
  "Case messages": "Messages du dossier",
  "Read-only synthetic staff updates. No external delivery.": "Messages de démonstration du personnel en lecture seule. Aucun envoi externe.",
  "Relocation budget estimates": "Budget prévisionnel de relocalisation",
  "Illustrative staff-entered estimates in USD, not quotes or amounts payable.": "Estimations indicatives en USD saisies par le personnel, sans devis ni montant à payer.",
  "Synthetic records only. Do not upload actual identity documents. No files are stored or verified.": "Données de démonstration uniquement. Ne déposez aucun document d’identité réel. Aucun fichier n’est stocké ni vérifié.",
  "Account preferences": "Préférences du compte",
  "Local synthetic preferences only. No password, identity, security or notification delivery changes.": "Préférences locales de démonstration uniquement. Aucun changement de mot de passe, d’identité, de sécurité ou d’envoi de notifications.",
  "Preferred language": "Langue préférée",
  "English": "Anglais",
  "French": "Français",
  "Date display": "Format de date",
  "UTC ISO": "UTC ISO",
  "Localized UTC": "UTC localisé",
  "Save preferences": "Enregistrer les préférences",
  "Payments and uploads are not available in this test workspace.": "Les paiements et dépôts de fichiers sont indisponibles dans cet espace de test.",
  "Overview": "Vue d’ensemble",
  "Close menu": "Fermer le menu",
  "Open navigation": "Ouvrir la navigation",
  "Close navigation": "Fermer la navigation",
  "Mobile workspace navigation": "Navigation mobile de l’espace client",
  "Client workspace": "Espace client",
  "Unavailable in this synthetic workspace": "Indisponible dans cet espace de démonstration",
  "Security settings and file uploads are not connected. Display preferences and synthetic document requirements are separate.": "Les paramètres de sécurité et dépôts de fichiers ne sont pas connectés. Les préférences et exigences documentaires de démonstration sont distinctes.",
  "This module is unavailable in the synthetic workspace.": "Ce module est indisponible dans l’espace de démonstration.",
  "Preferences loaded": "Préférences chargées",
  "Preferences saved": "Préférences enregistrées",
  "Preferences changed elsewhere; review and retry": "Préférences modifiées ailleurs ; vérifiez et réessayez.",
  "Disconnected": "Déconnecté",
  "Client workspace unavailable": "Espace client indisponible",
  "Client preferences unavailable": "Préférences client indisponibles",
  "Unable to save preferences": "Impossible d’enregistrer les préférences",
  "Connected": "Connecté",
  "synthetic case(s)": "dossier(s) de démonstration",
  "Not initialized": "Non initialisé",
  "demo checked": "contrôlé en démo",
  "Estimated total: ": "Total estimé : ",
  "Brazil": "Brésil",
  "Mexico": "Mexique",
  "Uruguay": "Uruguay",
  "Costa Rica": "Costa Rica",
  "draft": "brouillon",
  "review": "examen",
  "planning": "planification",
  "closed": "clôturé",
  "identity requirements": "exigences d’identité",
  "entry requirements": "conditions d’entrée",
  "civil record requirements": "documents d’état civil",
  "professional review": "examen professionnel",
  "travel preparation": "préparation du voyage",
  "pending": "en attente",
  "in review": "en cours d’examen",
  "Case opened": "Dossier ouvert",
  "Case stage updated": "Étape du dossier actualisée",
  "Preparation checklist created": "Liste de préparation créée",
  "Preparation requirement updated": "Exigence de préparation actualisée",
  "planning review": "examen de planification",
  "checklist review": "examen de la liste",
  "relocation orientation": "orientation de relocalisation",
  "requested": "demandé",
  "scheduled": "planifié",
  "completed": "terminé",
  "cancelled": "annulé",
  "staff": "personnel",
  "client": "client",
  "workspace ready": "espace prêt",
  "review underway": "examen en cours",
  "checklist updated": "liste actualisée",
  "appointment updated": "rendez-vous actualisé",
  "acknowledged": "accusé de réception",
  "request review": "demande d’examen",
  "request appointment": "demande de rendez-vous",
  "travel": "voyage",
  "housing": "logement",
  "documentation": "documentation",
  "professional services": "services professionnels",
  "healthcare": "santé",
  "contingency": "imprévus",
  "identity document": "document d’identité",
  "civil record": "acte d’état civil",
  "residence evidence": "justificatif de résidence",
  "travel document": "document de voyage",
  "supporting record": "pièce justificative",
  "sample received": "échantillon reçu",
  "revision required": "révision requise"
});
 const original=new WeakMap();
 let language='en';
 const translate=(s)=>language==='fr'&&Object.hasOwn(fr,s)?fr[s]:s;
 function apply(next){
  language=next==='fr'?'fr':'en';document.documentElement.lang=language;
  const root=document.getElementById('client-stitch-content')??document.querySelector('main');
  const menu=document.getElementById('client-mobile-navigation');
  const unavailable=document.getElementById('client-unavailable');
  for(const scope of [root,menu,unavailable].filter(Boolean)){
   for(const node of scope.querySelectorAll('h1,h2,p,label,button,option,a')){
    if(node.children.length||node.id==='client-status'||node.id==='client-preference-status'||node.id==='client-country'||node.id==='client-stage'||node.id==='client-progress'||node.id==='client-budget-total'||node.closest('#client-case'))continue;
    if(!original.has(node))original.set(node,node.textContent);
    node.textContent=translate(original.get(node));
   }
   for(const nav of [scope,...scope.querySelectorAll('nav')])if(nav.hasAttribute('aria-label')){
    const key=nav===menu?'Mobile workspace navigation':'Client workspace';nav.setAttribute('aria-label',translate(key));
   }
  }
  const toggle=document.getElementById('client-menu-toggle');if(toggle)toggle.setAttribute('aria-label',translate(toggle.getAttribute('aria-expanded')==='true'?'Close navigation':'Open navigation'));
  for(const [id,lang] of [['lang-en','en'],['lang-fr','fr'],['client-switch-en','en'],['client-switch-fr','fr']]){const b=document.getElementById(id);if(b)b.setAttribute('aria-pressed',String(language===lang))}
 }
 window.civitasClientLanguage={apply,translate};
})();
