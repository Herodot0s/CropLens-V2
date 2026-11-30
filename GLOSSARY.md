# CropLens V2 Domain Glossary

CropLens V2 is a diagnostic vision system for identifying foliar diseases and pest damage in smallholder vegetable crops (Okra, Tomato, Eggplant) in the Philippines.

## Language

**Foliar Condition**:
A distinct pathological disease or pest-induced symptom expressed directly on the leaf blade, petiole, or foliar margin.
_Avoid_: Plant defect, fruit rot, crop symptom

**Foliar Pathology**:
The classification boundary restricting diagnostic visual inspection strictly to vegetative leaf tissue while excluding reproductive fruit and floral organs.
_Avoid_: Whole-plant pathology, agronomic grading

**Pest Damage**:
Visible structural feeding damage, chlorotic stippling, or clustered colonies produced by foliar arthropod pests on the leaf surface.
_Avoid_: Pest infestation, bug damage, insect infection

**Diagnostic Class**:
A mutually exclusive, discrete label representing a specific crop-condition combination within the classification taxonomy.
_Avoid_: Category, disease label, folder tag

**Ground Truth Manifest**:
An authoritative record cataloging unaugmented leaf images, verified crop identities, canonical diagnostic classes, and strict split assignments.
_Avoid_: Image folder, annotation file, dataset split dump

**Leak-Free Partition**:
A dataset partitioning strategy ensuring that no image or transformed derivative of a leaf sample appears in more than one split partition.
_Avoid_: Random split, augmented shuffle

**Model Acceptance Gate**:
A verified statistical performance threshold evaluated across held-out field-grade test imagery required before a model artifact qualifies for deployment.
_Avoid_: Training metric, benchmark score

**Inference Artifact**:
A serialized, compiled computational graph optimized for fast execution without runtime training dependencies.
_Avoid_: Checkpoint, weight dictionary, model dump

**Angular Margin Head**:
A classification metric projection that maps feature embeddings onto a unit hypersphere and enforces an angular separation penalty between diagnostic classes.
_Avoid_: Metric loss, linear layer, softmax layer

**Foliar-Safe Augmentation**:
Image transformations that alter geometry, framing scale, optical sharpness, and light intensity while strictly preserving botanical color integrity and pathology-defining pigment hues.
_Avoid_: Color jitter, mixup, standard augmentation

**Foreground Leaf Isolation**:
The progressive spatial focusing on the central leaf blade across multi-scale perspectives to suppress peripheral farm background clutter during visual inspection.
_Avoid_: Background removal, object detection, leaf segmentation

**Out-of-Distribution Rejection**:
A diagnostic gate that withholds disease classification and prompts the user when an input image does not contain recognizable target crop foliage after local and verifier inspection.
_Avoid_: Fallback error, low confidence, invalid image

**Specimen Integrity Rejection**:
A diagnostic guardrail that withholds disease classification and prompts recapture when the Cloud Diagnostic Verifier detects a composite, multi-species, digitally altered, indirect or synthetic, or optically unusable leaf image.
_Avoid_: Fake photo error, bad image, spam block, generic OOD error

**Remediation Protocol**:
A structured agronomic advisory suggesting tiered cultural, organic, and chemical countermeasures for a diagnosed foliar condition on a specific scanned leaf, grounded in verified Philippine institutional sources with per-directive citations; it recommends actions without guaranteeing a cure and its execution is not tracked.
_Avoid_: Cure, prescription, treatment plan, AI advice, task checklist

**Curated Advisory Corpus**:
The authoritative bilingual per-class Philippine agronomic fact base (clinical description, symptom traits, permitted remediation, FPA active-ingredient allowlist, and Philippine Advisory References) that enforces post-generation chemical allowlist and dose-stripping safety gates on Specimen Advisories and serves as the Standard Advisory source for fallback/guest scan views and the Diagnostic Class Catalog.
_Avoid_: Predefined info, static advisories, hard-coded content, standalone validator

**Advisory Reference**:
A verified source published by a Philippine institution (title, publisher, year, link, kind) attached to a Diagnostic Class in the Curated Advisory Corpus or retrieved from the Philippine Agricultural Document Store; every cited Remediation Protocol directive maps strictly to verified Philippine Advisory References without invented or foreign citations.
_Avoid_: Unverified AI citation, fabricated link, external blog, international extension source

**Philippine Agricultural Document Store**:
The managed full-text library of verified official Philippine agricultural publications (DA agencies, FPA pesticide registry, DOST-PCAARRD, and Philippine state university guides) queried live to retrieve grounded passages and citations for Specimen Advisory Remediation Protocols.
_Avoid_: Open web search, scraped blogs, static record fallback, international PDF library

**Standard Advisory**:
The ungenerated, class-level advisory drawn directly from the Curated Advisory Corpus and presented in the Diagnostic Class Catalog or in place of a Specimen Advisory when cloud generation is unavailable or the user is not signed in.
_Avoid_: Offline card, fallback text, default info

**Diagnostic Class Catalog**:
The public, browseable reference library cataloging all 24 Diagnostic Classes across Okra, Tomato, and Eggplant, pairing each class's Reference Specimen Image with its bilingual Standard Advisory; presented to Urban Farmers in the UI as the Leaf Disease & Pest Guide (labeled "Classes" in the navigation shell).
_Avoid_: Disease wiki, static encyclopedia, plant blog

**Etiology Category**:
One of the four canonical biological origin groupings (`Fungal`, `Bacterial`, `Viral & Pests`, and `Healthy`) used to organize, filter, and semantically color-code the 24 Diagnostic Classes within the Diagnostic Class Catalog.
_Avoid_: Disease type, bug group, tag color

**Reference Specimen Image**:
An unaugmented, field-representative leaf photograph illustrating the canonical foliar morphology of a Diagnostic Class within the Diagnostic Class Catalog.
_Avoid_: Stock photo, AI illustration, training thumbnail

**Specimen Advisory**:
The immutable, bilingual, scan-specific advisory generated for a single scanned leaf, combining its leaf-specific visual assessment (clinical description, Botanical Physical Symptom Profile, Foliar Severity, Disease Stage, lesion distribution, prioritised tier) with a Remediation Protocol grounded via live retrieval against the Philippine Agricultural Document Store and bounded by Curated Advisory Corpus safety rules.
_Avoid_: Information card, AI card, insight card, leaf info

**Foliar Severity**:
The estimated percentage of the scanned leaf blade area exhibiting symptoms of the Primary Diagnosis.
_Avoid_: Infection level, damage score

**Disease Stage**:
The progression phase (early, mid, late) of the Primary Diagnosis as expressed on the scanned leaf.
_Avoid_: Infection phase, severity level

**Diagnostic View**:
An optical, geometric, or multi-scale perspective of an input leaf image evaluated during test-time ensembling to isolate the central leaf blade and minimize orientation, framing, and background artifacts.
_Avoid_: Augmented view, test-time flip, jitter sample

**Cloud Diagnostic Verifier**:
A multimodal vision-language model consulted during online scan evaluation to enforce specimen integrity and species agreement on every scan clearing the local hard out-of-distribution floor, while holding authority to confirm, correct, or reject the local foliar condition only when the Confidence-Gated Cascade deems a scan borderline or background-shifted; otherwise its dissent is recorded without overriding.
_Avoid_: Second opinion model, AI checker, cloud fallback LLM, image validator

**Confidence-Gated Cascade**:
An execution policy where the Cloud Diagnostic Verifier enforces specimen integrity on every scan clearing the local hard out-of-distribution floor, while calibrated local confidence, top-2 probability margin, borderline similarity, and cross-crop conflict govern whether the verifier may override a valid leaf's local disease diagnosis.
_Avoid_: Hybrid router, fallback logic, dual model switch

**Hierarchical Crop Gating**:
A classification constraint that conditions foliar disease prediction strictly on the urban farmer's selected crop taxonomy after verifying species agreement, preventing cross-species symptom confusion.
_Avoid_: Two-stage model, crop filter, auto-crop guesser

**Crop Mismatch Rejection**:
A taxonomic guardrail that withholds disease diagnosis and alerts the urban farmer when the Cloud Diagnostic Verifier confirms that the captured leaf's botanical leaf-blade morphology (e.g., Tomato) conflicts with the user-selected target crop (e.g., Eggplant), while failing open to Hierarchical Crop Gating if cloud verification is unavailable.
_Avoid_: Wrong crop error, silent crop override, cross-crop fallback

**Urban Farmer**:
The primary user role for QCU students, faculty, and partner barangay or community urban agriculture growers who scan crop foliage, view their personal diagnostic scan history, and access remediation protocols.
_Avoid_: Grower, Student user, Operator

**Admin**:
An administrative campus role with elevated access to the Admin Console to monitor Outbreak Signals, audit Diagnostic Scan Records through Admin Reviews, inspect Model Acceptance Gate and cascade telemetry, and manage user account roles and active status.
_Avoid_: Superuser, Moderator, Master account

**Diagnostic Scan Record**:
An immutable log of a single leaf diagnostic event capturing the uploaded image reference, timestamp, crop context, inference latency, Primary Diagnosis with confidence score, differential diagnosis candidates, cascade verification status, and remediation protocol; personal history archiving hides a record from the Urban Farmer's view without deleting it from campus telemetry.
_Avoid_: Plant log, Crop tracking entry, Advisory ticket

**Primary Diagnosis**:
The single most likely foliar condition identified by the diagnostic engine and presented to the urban farmer as a prediction, accompanied by a calibrated confidence band and a suggested Remediation Protocol.
_Avoid_: Confirmed diagnosis, verified diagnosis, multiple predictions, alternative guesses

**Differential Diagnosis Candidates**:
The internal ranked foliar condition hypotheses retained in diagnostic telemetry for administrative audit and model monitoring, while user-facing workflows display the sole Primary Diagnosis.
_Avoid_: Client tabs, multiple farmer predictions

**Remediation Tier**:
The three distinct Philippine Integrated Pest Management (IPM) agronomic action categories (Cultural, Organic, Chemical) prescribed for a diagnosed condition.
_Avoid_: Treatment type, advisory level, intervention stage

**Admin Recovery Countermeasure**:
A dedicated administrative credential restoration protocol using the Supabase Service Role key to securely recover or reset the predefined campus administrator account without requiring third-party SMTP email delivery.
_Avoid_: Forgot password email, backdoor, master key

**Diagnostic Summary Card**:
An exportable, structured summary artifact of a diagnostic scan record containing leaf imagery, the primary diagnosis with calibrated confidence, the suggested Remediation Protocol, and its Advisory References for field agronomic record-keeping.
_Avoid_: Prescription card, scan receipt, PDF dump, disease certificate

**Foliar Alignment Reticle**:
An interactive visual framing guide rendered over the camera viewfinder that assists the urban farmer in centering and focusing strictly on a single leaf blade before image acquisition.
_Avoid_: Camera box, crosshair, photo frame

**Vernacular Localization**:
A scoped bilingual presentation capability (`[EN | FIL]`, defaulting to `EN` and labeled `"Filipino"`) across `/scan` diagnostic outcomes (`Primary Diagnosis`, `Out-of-Distribution Rejection`, `Crop Mismatch Rejection`, `Botanical Physical Symptom Profile`, `Remediation Protocol`, `Advisory References`, and `Diagnostic Summary Card`), the `Diagnostic Class Catalog` (`/classes`), and `Diagnostic Scan Record` history (`/history`), while keeping the overarching navigation shell, Home (`/`), Authentication (`/auth/*`), Profile (`/profile`), `Admin Console` (`/admin/*`), and `/scan` pre-scan intake (`CropSelectorCard`, `ViewfinderConsole`, `/scan` header) strictly in English. Filipino copy uses direct, warm everyday Metro Manila / Quezon City Taglish (`mo`/`ka` register) that describes symptoms plainly without redundant pathology parentheticals, retaining Linnaean Latin binomials in secondary subtitles, exact FPA chemical active-ingredient names, and short local recognition hints only on condition titles where helpful.
_Avoid_: Full-site translation, pre-scan intake translation, archaic or textbook Tagalog, `po` bloat, conyo filler Taglish, redundant English-in-parentheses UI labels, specialist pathology jargon (`pycnidia`, `chlorotic halo`, `water-soaked lesions`), coined Tagalog disease names, untranslated remediation, and cure-implying `"lunas"` outside the explicit non-guarantee disclaimer.

**Foliar Saliency Map**:
A spatial activation grid (16x16 to 32x32 patch resolution) mapped onto foliar imagery indicating high-weight DINOv3 Vision Transformer attention patches, retained for offline model evaluation rather than client-facing scan views.
_Avoid_: Heatmap filter, attention blur, AI vision glow

**Angular Separation Margin**:
The geodesic distance (Delta theta) on the unit hypersphere between the primary diagnostic embedding and the nearest competing diagnostic class center, quantifying classification certainty in backend telemetry.
_Avoid_: Margin score, distance gap, softmax diff

**Botanical Physical Symptom Profile**:
A structured morphological profile presenting five physical symptom traits (spot diameter, chlorotic halo, concentric rings, sporulation, leaf texture) specific to the Primary Diagnosis as observed on the scanned leaf.
_Avoid_: Comparison matrix, symptom table, contrast grid

**Admin Console**:
The multi-route administrative workstation restricted to active Admin accounts for campus pathology surveillance, scan review, model health monitoring, user governance, and audit logging.
_Avoid_: Admin portal, Command center, Master dashboard

**Outbreak Signal**:
An epidemiological alert triggered when a single non-healthy Diagnostic Class is confirmed at or above the confidence floor across multiple campus scans within a rolling multi-day surveillance window.
_Avoid_: Outbreak alert count, All-time disease counter

**Admin Review**:
A non-destructive administrative verdict (`confirmed`, `disputed` with corrected Diagnostic Class, or `unusable_specimen`) attached to a Diagnostic Scan Record to audit model accuracy and curate field-verified ground truth without mutating the original scan.
_Avoid_: Scan edit, Label overwrite

**Admin Action Log**:
An append-only audit trail recording every administrative state change—including Admin Reviews, user role changes, and account suspensions or reactivations—with actor identity, target entity, and timestamp.
_Avoid_: System debug log, Activity feed
