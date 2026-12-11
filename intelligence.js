"use strict";
const intelligence = [
  {
    "code": "BR",
    "name": {
      "en": "Brazil",
      "fr": "Brésil"
    },
    "pathway": {
      "en": "Family reunification residence",
      "fr": "Résidence pour regroupement familial"
    },
    "source": {
      "url": "https://www.gov.br/pf/pt-br/assuntos/imigracao/duvidas-frequentes",
      "title": "Federal Police FAQ"
    },
    "checked": "2026-12-11",
    "evidence": "official_pathway_found",
    "legalReview": "pending",
    "entryRules": "pending",
    "newbornSpecificReview": "pending",
    "fees": "pending",
    "processingTime": "pending",
    "citizenshipAtBirthReview": "pending",
    "physicalPresence": "pending",
    "publicationApproved": false
  },
  {
    "code": "MX",
    "name": {
      "en": "Mexico",
      "fr": "Mexique"
    },
    "pathway": {
      "en": "Permanent residence through family ties",
      "fr": "Résidence permanente par lien familial"
    },
    "source": {
      "url": "https://www.gob.mx/public/tramites/detalleTramite.xhtml?homoclave=INM-03-010-A",
      "title": "INM procedure"
    },
    "checked": "2026-12-11",
    "evidence": "official_pathway_found",
    "legalReview": "pending",
    "entryRules": "pending",
    "newbornSpecificReview": "pending",
    "fees": "pending",
    "processingTime": "pending",
    "citizenshipAtBirthReview": "pending",
    "physicalPresence": "pending",
    "publicationApproved": false
  },
  {
    "code": "UY",
    "name": {
      "en": "Uruguay",
      "fr": "Uruguay"
    },
    "pathway": {
      "en": "Permanent residence through Uruguayan family ties",
      "fr": "Résidence permanente par lien familial uruguayen"
    },
    "source": {
      "url": "https://www.gub.uy/tramites/residencia-legal-permanente-vinculo-uruguayo",
      "title": "Government procedure"
    },
    "checked": "2026-12-11",
    "evidence": "official_pathway_found",
    "legalReview": "pending",
    "entryRules": "pending",
    "newbornSpecificReview": "pending",
    "fees": "pending",
    "processingTime": "pending",
    "citizenshipAtBirthReview": "pending",
    "physicalPresence": "pending",
    "publicationApproved": false
  },
  {
    "code": "CR",
    "name": {
      "en": "Costa Rica",
      "fr": "Costa Rica"
    },
    "pathway": {
      "en": "Permanent residence for first-degree relatives of citizens (Article 78; further review required)",
      "fr": "Résidence permanente pour parents au premier degré de citoyens (article 78 ; à confirmer)"
    },
    "source": {
      "url": "https://www.migracion.go.cr/",
      "title": "Migration authority — statute review pending"
    },
    "checked": "2026-12-11",
    "evidence": "authority_located",
    "legalReview": "pending",
    "entryRules": "pending",
    "newbornSpecificReview": "pending",
    "fees": "pending",
    "processingTime": "pending",
    "citizenshipAtBirthReview": "pending",
    "physicalPresence": "pending",
    "publicationApproved": false
  }
];
function renderIntelligence(){
 const fr=document.documentElement.lang==='fr', t=(a,b)=>fr?b:a;
 const root=document.getElementById('intelligence-results');
 const filter=document.getElementById('evidence-filter').value;
 root.replaceChildren();
 for(const c of intelligence.filter(c=>filter==='all'||c.evidence===filter)){
 const panel=document.createElement('article');panel.className='panel';
 const add=(tag,txt)=>{const a=document.createElement(tag);a.textContent=txt;panel.append(a);return a};
 add('h3',c.name[fr?'fr':'en']);add('p',c.pathway[fr?'fr':'en']);
 add('p',c.evidence==='official_pathway_found'?t('Official pathway located','Voie officielle identifiée'):t('Authority located; detailed review pending','Autorité identifiée ; examen détaillé en attente'));
 add('p',t('Legal review: pending · Not approved for publication','Validation juridique : en attente · Publication non approuvée'));
 add('p',t('Source checked: ','Source consultée : ')+c.checked);
 const a=add('a',c.source.title);a.href=c.source.url;a.rel='noopener noreferrer';
 const d=document.createElement('details'),s=document.createElement('summary');s.textContent=t('Outstanding checks','Vérifications restantes');d.append(s);
 const ul=document.createElement('ul');for(const label of [t('Nationality and entry visa requirements','Nationalité et visa d’entrée'),t('Citizenship at birth and newborn-specific conditions','Nationalité à la naissance et conditions liées au nouveau-né'),t('Fees and processing times','Frais et délais'),t('Residence maintenance and physical presence','Maintien de résidence et présence physique')]){const li=document.createElement('li');li.textContent=label;ul.append(li)}d.append(ul);panel.append(d);root.append(panel);
 }
 document.getElementById('intelligence-heading').textContent=t('Immigration intelligence register','Registre des informations migratoires');
 document.getElementById('intelligence-note').textContent=t('Research only. No individual eligibility decision. All records await independent legal review.','Recherche uniquement. Aucune décision individuelle. Tous les dossiers attendent une validation juridique indépendante.');
 document.getElementById('filter-label').textContent=t('Evidence status','État des sources');
 const options=document.getElementById('evidence-filter').options;options[0].textContent=t('All countries','Tous les pays');options[1].textContent=t('Official pathway located','Voie officielle identifiée');options[2].textContent=t('Further source review needed','Examen supplémentaire nécessaire');
}
document.getElementById('evidence-filter').addEventListener('change',renderIntelligence);
document.getElementById('language').addEventListener('click',renderIntelligence);
renderIntelligence();
