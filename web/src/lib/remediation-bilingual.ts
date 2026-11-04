/**
 * CropLens V2 - Authoritative Philippine DA/BPI-Compliant Bilingual Remediation
 * and Diagnostic Findings System (English & Filipino / Tagalog).
 * 
 * Provides verified botanical taxonomy, clinical descriptions, symptom traits,
 * and 3-Tier Phased IPM directives (Cultural, Organic, DA Chemical Controls)
 * for all 21 disease/pest classes + 3 Healthy + OOD across Eggplant, Okra, and Tomato.
 */

export type Language = "en" | "fil";

export interface RemediationTier {
  cultural: string;
  organic: string;
  chemical: string;
}

export interface BotanicalSymptoms {
  spot_diameter: string;
  chlorotic_halo: string;
  concentric_rings: string;
  sporulation: string;
  leaf_texture: string;
}

export interface BilingualConditionRecord {
  class_id: string;
  crop: "Eggplant" | "Okra" | "Tomato" | "Unknown";
  crop_fil: string;
  condition: string;
  condition_en: string;
  condition_fil: string;
  vernacular_name: string;
  scientific_name: string;
  clinical_description_en: string;
  clinical_description_fil: string;
  symptoms_en: BotanicalSymptoms;
  symptoms_fil: BotanicalSymptoms;
  remediation_en: RemediationTier;
  remediation_fil: RemediationTier;
}

export interface BilingualDiagnosticFindings {
  condition: string;
  conditionTitle: string;
  vernacularName: string;
  crop: string;
  cropLocalized: string;
  scientificName: string;
  clinicalDescription: string;
  symptoms: BotanicalSymptoms;
  remediation: RemediationTier;
}

/**
 * Authoritative Master Catalog of all 24 Classes + OOD Recapture.
 * Conforms strictly to Philippine DA-BAR, BPI, and FPA Integrated Pest Management standards.
 */
export const BILINGUAL_CONDITIONS_DATA: BilingualConditionRecord[] = [
  // ==========================================
  // EGGPLANT (Talong - Solanum melongena)
  // ==========================================
  {
    class_id: "0",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Aphids",
    condition_en: "Cotton / Melon Aphids",
    condition_fil: "Halamanong Kuto / Aphids ng Talong",
    vernacular_name: "Halamanong Kuto / Aphids ng Talong",
    scientific_name: "Aphis gossypii Glover",
    clinical_description_en:
      "Clusters of small pear-shaped soft-bodied insects colonizing leaf undersides and tender growing tips; excretes sticky honeydew fostering black sooty mold and causing downward leaf curling and severe stunting.",
    clinical_description_fil:
      "Kumpol ng maliliit na berdeng o itim na insektong sumisipsip ng katas sa ilalim ng dahon at talbos; nagdudulot ng paninilaw, pagkulot, at maitim na agiw (sooty mold) mula sa kanilang matamis na dumi.",
    symptoms_en: {
      spot_diameter: "Colonies along midribs and major veins (1-2mm insects)",
      chlorotic_halo: "Generalized mottling and mottled yellow stunting",
      concentric_rings: "Absent",
      sporulation: "Sticky honeydew with superficial black sooty mold fungus",
      leaf_texture: "Downward cupped, crinkled, puckered, and sticky",
    },
    symptoms_fil: {
      spot_diameter: "Kumpol sa ugat ng dahon (1-2mm na mga insekto)",
      chlorotic_halo: "Pangkalahatang paninilaw at pagkabansot ng dahon",
      concentric_rings: "Wala",
      sporulation: "Malagkit na dagta na may maitim na agiw sa ibabaw",
      leaf_texture: "Nakatikom paibaba, kulubot, at malagkit",
    },
    remediation_en: {
      cultural:
        "Inspect undersides of leaves weekly; wash foliage with strong water jets; prune heavily infested leaves.",
      organic:
        "Spray neem oil solution (5ml/L) or botanical chili-garlic extract during early morning; conserve predatory ladybird beetles.",
      chemical:
        "Apply DA-registered selective systemic insecticides (e.g., imidacloprid or acetamiprid) if pest threshold exceeds 10 per leaf.",
    },
    remediation_fil: {
      cultural:
        "Suriin ang ilalim ng mga dahon linggu-linggo; hugasan ang dahon gamit ang malakas na buga ng tubig; pungusin ang mga dahong labis na pinamumugaran.",
      organic:
        "Mag-spray ng solusyon ng langis ng neem (5ml/L) o pinakuluang katas ng sili at bawang sa madaling-araw; panatilihin ang mga kapaki-pakinabang na harabas.",
      chemical:
        "Maglapat ng mga rehistradong systemic insecticide ng DA (tulad ng imidacloprid o acetamiprid) kung lumampas sa threshold na 10 kuto bawat dahon.",
    },
  },
  {
    class_id: "1",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Cercospora Leaf Spot",
    condition_en: "Cercospora Leaf Spot",
    condition_fil: "Batik sa Dahon ng Talong (Cercospora)",
    vernacular_name: "Batik sa Dahon ng Talong (Cercospora)",
    scientific_name: "Cercospora melongenae Welles",
    clinical_description_en:
      "Abundant circular to irregular necrotic lesions with grayish tan centers and dark brown margins; heavily infected leaves turn chlorotic and drop prematurely under humid tropical conditions.",
    clinical_description_fil:
      "Maraming pabilog hanggang di-regular na mga batik na may kulay abo o kayumangging gitna at maitim na gilid; nagdudulot ng maagang pagkalagas ng mga dahon sa mahalumigmig na panahon.",
    symptoms_en: {
      spot_diameter: "3-8mm circular to subcircular necrotic lesions",
      chlorotic_halo: "Chlorotic halo surrounding mature necrotic centers",
      concentric_rings: "Faint concentric zonation in older spots",
      sporulation: "Dark olivaceous conidiophores visible under hand lens",
      leaf_texture: "Dry, brittle, paper-like necrotic centers",
    },
    symptoms_fil: {
      spot_diameter: "3-8mm pabilog na mga batik",
      chlorotic_halo: "May naninilaw na gilid sa paligid ng batik",
      concentric_rings: "Bahagyang pabilog na guhit sa matatandang batik",
      sporulation: "Maiitim na spores na makikita sa ilalim ng lente",
      leaf_texture: "Tuyot, marupok, at parang papel na gitna",
    },
    remediation_en: {
      cultural:
        "Practice crop rotation with non-solanaceous crops; maintain wide plant spacing for airflow; burn crop residues after harvest.",
      organic:
        "Apply copper fungicide or sulfur dusting preventively during cloudy, humid weather; drench root zones with compost tea.",
      chemical:
        "Spray registered fungicides containing azoxystrobin or mancozeb according to Philippine DA label rates.",
    },
    remediation_fil: {
      cultural:
        "Magsagawa ng crop rotation sa mga hindi solanaceous na pananim; panatilihin ang maluwag na agwat ng mga puno para sa bentilasyon; sunugin o ibaon ang mga tuyong dahon pagkaani.",
      organic:
        "Mag-spray ng aprubadong copper fungicide o pinulbos na asupre (sulfur) kapag maulap at mahalumigmig ang panahon; magdilig ng compost tea.",
      chemical:
        "Mag-spray ng mga rehistradong fungicide ng DA tulad ng azoxystrobin o mancozeb alinsunod sa tamang sukat at pre-harvest interval.",
    },
  },
  {
    class_id: "2",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Flea Beetles",
    condition_en: "Flea Beetles",
    condition_fil: "Luksong Hanip / Flea Beetle ng Talong",
    vernacular_name: "Luksong Hanip / Flea Beetle ng Talong",
    scientific_name: "Phyllotreta striolata Fabricius",
    clinical_description_en:
      "Small, shiny jumping beetles that chew numerous distinctive round 'shot-hole' perforations into the lamina; severe foliar skeletonization stunts young transplants and reduces photosynthetic capacity.",
    clinical_description_fil:
      "Maliliit at makintab na insektong lumulukso na kumakain sa dahon, nag-iiwan ng maraming maliliit na butas (shot-hole) na parang tinadtad ng bala, lalo na sa mga bagong tanim na punla.",
    symptoms_en: {
      spot_diameter: "1-2mm punctured circular perforations ('shot-holes')",
      chlorotic_halo: "Narrow necrotic margin around individual perforations",
      concentric_rings: "Absent",
      sporulation: "Absent (chewing insect damage)",
      leaf_texture: "Sieve-like, perforated, ragged lamina",
    },
    symptoms_fil: {
      spot_diameter: "1-2mm mga butas sa dahon na parang tinadtad",
      chlorotic_halo: "Makitid na tuyong gilid sa paligid ng bawat butas",
      concentric_rings: "Wala",
      sporulation: "Wala (pinsala ng insektong ngumangatngat)",
      leaf_texture: "Tadtad ng butas na parang salaan",
    },
    remediation_en: {
      cultural:
        "Use row covers during seedling stage; clear weeds and solanaceous wild hosts around field margins; deploy yellow sticky cards.",
      organic:
        "Apply diatomaceous earth around plant bases or spray pyrethrum extract; apply botanical neem formulations late afternoon.",
      chemical:
        "Use DA-approved contact insecticides such as cypermethrin or deltamethrin if foliar shot-hole damage threatens yield.",
    },
    remediation_fil: {
      cultural:
        "Maglagay ng kulambo o row cover sa panahon ng punla; alisin ang mga damong ligaw at kamag-anak ng talong sa paligid; maglagay ng dilaw na sticky trap.",
      organic:
        "Magbudbod ng diatomaceous earth sa puno o mag-spray ng katas ng pyrethrum; mag-aplay ng organikong neem oil sa dakong hapon.",
      chemical:
        "Gumamit ng mga aprubadong pamatay-kulisap ng DA tulad ng cypermethrin o deltamethrin kung ang pinsala ng butas ay banta sa ani.",
    },
  },
  {
    class_id: "3",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Fresh Eggplant Leaf",
    condition_en: "Fresh Eggplant Leaf (Healthy)",
    condition_fil: "Malusog na Dahon ng Talong (Healthy)",
    vernacular_name: "Malusog na Dahon ng Talong (Healthy)",
    scientific_name: "Solanum melongena L. (Healthy)",
    clinical_description_en:
      "Turgid, broad, uniformly deep green foliar blade with intact venation, soft glandular pubescence, and complete absence of pathogenic lesions, necrotic flecking, or insect chewing.",
    clinical_description_fil:
      "Makapal, malapad, at pantay ang matingkad na berdeng dahon ng talong na may malinaw na ugat, malambot na balahibo, at walang anumang sugat, amag, o bakas ng peste.",
    symptoms_en: {
      spot_diameter: "None (zero lesions present)",
      chlorotic_halo: "None (uniform healthy green pigmentation)",
      concentric_rings: "None",
      sporulation: "None",
      leaf_texture: "Soft, velvet-textured pubescent lamina with high turgor",
    },
    symptoms_fil: {
      spot_diameter: "Wala (walang anumang batik)",
      chlorotic_halo: "Wala (pantay na matingkad na berde)",
      concentric_rings: "Wala",
      sporulation: "Wala",
      leaf_texture: "Malambot, may pinong balahibo, at matikas",
    },
    remediation_en: {
      cultural:
        "Maintain regular irrigation, balanced basal fertilization, and weekly field sanitation; keep beds weed-free.",
      organic:
        "Apply fermented plant juice (FPJ) or compost tea to sustain vigorous foliar immunity and photosynthetic efficiency.",
      chemical:
        "No chemical application required. Continue routine IPM monitoring and beneficial insect conservation.",
    },
    remediation_fil: {
      cultural:
        "Panatilihin ang regular na patubig, balanseng basal na pataba, at lingguhang kalinisan sa taniman; panatilihing walang damo.",
      organic:
        "Mag-aplay ng Fermented Plant Juice (FPJ) o compost tea upang mapanatili ang matibay na resistensya ng dahon.",
      chemical:
        "Walang kinakailangang kemikal. Ipagpatuloy ang regular na pagmamasid sa taniman at pangangalaga sa mga kaibigang insekto.",
    },
  },
  {
    class_id: "4",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Leaf Wilt",
    condition_en: "Bacterial Leaf Wilt",
    condition_fil: "Lanta ng Dahon / Bacterial Wilt ng Talong",
    vernacular_name: "Lanta ng Dahon / Bacterial Wilt ng Talong",
    scientific_name: "Ralstonia solanacearum",
    clinical_description_en:
      "Rapid systemic vascular wilting beginning on younger leaves during sunny hours; foliage collapses while often remaining green, with internal vascular browning and streaming of milky bacterial ooze in clear water.",
    clinical_description_fil:
      "Mabilis na pagkalanta ng buong halaman simula sa talbos sa kainitan ng araw; lumalanta kahit berde pa ang dahon, may pangingitim sa loob ng tangkay at puting katas ng bakterya sa tubig.",
    symptoms_en: {
      spot_diameter: "Systemic vascular flaccidity (entire leaf blade)",
      chlorotic_halo: "Minimal initial chlorosis; rapid wilting while green",
      concentric_rings: "Absent",
      sporulation: "Milky white bacterial streams from cut stem vascular bundles",
      leaf_texture: "Limp, desiccated, flaccid, permanently drooping",
    },
    symptoms_fil: {
      spot_diameter: "Pagkalanta ng buong dahon at sanga",
      chlorotic_halo: "Walang paninilaw sa simula; mabilis na nalalanta habang berde pa",
      concentric_rings: "Wala",
      sporulation: "Puting katas ng bakterya na lumulutang kapag ibinabad ang tangkay",
      leaf_texture: "Malata, tuyot, laylay, at hindi na nabubuhay",
    },
    remediation_en: {
      cultural:
        "Rogue out and destroy wilted plants immediately; avoid waterlogging; solarize beds before transplanting; rotate with corn or paddy rice.",
      organic:
        "Drench root zones with beneficial Trichoderma harzianum or Bacillus subtilis inoculants before field transplanting.",
      chemical:
        "No curative chemical spray exists for vascular wilt; use DA-certified resistant varieties and sanitize tools with bleach.",
    },
    remediation_fil: {
      cultural:
        "Agad na bunutin at sunugin ang mga lantang halaman; iwasan ang pagbabaha ng tubig; mag-solarize ng kama bago maglipat-tanim; mag-crop rotation sa mais o palay.",
      organic:
        "Buhusan ang paligid ng ugat ng Trichoderma harzianum o Bacillus subtilis bago maglipat-tanim sa bukid.",
      chemical:
        "Walang kemikal na pampagaling sa bacterial wilt; magtanim ng barayting sertipikado ng DA na matibay sa lanta at linisin ang gamit sa bleach.",
    },
  },
  {
    class_id: "5",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Phytophthora Blight",
    condition_en: "Phytophthora Blight",
    condition_fil: "Blight ng Talong (Phytophthora)",
    vernacular_name: "Blight ng Talong (Phytophthora)",
    scientific_name: "Phytophthora capsici Leonian",
    clinical_description_en:
      "Rapidly coalescing dark water-soaked lesions on leaves and stems; infected tissues collapse into dark brown or black necrosis; accompanied by stem girdling and severe fruit mummification during heavy rains.",
    clinical_description_fil:
      "Mabilis na kumakalat na maiitim at basang-basang batik sa dahon na nagiging maitim na sunog; nagdudulot ng pagkabulok ng sanga at bunga sa tag-ulan.",
    symptoms_en: {
      spot_diameter: "Large irregular spreading patches (>20mm)",
      chlorotic_halo: "Pale water-soaked expanding margin",
      concentric_rings: "Absent",
      sporulation: "White sporangial downy growth on abaxial surface under 95%+ RH",
      leaf_texture: "Water-soaked, greasy, collapsing into slimy necrosis",
    },
    symptoms_fil: {
      spot_diameter: "Malalaking kumakalat na basang batik (>20mm)",
      chlorotic_halo: "Basang-basa at malabong mapusyaw na hangganan",
      concentric_rings: "Wala",
      sporulation: "Puting pino at amag sa ilalim ng dahon kapag napakabasa",
      leaf_texture: "Malambot, mamantika, at nabubulok na dahon",
    },
    remediation_en: {
      cultural:
        "Raise planting beds; avoid furrow flooding; mulch with dry rice straw to prevent rain-splash transmission.",
      organic:
        "Spray Bordeaux mixture or copper octanoate at the first sign of dark water-soaked lesions; improve drainage.",
      chemical:
        "Apply metalaxyl + mancozeb or dimethomorph fungicides in rotation to prevent resistance.",
    },
    remediation_fil: {
      cultural:
        "Gumawa ng matataas na kamang-taniman; iwasan ang pagbaha sa tudling; maglagay ng mulching na dayami laban sa tilamsik ng ulan.",
      organic:
        "Mag-spray ng Bordeaux mixture o copper octanoate sa unang paglitaw pa lamang ng basang batik; ayusin ang daluyan ng tubig.",
      chemical:
        "Magbomba ng metalaxyl + mancozeb o dimethomorph na fungicide sa salit-salit na paraan upang maiwasan ang resistance.",
    },
  },
  {
    class_id: "6",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Powdery Mildew",
    condition_en: "Powdery Mildew",
    condition_fil: "Puting Amag sa Dahon ng Talong (Powdery Mildew)",
    vernacular_name: "Puting Amag sa Dahon ng Talong (Powdery Mildew)",
    scientific_name: "Leveillula taurica",
    clinical_description_en:
      "Bright yellow chlorotic angular patches on the adaxial leaf surface with corresponding fine white powdery fungal sporulation on the abaxial surface; leads to leaf curling, drying, and extensive defoliation.",
    clinical_description_fil:
      "Naninilaw na mga patse sa ibabaw ng dahon na may katapat na maputing parang polbong amag sa ilalim ng dahon; nagpapatuyo at nagpapakulubot sa dahon.",
    symptoms_en: {
      spot_diameter: "5-15mm angular chlorotic patches bounded by veins",
      chlorotic_halo: "Diffuse yellowing covering upper leaf surface",
      concentric_rings: "Absent",
      sporulation: "Dense white powdery conidiophores on abaxial lamina",
      leaf_texture: "Dry, upwardly curled margins, papery necrosis",
    },
    symptoms_fil: {
      spot_diameter: "5-15mm naninilaw na patse na naiipit sa ugat",
      chlorotic_halo: "Malabong paninilaw sa ibabaw ng dahon",
      concentric_rings: "Wala",
      sporulation: "Makapal na maputing polbo sa ilalim ng dahon",
      leaf_texture: "Tuyot, nakatikom paitaas ang gilid, at parang papel",
    },
    remediation_en: {
      cultural:
        "Thin out dense canopy for sun penetration; avoid excessive high-nitrogen fertilizers that promote lush susceptible growth.",
      organic:
        "Spray potassium bicarbonate or baking soda solution (5g/L) mixed with horticultural oil; dust with wettable sulfur.",
      chemical:
        "Apply tebuconazole or sulfur-based fungicides when white powdery patches first appear.",
    },
    remediation_fil: {
      cultural:
        "Bawasan ang masinsing sanga upang pumasok ang araw at hangin; iwasan ang sobrang patabang urea na nagpapatambok ng mahinang dahon.",
      organic:
        "Mag-spray ng potassium bicarbonate o baking soda solution (5g/L) na may kaunting mantika; magbudbod ng wettable sulfur.",
      chemical:
        "Mag-spray ng tebuconazole o sulfur-based na fungicide sa unang paglitaw pa lamang ng puting polbo sa dahon.",
    },
  },
  {
    class_id: "7",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Tobacco Mosaic Virus",
    condition_en: "Tobacco Mosaic Virus (TMV)",
    condition_fil: "Mosaikong Sakit ng Talong (TMV)",
    vernacular_name: "Mosaikong Sakit ng Talong (TMV)",
    scientific_name: "Tobacco mosaic virus (TMV)",
    clinical_description_en:
      "Prominent mosaic mottling of alternating dark and light green patches, blistering lamina distortion, filiform leaf narrowing, and severe bushiness readily transmitted through mechanical handling.",
    clinical_description_fil:
      "Sari-saring batik na salit-salit na mapusyaw at madilim na berde sa dahon, pagkakulubot at pagliit ng mga dahon na madaling kumalat sa paghawak at mga gamit.",
    symptoms_en: {
      spot_diameter: "Systemic variegated mosaic patchwork",
      chlorotic_halo: "Interveinal mosaic chlorosis",
      concentric_rings: "Absent",
      sporulation: "Absent (viral pathogen)",
      leaf_texture: "Blistered, puckered, rugose, and leathery",
    },
    symptoms_fil: {
      spot_diameter: "Pangkalahatang mosaikong batik sa buong dahon",
      chlorotic_halo: "Paninilaw sa pagitan ng mga ugat",
      concentric_rings: "Wala",
      sporulation: "Wala (impeksyong viral)",
      leaf_texture: "May bukol-bukol, kulubot, makunat, at bansot",
    },
    remediation_en: {
      cultural:
        "Disinfect pruning shears and hands with milk or soap; strictly prohibit smoking near crops; rogue infected plants.",
      organic:
        "Apply reflective silver mulches to repel potential sap-feeding vectors; spray skim milk solution during field work.",
      chemical:
        "No chemical cure for viral infections; manage vector populations and plant certified virus-free seeds.",
    },
    remediation_fil: {
      cultural:
        "Hugasan ang mga kamay at gunting sa gatas o sabon; mahigpit na ipagbawal ang paninigarilyo malapit sa taniman; bunutin at ibaon ang may sakit.",
      organic:
        "Maglatag ng pilak na reflective mulch upang itaboy ang mga insektong sumisipsip; mag-spray ng gatas habang naglilinis ng taniman.",
      chemical:
        "Walang gamot na kemikal sa virus; kontrolin ang mga insekto gamit ang rehistradong pamatay-kulisap at magtanim ng sertipikadong binhi.",
    },
  },

  // ==========================================
  // OKRA (Okra - Abelmoschus esculentus)
  // ==========================================
  {
    class_id: "8",
    crop: "Okra",
    crop_fil: "Okra",
    condition: "Alternaria Leaf Spot",
    condition_en: "Alternaria Leaf Spot",
    condition_fil: "Alternaria Batik sa Okra",
    vernacular_name: "Alternaria Batik sa Okra",
    scientific_name: "Alternaria alternata (Fr.) Keissl.",
    clinical_description_en:
      "Brown to black circular or irregular lesions marked by sharp concentric ridges ('target-board' bullseye), often fringed by a yellow chlorotic margin; centers dry out, crack, and tear.",
    clinical_description_fil:
      "Maiitim na pabilog na batik sa dahon na may malinaw na anyong 'target' o pabilog na guhit at naninilaw na paligid; nagdudulot ng panunuyo at pagkasunog ng dahon ng okra.",
    symptoms_en: {
      spot_diameter: "4-12mm circular target-shaped lesions",
      chlorotic_halo: "Definite yellow chlorotic border around dark rim",
      concentric_rings: "Prominent concentric zonation rings",
      sporulation: "Dark olivaceous-black conidial dusting in center",
      leaf_texture: "Brittle, cracked, papery centers dropping out",
    },
    symptoms_fil: {
      spot_diameter: "4-12mm pabilog na anyong target na batik",
      chlorotic_halo: "Malinaw na naninilaw na gilid sa paligid ng maitim na sugat",
      concentric_rings: "Kitang-kitang pabilog na guhit na parang target",
      sporulation: "Maitim na pinong amag sa gitna ng batik",
      leaf_texture: "Marupok, nabibiyak, at nabubutas na gitna",
    },
    remediation_en: {
      cultural:
        "Remove lower diseased foliage; avoid overhead watering; rotate with legumes or sweet corn.",
      organic:
        "Spray copper oxychloride or bio-fungicide Bacillus amyloliquefaciens; drench with aerated compost tea.",
      chemical:
        "Use DA-registered chlorothalonil or difenoconazole according to pre-harvest intervals.",
    },
    remediation_fil: {
      cultural:
        "Alisin ang mga apektadong dahon sa ibaba; huwag magdilig mula sa itaas; mag-crop rotation sa sitaw o mais.",
      organic:
        "Mag-spray ng copper oxychloride o bio-fungicide na may Bacillus amyloliquefaciens; magdilig ng compost tea.",
      chemical:
        "Gumamit ng mga rehistradong chlorothalonil o difenoconazole ng DA alinsunod sa pre-harvest interval.",
    },
  },
  {
    class_id: "9",
    crop: "Okra",
    crop_fil: "Okra",
    condition: "Cercospora Leaf Spot",
    condition_en: "Cercospora Leaf Spot",
    condition_fil: "Cercospora Patse sa Dahon ng Okra",
    vernacular_name: "Cercospora Patse sa Dahon ng Okra",
    scientific_name: "Cercospora abelmoschi / Cercospora malayensis",
    clinical_description_en:
      "Sooty, olivaceous-black smoky patches predominantly on the undersides of mature leaves, with corresponding yellowish brown chlorotic discoloration on the upper surface; causes heavy premature defoliation.",
    clinical_description_fil:
      "Maitim at parang uling o agiw na mga patse sa ilalim ng matatandang dahon ng okra; nagdudulot ng paninilaw sa ibabaw at maagang pagkalagas ng dahon.",
    symptoms_en: {
      spot_diameter: "5-15mm irregular spreading velvety patches",
      chlorotic_halo: "Upper leaf surface chlorosis directly above sooty spots",
      concentric_rings: "Absent",
      sporulation: "Dense smoky-black or olivaceous spore mats on lower surface",
      leaf_texture: "Velvety on underside, scorched and crumbling on upper",
    },
    symptoms_fil: {
      spot_diameter: "5-15mm di-regular na kumakalat na parang agiw na patse",
      chlorotic_halo: "Paninilaw sa ibabaw ng dahon tapat ng maitim na patse",
      concentric_rings: "Wala",
      sporulation: "Makapal na parang uling o agiw na amag sa ilalim ng dahon",
      leaf_texture: "Parang pelus sa ilalim, tuyot at marupok sa ibabaw",
    },
    remediation_en: {
      cultural:
        "Collect and compost or burn fallen infected leaves; optimize plant density for morning dew drying.",
      organic:
        "Apply neem seed extract or preventive copper hydroxide at initial signs of abaxial sooty mold.",
      chemical:
        "Apply mancozeb or propiconazole at canopy closure if spore lesions spread upward.",
    },
    remediation_fil: {
      cultural:
        "Walisin at sunugin o ibaon ang mga nalagas na dahon; luwagan ang agwat ng tanim upang mabilis matuyo ang hamog sa umaga.",
      organic:
        "Mag-spray ng purong katas ng neem o aprubadong copper hydroxide sa unang paglitaw ng maitim na amag sa ilalim.",
      chemical:
        "Maglapat ng mancozeb o propiconazole kung ang mga batik ay umaakyat na sa itaas na bahagi ng halaman.",
    },
  },
  {
    class_id: "10",
    crop: "Okra",
    crop_fil: "Okra",
    condition: "Downy Mildew",
    condition_en: "Downy Mildew",
    condition_fil: "Kuping Amag / Downy Mildew sa Okra",
    vernacular_name: "Kuping Amag / Downy Mildew sa Okra",
    scientific_name: "Pseudoperonospora cubensis",
    clinical_description_en:
      "Angular, vein-delimited bright yellow patches on the upper leaf surface accompanied by purplish-gray downy felt on the abaxial side in cool, humid conditions; leaves rapidly brown and desiccate.",
    clinical_description_fil:
      "Naninilaw at may kanto-kantong patse sa ibabaw ng dahon na pinipigilan ng ugat, na may katapat na kulay abong amag sa ilalim ng dahon sa mahalumigmig na panahon.",
    symptoms_en: {
      spot_diameter: "5-10mm angular lesions strictly bounded by major leaf veins",
      chlorotic_halo: "Bright lemon-yellow polygonal chlorosis",
      concentric_rings: "Absent",
      sporulation: "Purplish-gray to violet downy felt on lower surface",
      leaf_texture: "Crisp, scorched, paper-like necrotic tissue",
    },
    symptoms_fil: {
      spot_diameter: "5-10mm may kanto-kantong patse na nakakulong sa ugat",
      chlorotic_halo: "Matingkad na dilaw na anyong poligono",
      concentric_rings: "Wala",
      sporulation: "Kulay lila o abong parang bulak na amag sa ilalim",
      leaf_texture: "Tuyot, sunog, at parang marupok na papel",
    },
    remediation_en: {
      cultural:
        "Ensure well-drained soil; orient crop rows with prevailing wind; eliminate volunteer okra and malvaceous weeds.",
      organic:
        "Spray bio-fungicides or aerated compost tea; prune lower branches touching wet soil.",
      chemical:
        "Apply systemic oomycete-targeted fungicides such as metalaxyl or fosetyl-aluminum.",
    },
    remediation_fil: {
      cultural:
        "Siguruhing maayos ang drainage ng lupa; ihanay ang tanim sa ihip ng hangin; alisin ang mga ligaw na damo sa paligid.",
      organic:
        "Mag-spray ng bio-fungicide o pinahanginang compost tea; pungusin ang mga sangang sumasayad sa basang lupa.",
      chemical:
        "Maglapat ng mga systemic oomycide tulad ng metalaxyl o fosetyl-aluminum alinsunod sa gabay ng DA.",
    },
  },
  {
    class_id: "11",
    crop: "Okra",
    crop_fil: "Okra",
    condition: "Healthy",
    condition_en: "Fresh Healthy Okra Leaf",
    condition_fil: "Malusog na Dahon ng Okra (Healthy)",
    vernacular_name: "Malusog na Dahon ng Okra (Healthy)",
    scientific_name: "Abelmoschus esculentus (Healthy)",
    clinical_description_en:
      "Vigorous, deeply palmate green lamina with robust vascular ribs, erect petioles, and completely pristine surfaces devoid of fungal sporulation, chlorosis, or insect feeding scars.",
    clinical_description_fil:
      "Malapad, malusog, at matingkad na berdeng dahon ng okra na walang anumang butas, batik, o amag; may matatag na tangkay at sigla.",
    symptoms_en: {
      spot_diameter: "None (zero lesions)",
      chlorotic_halo: "None (uniform rich green lamina)",
      concentric_rings: "None",
      sporulation: "None",
      leaf_texture: "Firm, lightly hirsute, erect, high turgor",
    },
    symptoms_fil: {
      spot_diameter: "Wala (walang batik)",
      chlorotic_halo: "Wala (pantay na luntiang kulay)",
      concentric_rings: "Wala",
      sporulation: "Wala",
      leaf_texture: "Matatag, may pinong balahibo, matikas ang tindig",
    },
    remediation_en: {
      cultural:
        "Provide balanced 14-14-14 NPK nutrition, deep root watering, and clean cultivation.",
      organic:
        "Apply vermicompost and indigenous microorganism (IMO) soil amendments.",
      chemical:
        "No chemical treatment required; sustain preventive IPM scouting.",
    },
    remediation_fil: {
      cultural:
        "Maglagay ng balanseng abono (NPK 14-14-14), magdilig nang malalim sa ugat, at panatilihing malinis ang paligid ng puno.",
      organic:
        "Maglagay ng vermicompost at Indigenous Microorganisms (IMO) upang mapanatiling masigla ang lupa at pananim.",
      chemical:
        "Walang kinakailangang kemikal; ipagpatuloy ang regular na pag-inspeksyon sa taniman.",
    },
  },
  {
    class_id: "12",
    crop: "Okra",
    crop_fil: "Okra",
    condition: "Leaf Curly Virus",
    condition_en: "Okra Leaf Curl Virus",
    condition_fil: "Kulot sa Okra / Okra Leaf Curl Virus",
    vernacular_name: "Kulot sa Okra / Okra Leaf Curl Virus",
    scientific_name: "Okra leaf curl virus (OLCV)",
    clinical_description_en:
      "Upward or downward rolling and curling of leaves accompanied by pronounced vein thickening, vein enations on the undersides, bright interveinal chlorosis, and dwarfed, bushy growth transmitted by whiteflies.",
    clinical_description_fil:
      "Matinding pagkulot paitaas o paibaba ng dahon ng okra, pagpapakapal at pamamaga ng mga ugat, matinding paninilaw, at pagkabansot na dulot ng whitefly.",
    symptoms_en: {
      spot_diameter: "Systemic curling and twisting of entire blade",
      chlorotic_halo: "Intense vein clearing and interveinal yellowing",
      concentric_rings: "Absent",
      sporulation: "Absent (viral pathogen)",
      leaf_texture: "Thickened, leathery, cupped, stiff, and brittle",
    },
    symptoms_fil: {
      spot_diameter: "Pangkalahatang pagkulot at pagpilipit ng buong dahon",
      chlorotic_halo: "Paninilaw at paglilinaw ng mga ugat",
      concentric_rings: "Wala",
      sporulation: "Wala (impeksyong viral)",
      leaf_texture: "Makapal, makunat, nakatikom, at marupok",
    },
    remediation_en: {
      cultural:
        "Erect yellow sticky traps around perimeter to monitor whiteflies; rogue diseased plants within 24 hours.",
      organic:
        "Spray botanical soap or neem oil to suppress Bemisia tabaci whitefly vector colonies.",
      chemical:
        "Apply DA-registered neonicotinoids or thiamethoxam during early vegetative growth to prevent vector transmission.",
    },
    remediation_fil: {
      cultural:
        "Maglagay ng dilaw na sticky trap sa paligid upang hulihin ang whitefly; bunutin at ibaon agad ang may sakit sa loob ng 24 oras.",
      organic:
        "Mag-spray ng organikong insecticidal soap o neem oil laban sa kolonya ng whitefly.",
      chemical:
        "Maglapat ng mga rehistradong neonicotinoid o thiamethoxam sa maagang yugto upang mapigilan ang paglipat ng virus.",
    },
  },
  {
    class_id: "13",
    crop: "Okra",
    crop_fil: "Okra",
    condition: "Phyllosticta Leaf Spot",
    condition_en: "Phyllosticta Leaf Spot",
    condition_fil: "Phyllosticta Batik ng Okra",
    vernacular_name: "Phyllosticta Batik ng Okra",
    scientific_name: "Phyllosticta hibiscina Ellis & Everh.",
    clinical_description_en:
      "Small circular to oval tan or bleached lesions surrounded by a sharp narrow reddish-purple to dark brown margin; minute black punctate pycnidia dot the necrotic center, which may fall out into shot-holes.",
    clinical_description_fil:
      "Pabilog o biluhabang batik na kulay kayumanggi o abo na may madilim na lila o kayumangging gilid; may maliliit na itim na tuldok (pycnidia) sa gitna ng batik.",
    symptoms_en: {
      spot_diameter: "2-6mm circular to subcircular bleached spots",
      chlorotic_halo: "Narrow yellowish halo around dark purple boundary",
      concentric_rings: "Faint concentric banding in older lesions",
      sporulation: "Black pinpoint pycnidia scattered in center of spot",
      leaf_texture: "Thin, papery, brittle centers that may drop out",
    },
    symptoms_fil: {
      spot_diameter: "2-6mm pabilog na mapusyaw na batik",
      chlorotic_halo: "Makitid na naninilaw na paligid sa maitim na lila na gilid",
      concentric_rings: "Malabong pabilog na guhit sa matatandang batik",
      sporulation: "Maliliit na itim na tuldok ng pycnidia sa gitna",
      leaf_texture: "Manipis, parang papel, at marupok na nabubutas",
    },
    remediation_en: {
      cultural:
        "Maintain adequate field aeration; sanitize farm implements; practice 2-year non-host crop rotation.",
      organic:
        "Spray copper-based organic formulations before monsoon rains; collect and compost fallen leaves.",
      chemical:
        "Apply protective contact fungicides such as mancozeb or captan.",
    },
    remediation_fil: {
      cultural:
        "Panatilihin ang maayos na bentilasyon sa bukid; linisin ang mga kagamitan; magpalit ng pananim sa loob ng 2 taon.",
      organic:
        "Mag-spray ng organikong pormulasyon ng copper bago magtag-ulan; ibaon ang mga nalagas na dahon.",
      chemical:
        "Mag-aplay ng mga protektibong contact fungicide tulad ng mancozeb o captan.",
    },
  },

  // ==========================================
  // TOMATO (Kamatis - Solanum lycopersicum)
  // ==========================================
  {
    class_id: "14",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Bacterial Spot",
    condition_en: "Bacterial Leaf Spot",
    condition_fil: "Bakteryal na Batik / Patse ng Kamatis",
    vernacular_name: "Bakteryal na Batik / Patse ng Kamatis",
    scientific_name: "Xanthomonas perforans Jones et al.",
    clinical_description_en:
      "Small (1-3mm), dark brown, water-soaked angular lesions with prominent bright yellow halos; lesions turn black, scab-like, greasy, and tear easily under heavy rain-splashing.",
    clinical_description_fil:
      "Maliliit (1-3 mm), maitim at parang basang may kanto-kantong batik na may matingkad na naninilaw na paligid; nagiging parang langib at mamantika ang hitsura sa dahon.",
    symptoms_en: {
      spot_diameter: "1-3mm angular water-soaked lesions",
      chlorotic_halo: "Prominent bright yellow chlorotic halo",
      concentric_rings: "Absent",
      sporulation: "Water-soaked greasy bacterial exudate under damp conditions",
      leaf_texture: "Scab-like, raised, rough, greasy, and ragged",
    },
    symptoms_fil: {
      spot_diameter: "1-3mm may kanto-kantong basang batik",
      chlorotic_halo: "Matingkad na dilaw na halo sa paligid",
      concentric_rings: "Wala",
      sporulation: "Basang mamantikang katas sa basang panahon",
      leaf_texture: "Parang langib, bahagyang nakaumbok, at magaspang",
    },
    remediation_en: {
      cultural:
        "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
      organic:
        "Apply copper hydroxide / copper sulfate sprays early in the morning; spray Bacillus subtilis inoculants.",
      chemical:
        "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold.",
    },
    remediation_fil: {
      cultural:
        "Pungusin at ibaon ang mga apektadong dahon sa ibaba; iwasan ang sprinkler irrigation sa ibabaw; linisin ang mga trellis.",
      organic:
        "Mag-spray ng copper hydroxide o copper sulfate sa madaling-araw; magbomba ng bio-fungicide na may Bacillus subtilis.",
      chemical:
        "Gumamit ng kombinasyon ng copper at mancozeb o rehistradong pamatay-bakterya ng DA kung kumakalat ang sakit.",
    },
  },
  {
    class_id: "15",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Early Blight",
    condition_en: "Early Blight",
    condition_fil: "Maagang Salot / Early Blight ng Kamatis (Alternaria)",
    vernacular_name: "Maagang Salot / Early Blight ng Kamatis (Alternaria)",
    scientific_name: "Alternaria solani Sorauer",
    clinical_description_en:
      "Circular brown to black lesions showing distinctive dark concentric rings forming a classic 'bullseye' target-board pattern, surrounded by an extensive yellow chlorotic halo on older foliage.",
    clinical_description_fil:
      "Malalaking pabilog na batik na kulay kayumanggi hanggang itim na may kitang-kitang pabilog na guhit na parang target sa gitna at naninilaw na paligid sa matatandang dahon.",
    symptoms_en: {
      spot_diameter: "5-15mm expanding circular lesions",
      chlorotic_halo: "Broad diffuse yellow chlorotic halo surrounding lesions",
      concentric_rings: "Conspicuous concentric target-board rings",
      sporulation: "Dark velvety fungal spore masses in lesion centers",
      leaf_texture: "Dry, papery, brittle necrotic tissue prone to cracking",
    },
    symptoms_fil: {
      spot_diameter: "5-15mm lumalaking pabilog na mga batik",
      chlorotic_halo: "Malapad na naninilaw na paligid sa palibot ng batik",
      concentric_rings: "Kitang-kitang pabilog na guhit na parang target",
      sporulation: "Maitim na parang pelus na amag sa gitna",
      leaf_texture: "Tuyot, parang papel, marupok, at nabibiyak",
    },
    remediation_en: {
      cultural:
        "Stake tomato vines off the ground; mulch bed surface with rice straw; strip lower 30cm of foliage.",
      organic:
        "Apply preventive Bacillus subtilis or copper soap sprays; remove diseased lower leaves.",
      chemical:
        "Rotate azoxystrobin, difenoconazole, and mancozeb to prevent fungal resistance.",
    },
    remediation_fil: {
      cultural:
        "Tulusan at itali ang mga sanga paitaas; maglagay ng mulching na dayami; alisin ang mga dahon sa ibabang 30cm.",
      organic:
        "Magbomba ng Bacillus subtilis o copper soap spray; alisin agad ang mga tuyong dahon.",
      chemical:
        "Salit-saliting gamitin ang azoxystrobin, difenoconazole, at mancozeb upang maiwasan ang fungal resistance.",
    },
  },
  {
    class_id: "16",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Healthy",
    condition_en: "Fresh Healthy Tomato Leaf",
    condition_fil: "Malusog na Dahon ng Kamatis (Healthy)",
    vernacular_name: "Malusog na Dahon ng Kamatis (Healthy)",
    scientific_name: "Solanum lycopersicum L. (Healthy)",
    clinical_description_en:
      "Deeply pinnatisect, vibrant emerald-green compound foliage possessing robust glandular hairs, crisp non-chlorotic margins, and total freedom from leaf spots, vascular wilts, or insect damage.",
    clinical_description_fil:
      "Malusog, matingkad na berde, at buong dahon ng kamatis na may matikas na tangkay, malinis na gilid, at walang anumang bakas ng sakit o peste.",
    symptoms_en: {
      spot_diameter: "None (zero lesions)",
      chlorotic_halo: "None (uniform rich green coloration)",
      concentric_rings: "None",
      sporulation: "None",
      leaf_texture: "Turgid, velvety aromatic glandular hairs, crisp margins",
    },
    symptoms_fil: {
      spot_diameter: "Wala (walang batik)",
      chlorotic_halo: "Wala (pantay na matingkad na berde)",
      concentric_rings: "Wala",
      sporulation: "Wala",
      leaf_texture: "Matikas, may mabangong pinong balahibo, malinis ang gilid",
    },
    remediation_en: {
      cultural:
        "Maintain drip irrigation, calcium-rich fertilizing to avoid blossom end issues, and staking.",
      organic:
        "Apply seaweed foliar sprays and fermented fruit juice (FFJ) every 14 days.",
      chemical:
        "No chemical intervention needed. Monitor regularly and maintain balanced nutrition.",
    },
    remediation_fil: {
      cultural:
        "Panatilihin ang drip irrigation, maglagay ng patabang sagana sa calcium laban sa blossom end rot, at itulos ang halaman.",
      organic:
        "Mag-spray ng seaweed extract at Fermented Fruit Juice (FFJ) tuwing 14 araw.",
      chemical:
        "Walang kailangang kemikal. Magpatuloy sa regular na pag-inspeksyon at pag-aalaga.",
    },
  },
  {
    class_id: "17",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Late Blight",
    condition_en: "Late Blight",
    condition_fil: "Huling Salot / Late Blight ng Kamatis (Phytophthora infestans)",
    vernacular_name: "Huling Salot / Late Blight ng Kamatis (Phytophthora infestans)",
    scientific_name: "Phytophthora infestans (Mont.) de Bary",
    clinical_description_en:
      "Rapidly expanding irregular water-soaked pale-to-dark brown greasy lesions; under cool humid conditions, delicate white downy sporulation erupts along lesion margins on leaf undersides, followed by plant collapse.",
    clinical_description_fil:
      "Mabilis na kumakalat na basang-basa, madilim na berdeng-itim na patse na nagiging kayumanggi at tuyot, na may puting parang yelong amag sa ilalim kapag malamig at maulan.",
    symptoms_en: {
      spot_diameter: "Large rapidly expanding lesions (>25mm)",
      chlorotic_halo: "Pale green to yellow border surrounding water-soaked center",
      concentric_rings: "Absent",
      sporulation: "Delicate white frost-like downy growth on abaxial margin",
      leaf_texture: "Greasy, water-soaked, limp, rapid total collapse",
    },
    symptoms_fil: {
      spot_diameter: "Malalaking mabilis kumalat na patse (>25mm)",
      chlorotic_halo: "Mapusyaw na berde hanggang dilaw na hangganan",
      concentric_rings: "Wala",
      sporulation: "Puting parang hamog o yelong amag sa ilalim ng dahon",
      leaf_texture: "Mamantika, basang-basa, malata, at mabilis mabulok",
    },
    remediation_en: {
      cultural:
        "Avoid planting adjacent to potato fields; destroy infected tomato culls; provide maximum ventilation in wet weather.",
      organic:
        "Apply copper sulfate or copper octanoate preventively before cool foggy mornings.",
      chemical:
        "Immediately apply systemic fungicides like cymoxanil, dimethomorph, or metalaxyl upon symptom detection.",
    },
    remediation_fil: {
      cultural:
        "Iwasang magtanim malapit sa patatas; sunugin agad ang mga apektadong halaman; panatilihin ang maluwag na bentilasyon.",
      organic:
        "Mag-spray ng copper sulfate o copper octanoate bago ang malamig at mahalumigmig na umaga.",
      chemical:
        "Agad na magbomba ng systemic fungicide tulad ng cymoxanil, dimethomorph, o metalaxyl sa unang sintomas pa lamang.",
    },
  },
  {
    class_id: "18",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Leaf Mold",
    condition_en: "Leaf Mold",
    condition_fil: "Amag sa Dahon ng Kamatis (Passalora fulva)",
    vernacular_name: "Amag sa Dahon ng Kamatis (Passalora fulva)",
    scientific_name: "Passalora fulva (Cooke) U. Braun",
    clinical_description_en:
      "Indefinite pale green to yellowish chlorotic patches on the upper leaf surface matched by olive-green to grayish brown velvety fungal sporulation on the corresponding leaf undersides in high humidity.",
    clinical_description_fil:
      "Naninilaw na mga patse sa ibabaw ng dahon na may katapat na matingkad na berde-oliba o kayumangging parang pelus na amag sa ilalim ng dahon kapag mataas ang halumigmig.",
    symptoms_en: {
      spot_diameter: "5-20mm diffuse chlorotic patches",
      chlorotic_halo: "Diffuse yellowing covering upper lesion surface",
      concentric_rings: "Absent",
      sporulation: "Dense olive-green to brownish velvety mold on lower surface",
      leaf_texture: "Soft velvety underside, upper surface wilts and dies",
    },
    symptoms_fil: {
      spot_diameter: "5-20mm malabong naninilaw na patse",
      chlorotic_halo: "Malabong paninilaw sa ibabaw ng dahon",
      concentric_rings: "Wala",
      sporulation: "Makapal na kulay oliba o kayumangging amag sa ilalim",
      leaf_texture: "Malambot at parang pelus sa ilalim, nalalanta sa ibabaw",
    },
    remediation_en: {
      cultural:
        "Ventilate greenhouses and open field rows; keep relative humidity below 85%; drip-irrigate.",
      organic:
        "Spray potassium bicarbonate or sulfur sprays on both upper and lower leaf surfaces.",
      chemical:
        "Apply DA-registered fungicides like chlorothalonil or thiophanate-methyl.",
    },
    remediation_fil: {
      cultural:
        "Ayusin ang bentilasyon sa bukid o greenhouse; panatilihing mababa sa 85% ang halumigmig; gumamit ng drip irrigation.",
      organic:
        "Mag-spray ng potassium bicarbonate o pinulbos na asupre sa ibabaw at ilalim ng dahon.",
      chemical:
        "Mag-spray ng mga aprubadong fungicide ng DA tulad ng chlorothalonil o thiophanate-methyl.",
    },
  },
  {
    class_id: "19",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Mosaic Virus",
    condition_en: "Tomato Mosaic Virus (ToMV)",
    condition_fil: "Mosaikong Sakit ng Kamatis (ToMV)",
    vernacular_name: "Mosaikong Sakit ng Kamatis (ToMV)",
    scientific_name: "Tomato mosaic virus (ToMV)",
    clinical_description_en:
      "Contrasting light and dark green mosaic patterns, foliar blistering, distortion, and severe 'fern-leaf' or 'shoestring' narrowing of leaflets spread mechanically via handling and implements.",
    clinical_description_fil:
      "Batik-batik na magkahalong mapusyaw at madilim na berde, pagkakulubot, at pagiging parang sintas (shoestring) ng mga dahon ng kamatis na mabilis kumalat sa paghawak.",
    symptoms_en: {
      spot_diameter: "Systemic mosaic and shoestring foliar deformity",
      chlorotic_halo: "Interveinal light green chlorosis",
      concentric_rings: "Absent",
      sporulation: "Absent (viral pathogen)",
      leaf_texture: "Blistered, rugose, puckered, leathery, and narrowed",
    },
    symptoms_fil: {
      spot_diameter: "Pangkalahatang mosaikong anyo at pagliit na parang sintas",
      chlorotic_halo: "Paninilaw sa pagitan ng mga ugat",
      concentric_rings: "Wala",
      sporulation: "Wala (impeksyong viral)",
      leaf_texture: "May bukol-bukol, kulubot, makunat, at makitid",
    },
    remediation_en: {
      cultural:
        "Wash hands and tools in skim milk or trisodium phosphate; destroy infected plants; isolate from tobacco.",
      organic:
        "Maintain reflective mulches to deter aphid vectors; apply mycorrhizal root inoculants.",
      chemical:
        "No curative chemical treatment exists; control insect vectors with registered insecticides.",
    },
    remediation_fil: {
      cultural:
        "Hugasan ang mga kamay at kagamitan sa skim milk o sabon; bunutin at sunugin agad ang may sakit; ilayo sa sigarilyo.",
      organic:
        "Maglatag ng reflective mulch laban sa mga aphid; maglagay ng mycorrhiza sa ugat.",
      chemical:
        "Walang gamot na kemikal sa virus; kontrolin ang mga insekto gamit ang rehistradong insecticide ng DA.",
    },
  },
  {
    class_id: "20",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Septoria Leaf Spot",
    condition_en: "Septoria Leaf Spot",
    condition_fil: "Septoria Batik sa Dahon ng Kamatis",
    vernacular_name: "Septoria Batik sa Dahon ng Kamatis",
    scientific_name: "Septoria lycopersici Speg.",
    clinical_description_en:
      "Numerous small (2-5mm) circular spots with light gray or tan centers and sharp dark brown margins; distinct black speck-like pycnidia fruiting bodies embedded within lesion centers on lower foliage.",
    clinical_description_fil:
      "Maraming maliliit (2-5 mm) na pabilog na batik na may kulay abo o puting gitna at maitim na kayumangging gilid; may maliliit na itim na tuldok (pycnidia) sa gitna ng batik sa ibabang dahon.",
    symptoms_en: {
      spot_diameter: "2-5mm distinct circular spots",
      chlorotic_halo: "Narrow chlorotic yellow margin around dark brown border",
      concentric_rings: "Absent or very faint ring",
      sporulation: "Visible black pepper-like pycnidia specks in center",
      leaf_texture: "Brittle, paper-like centers, premature chlorotic drop",
    },
    symptoms_fil: {
      spot_diameter: "2-5mm pabilog na mga batik",
      chlorotic_halo: "Makitid na naninilaw na paligid sa maitim na gilid",
      concentric_rings: "Wala o napakalabong guhit",
      sporulation: "Kitang-kitang maliliit na itim na tuldok ng amag sa gitna",
      leaf_texture: "Tuyot, parang papel ang gitna, maagang nalalagas",
    },
    remediation_en: {
      cultural:
        "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
      organic:
        "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
      chemical:
        "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers.",
    },
    remediation_fil: {
      cultural:
        "Huwag magtrabaho sa taniman kapag basa ang dahon; pungusin agad ang mga may sakit na dahon sa ibaba; mag-crop rotation sa loob ng 2 cropping season.",
      organic:
        "Mag-spray ng bio-rational copper fungicide o bio-fungicide na may Bacillus subtilis.",
      chemical:
        "Mag-spray ng chlorothalonil o tebuconazole agad pagkakita ng mga pabilog na batik na may itim na tuldok sa gitna.",
    },
  },
  {
    class_id: "21",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Spider Mites",
    condition_en: "Two-Spotted Spider Mites",
    condition_fil: "Gagamba-gagambahan / Spider Mites ng Kamatis",
    vernacular_name: "Gagamba-gagambahan / Spider Mites ng Kamatis",
    scientific_name: "Tetranychus urticae Koch",
    clinical_description_en:
      "Fine yellow or white stippling and speckled chlorosis on upper leaf blades accompanied by delicate silken webbing, bronzing, and parched, brittle desiccation on the leaf undersides in hot dry spells.",
    clinical_description_fil:
      "Maliliit na puti at dilaw na tuldok-tuldok (stippling) sa ibabaw ng dahon, may pinong sapot ng gagamba sa ilalim, at pamumula o pagka-tanso ng dahon sa tag-init.",
    symptoms_en: {
      spot_diameter: "Dense pinpoint stippling chlorosis (0.5-1mm)",
      chlorotic_halo: "Diffuse speckling coalescing into golden bronzing",
      concentric_rings: "Absent",
      sporulation: "Fine silken webbing with crawling microscopic mites on abaxial side",
      leaf_texture: "Sandpaper-like, bronzed, parched, brittle, and desiccated",
    },
    symptoms_fil: {
      spot_diameter: "Pinong tuldok-tuldok na paninilaw (0.5-1mm)",
      chlorotic_halo: "Kumakalat na paninilaw na nagiging tanso ang kulay",
      concentric_rings: "Wala",
      sporulation: "Pinong sapot na may gumagapang na mikroskopikong insekto sa ilalim",
      leaf_texture: "Parang liha, namumula, tuyot, at marupok",
    },
    remediation_en: {
      cultural:
        "Keep roads and field borders moist to reduce dust; preserve natural predatory mites; remove heavily webbed leaves.",
      organic:
        "Spray insecticidal soap, mineral horticultural oil, or rosemary-based miticide.",
      chemical:
        "Apply DA-registered acaricides such as abamectin or spirotetramat targeting undersides of foliage.",
    },
    remediation_fil: {
      cultural:
        "Basain ang mga daanan sa taniman upang maibsan ang alikabok; protektahan ang mga predatory mites; alisin at sunugin ang mga dahong may makapal na sapot.",
      organic:
        "Mag-spray ng insecticidal soap, mineral horticultural oil, o pormulasyong may neem oil sa ilalim ng dahon.",
      chemical:
        "Mag-aplay ng rehistradong acaricide tulad ng abamectin o spirotetramat sa ilalim ng dahon ayon sa threshold ng DA.",
    },
  },
  {
    class_id: "22",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Target Spot",
    condition_en: "Target Spot",
    condition_fil: "Target Spot ng Kamatis (Corynespora)",
    vernacular_name: "Target Spot ng Kamatis (Corynespora)",
    scientific_name: "Corynespora cassiicola (Berk. & M.A. Curtis) C.T. Wei",
    clinical_description_en:
      "Circular brown to dark brown necrotic lesions with pale tan centers and defined concentric rings resembling target-boards, often surrounded by chlorosis; leaves turn yellow and drop prematurely.",
    clinical_description_fil:
      "Pabilog na kayumangging batik na may mapusyaw na gitna at malinaw na pabilog na guhit na parang target-board; kumakalat sa tangkay at bunga sa maalinsangang panahon.",
    symptoms_en: {
      spot_diameter: "4-10mm circular necrotic lesions",
      chlorotic_halo: "Pronounced yellow chlorotic ring around outer margin",
      concentric_rings: "Distinct concentric target-board rings",
      sporulation: "Dark brown conidiophores within lesion centers",
      leaf_texture: "Dry, papery, brittle necrotic areas that tear easily",
    },
    symptoms_fil: {
      spot_diameter: "4-10mm pabilog na mga batik",
      chlorotic_halo: "Naninilaw na bilog sa paligid ng batik",
      concentric_rings: "Malinaw na pabilog na guhit na parang target",
      sporulation: "Kayumangging spores sa gitna ng batik",
      leaf_texture: "Tuyot, parang papel, marupok, at madaling mapunit",
    },
    remediation_en: {
      cultural:
        "Ensure good row spacing; prune suckers to promote air circulation; avoid excessive overhead nitrogen.",
      organic:
        "Apply copper-based fungicides or Trichoderma foliar sprays every 7-10 days.",
      chemical:
        "Spray pyraclostrobin, boscalid, or fluopyram according to recommended label intervals.",
    },
    remediation_fil: {
      cultural:
        "Tiyakin ang sapat na agwat sa bawat tudling; pungusin ang mga suwi para sa sirkulasyon ng hangin; iwasan ang labis na nitrogen.",
      organic:
        "Mag-spray ng mga organikong copper fungicide o Trichoderma tuwing 7-10 araw sa mahalumigmig na panahon.",
      chemical:
        "Mag-spray ng mga rehistradong pyraclostrobin, boscalid, o fluopyram alinsunod sa tamang agwat ng pag-spray.",
    },
  },
  {
    class_id: "23",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Yellow Leaf Curl Virus",
    condition_en: "Yellow Leaf Curl Virus (TYLCV)",
    condition_fil: "Dilaw na Kulot ng Kamatis (TYLCV)",
    vernacular_name: "Dilaw na Kulot ng Kamatis (TYLCV)",
    scientific_name: "Tomato yellow leaf curl virus (TYLCV)",
    clinical_description_en:
      "Severe upward cupping, curling, and puckering of leaves, accompanied by bright golden-yellow chlorosis along margins and interveinal areas, dramatic reduction in leaf size, and severe plant stunting.",
    clinical_description_fil:
      "Matinding pagkulot at pagtikom paitaas ng mga dahon ng kamatis, paninilaw ng gilid at pagitan ng mga ugat, pagliit ng dahon, at pagkabansot ng buong halaman na dulot ng whitefly.",
    symptoms_en: {
      spot_diameter: "Systemic upward cupping and severe leaf size reduction",
      chlorotic_halo: "Intense marginal and interveinal golden-yellow chlorosis",
      concentric_rings: "Absent",
      sporulation: "Absent (viral pathogen)",
      leaf_texture: "Leathery, thick, brittle, and puckered upward into cups",
    },
    symptoms_fil: {
      spot_diameter: "Pangkalahatang pagtikom paitaas at pagliit ng dahon",
      chlorotic_halo: "Matingkad na gintong-dilaw na gilid at pagitan ng ugat",
      concentric_rings: "Wala",
      sporulation: "Wala (impeksyong viral)",
      leaf_texture: "Makunat, makapal, marupok, at nakatikom na parang mangkok",
    },
    remediation_en: {
      cultural:
        "Install 50-mesh insect-proof netting in seedling nurseries; eliminate weed hosts; rogue infected plants.",
      organic:
        "Apply neem-based formulations and yellow sticky cards to control whitefly vector (Bemisia tabaci).",
      chemical:
        "Apply systemic insecticides (e.g. dinotefuran, cyantraniliprole) during initial transplanting.",
    },
    remediation_fil: {
      cultural:
        "Maglagay ng 50-mesh na kulambo sa mga punlaan; alisin ang mga ligaw na damo; bunutin at ibaon agad ang may sakit na halaman.",
      organic:
        "Mag-spray ng neem-based na pormulasyon at maglagay ng dilaw na sticky card laban sa whitefly (Bemisia tabaci).",
      chemical:
        "Maglapat ng mga systemic insecticide tulad ng dinotefuran o cyantraniliprole sa paglilipat ng punla.",
    },
  },

  // ==========================================
  // OOD / NON-TARGET FOLIAGE
  // ==========================================
  {
    class_id: "ood_recapture",
    crop: "Unknown",
    crop_fil: "Hindi Matukoy",
    condition: "Out of Distribution / Non-Target Foliage",
    condition_en: "Unrecognized Foliage / Out of Distribution",
    condition_fil: "Hindi Makilalang Dahon o Bagay",
    vernacular_name: "Hindi Makilalang Dahon o Bagay",
    scientific_name: "Non-target specimen / Unrecognized foliage",
    clinical_description_en:
      "The captured specimen falls outside the foliar morphological distribution of target Tomato, Eggplant, or Okra crops, or displays severe non-foliar occlusions (e.g. fruits, stems, soil, finger shadows).",
    clinical_description_fil:
      "Ang isinumiteng larawan ay hindi tumutugma sa mga katangian ng dahon ng Kamatis, Talong, o Okra, o nagpapakita ng bunga, tangkay, bulaklak, lupa, o malabong kuha.",
    symptoms_en: {
      spot_diameter: "Unrecognized / Out of Distribution",
      chlorotic_halo: "Uncalibrated foliar pattern",
      concentric_rings: "N/A",
      sporulation: "N/A",
      leaf_texture: "Non-target specimen or unclassified background object",
    },
    symptoms_fil: {
      spot_diameter: "Hindi matukoy / Labas sa saklaw",
      chlorotic_halo: "Hindi calibrated na anyo ng dahon",
      concentric_rings: "Hindi angkop",
      sporulation: "Hindi angkop",
      leaf_texture: "Hindi target na halaman o di-makilalang bagay sa likod",
    },
    remediation_en: {
      cultural:
        "Ensure the camera is focused directly on a single leaf of Okra, Tomato, or Eggplant in good daylight.",
      organic:
        "Recapture photo filling at least 60% of the frame with the leaf blade without finger or tool occlusions.",
      chemical:
        "Avoid photographing soil, weeds, background flora, or heavily shadowed foliage.",
    },
    remediation_fil: {
      cultural:
        "Tiyaking nakatutok ang camera sa iisang dahon lamang ng Okra, Kamatis, o Talong sa maliwanag na sikat ng araw.",
      organic:
        "Kumuha muli ng larawan sa layong 15–30 cm upang sakupin ng dahon ang di-baba sa 60% ng frame nang walang nakaharang na daliri.",
      chemical:
        "Iwasang kuhanan ang lupa, damo, ibang halaman, bunga, bulaklak, o madidilim na anino upang makakuha ng tumpak na pagsusuri.",
    },
  },
];

/**
 * Fast lookup indexes for normalized condition names, aliases, and class IDs.
 */
function normalizeKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

const CONDITION_BY_KEY = new Map<string, BilingualConditionRecord>();
const CONDITION_BY_CROP_AND_NAME = new Map<string, BilingualConditionRecord>();

for (const record of BILINGUAL_CONDITIONS_DATA) {
  // Index by class_id
  CONDITION_BY_KEY.set(record.class_id, record);

  // Index by condition name
  CONDITION_BY_KEY.set(normalizeKey(record.condition), record);
  CONDITION_BY_KEY.set(record.condition.toLowerCase(), record);

  // Index by crop + condition (e.g., "okra_healthy", "tomato_healthy", "eggplant_cercospora_leaf_spot")
  const cropCondKey = `${record.crop.toLowerCase()}_${normalizeKey(record.condition)}`;
  CONDITION_BY_KEY.set(cropCondKey, record);
  CONDITION_BY_CROP_AND_NAME.set(`${record.crop.toLowerCase()}::${normalizeKey(record.condition)}`, record);

  // Index by vernacular name
  CONDITION_BY_KEY.set(normalizeKey(record.vernacular_name), record);
}

// Special alias mappings
CONDITION_BY_KEY.set("ood", BILINGUAL_CONDITIONS_DATA[24]);
CONDITION_BY_KEY.set("out_of_distribution", BILINGUAL_CONDITIONS_DATA[24]);
CONDITION_BY_KEY.set("non_target", BILINGUAL_CONDITIONS_DATA[24]);

// Crop-specific healthy aliases
CONDITION_BY_KEY.set("eggplant_healthy", BILINGUAL_CONDITIONS_DATA[3]);
CONDITION_BY_KEY.set("talong_healthy", BILINGUAL_CONDITIONS_DATA[3]);
CONDITION_BY_KEY.set("okra_healthy", BILINGUAL_CONDITIONS_DATA[11]);
CONDITION_BY_KEY.set("tomato_healthy", BILINGUAL_CONDITIONS_DATA[16]);
CONDITION_BY_KEY.set("kamatis_healthy", BILINGUAL_CONDITIONS_DATA[16]);

// Crop-specific Cercospora aliases
CONDITION_BY_KEY.set("eggplant_cercospora", BILINGUAL_CONDITIONS_DATA[1]);
CONDITION_BY_KEY.set("talong_cercospora", BILINGUAL_CONDITIONS_DATA[1]);
CONDITION_BY_KEY.set("okra_cercospora", BILINGUAL_CONDITIONS_DATA[9]);

/**
 * Retrieve the full bilingual condition record matching a condition name and optional crop.
 */
export function getBilingualConditionRecord(
  condition: string,
  crop?: string
): BilingualConditionRecord | undefined {
  if (!condition) return undefined;

  const condClean = condition.trim();
  const condNorm = normalizeKey(condClean);

  // 1. Try crop-disambiguated lookup if crop is supplied
  if (crop && crop !== "All" && crop !== "Unknown") {
    const cropNorm = crop.trim().toLowerCase();
    const disambiguated = CONDITION_BY_CROP_AND_NAME.get(`${cropNorm}::${condNorm}`);
    if (disambiguated) return disambiguated;

    const prefixed = CONDITION_BY_KEY.get(`${cropNorm}_${condNorm}`);
    if (prefixed) return prefixed;
  }

  // 2. Direct key lookup
  if (CONDITION_BY_KEY.has(condNorm)) {
    return CONDITION_BY_KEY.get(condNorm);
  }

  // 3. Fallback fuzzy search by condition or title substring
  for (const record of BILINGUAL_CONDITIONS_DATA) {
    if (
      record.condition.toLowerCase() === condClean.toLowerCase() ||
      record.condition_en.toLowerCase() === condClean.toLowerCase() ||
      record.condition_fil.toLowerCase() === condClean.toLowerCase() ||
      record.vernacular_name.toLowerCase().includes(condClean.toLowerCase())
    ) {
      if (!crop || crop === "All" || crop === "Unknown" || record.crop.toLowerCase() === crop.toLowerCase()) {
        return record;
      }
    }
  }

  // 4. Default to OOD if non-target / unrecognized
  if (condNorm.includes("ood") || condNorm.includes("out_of_distribution") || condNorm.includes("unrecognized")) {
    return BILINGUAL_CONDITIONS_DATA[24];
  }

  return undefined;
}

/**
 * Get 3-tier Phased IPM Remediation (Cultural, Organic, DA Chemical) in the selected language.
 * Guarantees 100% complete, non-empty directives with discrete actionable tasks.
 * 
 * @param condition Recognized condition name, class ID, or alias
 * @param lang Language preference ("en" | "fil"), defaults to "en"
 * @param crop Optional crop disambiguator ("Tomato" | "Eggplant" | "Okra")
 */
export function getBilingualRemediation(
  condition: string,
  lang: Language | string = "en",
  crop?: string
): RemediationTier {
  const record = getBilingualConditionRecord(condition, crop);
  const isFil = lang === "fil";

  if (record) {
    return isFil ? record.remediation_fil : record.remediation_en;
  }

  // Fallback safe guidance
  if (isFil) {
    return {
      cultural:
        "Suriin ang dahon linggu-linggo; pungusin ang mga apektadong bahagi; panatilihing malinis at may sapat na agwat ang taniman.",
      organic:
        "Mag-spray ng organikong neem oil o pinakuluang katas ng sili at bawang sa madaling-araw; magdilig ng compost tea.",
      chemical:
        "Sumangguni sa rehistradong gabay ng Kagawaran ng Pagsasaka (DA-BPI) bago maglapat ng anumang kemikal.",
    };
  }

  return {
    cultural:
      "Inspect foliage weekly; prune symptomatic tissue; maintain clean field sanitation and proper plant spacing.",
    organic:
      "Apply botanical neem oil (5ml/L) or chili-garlic extract early morning; drench root zones with compost tea.",
    chemical:
      "Consult Philippine DA-BPI registered pesticide label guides before applying chemical interventions.",
  };
}

/**
 * Get rich bilingual diagnostic findings (localized title, vernacular name, botanical taxonomy,
 * clinical description, symptom traits, and remediation directives).
 * 
 * @param condition Recognized condition name, class ID, or alias
 * @param lang Language preference ("en" | "fil"), defaults to "en"
 * @param crop Optional crop disambiguator ("Tomato" | "Eggplant" | "Okra")
 */
export function getBilingualDiagnosticFindings(
  condition: string,
  lang: Language | string = "en",
  crop?: string
): BilingualDiagnosticFindings {
  const record = getBilingualConditionRecord(condition, crop) || BILINGUAL_CONDITIONS_DATA[24];
  const isFil = lang === "fil";

  return {
    condition: record.condition,
    conditionTitle: isFil ? record.condition_fil : record.condition_en,
    vernacularName: record.vernacular_name,
    crop: record.crop,
    cropLocalized: isFil ? record.crop_fil : record.crop,
    scientificName: record.scientific_name,
    clinicalDescription: isFil ? record.clinical_description_fil : record.clinical_description_en,
    symptoms: isFil ? record.symptoms_fil : record.symptoms_en,
    remediation: isFil ? record.remediation_fil : record.remediation_en,
  };
}

/**
 * Returns all 24 registered condition records + OOD recapture.
 */
export function getAllBilingualConditions(): BilingualConditionRecord[] {
  return BILINGUAL_CONDITIONS_DATA;
}
