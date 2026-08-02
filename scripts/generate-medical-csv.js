const fs = require('fs');
const path = require('path');

const TOTAL_RECORDS = 10000;

// Data dictionaries
const DISEASE_PREFIXES = ["Neuro", "Cardio", "Osteo", "Myo", "Hepato", "Gastro", "Derma", "Pulmo", "Nephro", "Hemo", "Endo", "Lympho", "Arterio", "Phlebo", "Encephalo", "Myelo", "Spleno", "Chole", "Entero", "Gnath", "Kerato", "Oculo", "Oto", "Rhino", "Stomato"];
const DISEASE_SUFFIXES = ["itis", "osis", "pathy", "oma", "algia", "emia", "penia", "megaly", "sclerosis", "malacia", "rrhea", "rrhexis", "trophy", "plasia", "plegia", "spasm", "sthenia"];
const DISEASE_MODIFIERS = ["Acute", "Chronic", "Primary", "Secondary", "Idiopathic", "Autoimmune", "Viral", "Bacterial", "Fungal", "Genetic", "Congenital", "Acquired", "Systemic", "Localized", "Malignant", "Benign"];
const BODY_PARTS = ["Cardiac", "Pulmonary", "Hepatic", "Renal", "Cerebral", "Gastric", "Dermal", "Ocular", "Aural", "Nasal", "Oral", "Spinal", "Pelvic", "Thoracic", "Lumbar", "Cervical"];

const SYMPTOM_ROOTS = ["Pain", "Swelling", "Inflammation", "Fatigue", "Weakness", "Numbness", "Bleeding", "Discharge", "Redness", "Fever", "Chills", "Nausea", "Dizziness", "Spasms", "Tremors", "Aching", "Burning", "Tingling", "Itching", "Stiffness", "Soreness", "Tenderness", "Cramping"];
const SYMPTOM_MODIFIERS = ["Mild", "Moderate", "Severe", "Intermittent", "Constant", "Throbbing", "Sharp", "Dull", "Radiating", "Localized", "Sudden", "Gradual", "Worsening", "Improving"];

const MED_PREFIXES = ["Ami", "Ome", "Lisi", "Ato", "Meta", "Sima", "Albu", "Cefa", "Doxy", "Clinda", "Fluo", "Serta", "Parox", "Leva", "Bupa", "Cita", "Dura", "Epi", "Fenta", "Gaba", "Hydro", "Ibu", "Keto", "Loxa"];
const MED_ROOTS = ["pro", "prazole", "pril", "statin", "lol", "buterol", "cycline", "xetine", "zepam", "cillin", "tidine", "mab", "nib", "vir", "azole", "mycin", "floxin", "sartan", "dipine", "glinide", "terol"];
const MED_FORMS = ["Tablets", "Capsules", "Injection", "Syrup", "Ointment", "Cream", "Gel", "Drops", "Inhaler", "Patch", "Suppository", "Suspension", "Solution", "Powder"];

const CATEGORIES = ["diseases", "symptoms", "medicines", "terms"];

function getRandomInt(max) {
  return Math.floor(Math.random() * max);
}

function getRandomElement(arr) {
  return arr[getRandomInt(arr.length)];
}

function generateDisease() {
  const mod = Math.random() > 0.5 ? getRandomElement(DISEASE_MODIFIERS) + " " : "";
  const prefix = getRandomElement(DISEASE_PREFIXES);
  const suffix = getRandomElement(DISEASE_SUFFIXES);
  const name = mod + prefix.toLowerCase() + suffix;
  const capitalizedName = name.charAt(0).toUpperCase() + name.slice(1);
  return {
    name: capitalizedName,
    desc: `A ${mod.toLowerCase() || 'general'} medical condition characterized by inflammation or abnormal state of the ${prefix.toLowerCase()} system.`,
    tags: [prefix.toLowerCase(), suffix, "disease", mod.trim().toLowerCase()].filter(Boolean)
  };
}

function generateSymptom() {
  const mod = Math.random() > 0.3 ? getRandomElement(SYMPTOM_MODIFIERS) + " " : "";
  const bodyPart = Math.random() > 0.5 ? getRandomElement(BODY_PARTS) + " " : "";
  const root = getRandomElement(SYMPTOM_ROOTS);
  const name = mod + bodyPart + root;
  return {
    name: name,
    desc: `Patient experiences ${mod.toLowerCase()} ${root.toLowerCase()} in the ${bodyPart ? bodyPart.toLowerCase() : 'affected'} region.`,
    tags: [root.toLowerCase(), "symptom", bodyPart.trim().toLowerCase(), mod.trim().toLowerCase()].filter(Boolean)
  };
}

function generateMedicine() {
  const prefix = getRandomElement(MED_PREFIXES);
  const root = getRandomElement(MED_ROOTS);
  const form = getRandomElement(MED_FORMS);
  const name = prefix + root + " " + form;
  return {
    name: name,
    desc: `A pharmacological agent prescribed for various therapeutic indications, available as ${form.toLowerCase()}.`,
    tags: [root, form.toLowerCase(), "medicine", "treatment"]
  };
}

function generateTerm() {
  const parts = [getRandomElement(BODY_PARTS), getRandomElement(DISEASE_MODIFIERS), "Syndrome", "Process", "Pathway", "Factor"];
  const name = getRandomElement(parts) + " " + getRandomElement(parts);
  return {
    name: name,
    desc: `A clinical term referring to ${name.toLowerCase()}.`,
    tags: ["term", "medical", "clinical"]
  };
}

console.log(`Generating ${TOTAL_RECORDS} unique medical records...`);

const records = new Map();

while (records.size < TOTAL_RECORDS) {
  const category = getRandomElement(CATEGORIES);
  let item;
  
  if (category === "diseases") item = generateDisease();
  else if (category === "symptoms") item = generateSymptom();
  else if (category === "medicines") item = generateMedicine();
  else item = generateTerm();
  
  const id = `${category.charAt(0)}${Math.random().toString(36).substr(2, 9)}`;
  
  // Ensure uniqueness by name
  if (!records.has(item.name.toLowerCase())) {
    records.set(item.name.toLowerCase(), {
      id,
      name: item.name,
      category,
      description: item.desc,
      tags: item.tags.join(";")
    });
  }
}

// Convert map to array and escape CSV values
const csvRows = [];
// Header
csvRows.push("id,name,category,description,tags");

let index = 0;
for (const [key, record] of records.entries()) {
  const escapeCsv = (str) => `"${String(str).replace(/"/g, '""')}"`;
  csvRows.push(`${escapeCsv(record.id)},${escapeCsv(record.name)},${escapeCsv(record.category)},${escapeCsv(record.description)},${escapeCsv(record.tags)}`);
  
  if (index % 1000 === 0 && index > 0) {
    console.log(`Generated ${index} records...`);
  }
  index++;
}

const csvData = csvRows.join('\n');
const outputPath = path.join(__dirname, '..', 'public', 'data', 'medical_universe.csv');

fs.writeFileSync(outputPath, csvData, 'utf8');
console.log(`\nSuccess! Wrote ${records.size} rows to ${outputPath}`);
