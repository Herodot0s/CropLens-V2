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

**Remediation Protocol**:
A structured agronomic advisory providing tiered cultural, organic, and chemical countermeasures tailored to a diagnosed foliar condition on a specific scanned leaf, restating only facts held in the Curated Advisory Corpus.
_Avoid_: Recommendation, cure, treatment guide, AI advice

**Curated Advisory Corpus**:
The authoritative bilingual per-class agronomic fact base (clinical description, symptom traits, permitted remediation and active ingredients) that grounds every generated scan advisory and is never shown to the urban farmer verbatim except as a Standard Advisory.
_Avoid_: Predefined info, static advisories, hard-coded content

**Standard Advisory**:
The ungenerated, class-level advisory drawn directly from the Curated Advisory Corpus and presented in place of a Specimen Advisory when cloud generation is unavailable or the user is not signed in.
_Avoid_: Offline card, fallback text, default info

**Specimen Advisory**:
The immutable, bilingual, scan-specific advisory generated for a single scanned leaf, combining its clinical description, Botanical Physical Symptom Profile, Foliar Severity, Disease Stage, and Remediation Protocol, all grounded in the Curated Advisory Corpus.
_Avoid_: Information card, AI card, insight card, leaf info

**Foliar Severity**:
The estimated percentage of the scanned leaf blade area exhibiting symptoms of the primary confirmed diagnosis.
_Avoid_: Infection level, damage score

**Disease Stage**:
The progression phase (early, mid, late) of the primary confirmed diagnosis as expressed on the scanned leaf.
_Avoid_: Infection phase, severity level

**Diagnostic View**:
An optical, geometric, or multi-scale perspective of an input leaf image evaluated during test-time ensembling to isolate the central leaf blade and minimize orientation, framing, and background artifacts.
_Avoid_: Augmented view, test-time flip, jitter sample

**Cloud Diagnostic Verifier**:
A multimodal vision-language model consulted during online scan evaluation, holding authority to confirm, correct, or reject the local diagnosis when the Confidence-Gated Cascade deems a scan borderline or background-shifted; otherwise its dissent is recorded without overriding.
_Avoid_: Second opinion model, AI checker, cloud fallback LLM

**Confidence-Gated Cascade**:
An execution policy that evaluates calibrated local confidence, top-2 probability margin, and borderline similarity to decide whether the Cloud Diagnostic Verifier may override the local diagnosis, keeping genuinely high-confidence local diagnoses authoritative.
_Avoid_: Hybrid router, fallback logic, dual model switch

**Hierarchical Crop Gating**:
A classification constraint that conditions foliar disease prediction strictly on the urban farmer's selected crop taxonomy after verifying species agreement, preventing cross-species symptom confusion.
_Avoid_: Two-stage model, crop filter, auto-crop guesser

**Crop Mismatch Rejection**:
A taxonomic guardrail that withholds disease diagnosis and alerts the urban farmer when the captured leaf's visual species (e.g., Tomato) conflicts with the user-selected target crop (e.g., Eggplant).
_Avoid_: Wrong crop error, silent crop override, cross-crop fallback

**Urban Farmer**:
The primary campus user role for QCU faculty, students, and urban agriculture handlers who scan crop foliage, view their personal diagnostic scan history, and access remediation protocols.
_Avoid_: Grower, Student user, Operator

**Admin**:
An administrative campus role with elevated access to inspect aggregate diagnostic telemetry, campus-wide disease frequencies, and manage user accounts.
_Avoid_: Superuser, Moderator, Master account

**Diagnostic Scan Record**:
An immutable log of a single leaf diagnostic event capturing the uploaded image reference, timestamp, crop context, primary confirmed diagnosis with confidence score, and remediation protocol.
_Avoid_: Plant log, Crop tracking entry, Advisory ticket

**Primary Confirmed Diagnosis**:
The single authoritative foliar condition identified by the diagnostic engine and presented to the urban farmer, accompanied by calibrated confidence and IPM remediation.
_Avoid_: Multiple predictions, alternative guesses, secondary labels

**Differential Diagnosis Candidates**:
The internal ranked foliar condition hypotheses retained in diagnostic telemetry for administrative audit and model monitoring, while user-facing workflows display the sole Primary Confirmed Diagnosis.
_Avoid_: Client tabs, multiple farmer predictions

**Remediation Tier**:
The three distinct Philippine Integrated Pest Management (IPM) agronomic action categories (Cultural, Organic, Chemical) prescribed for a diagnosed condition.
_Avoid_: Treatment type, advisory level, intervention stage

**Admin Recovery Countermeasure**:
A dedicated administrative credential restoration protocol using the Supabase Service Role key to securely recover or reset the predefined campus administrator account without requiring third-party SMTP email delivery.
_Avoid_: Forgot password email, backdoor, master key

**Diagnostic Prescription Card**:
An exportable, structured summary artifact of a confirmed diagnostic scan record containing leaf imagery, the primary confirmed diagnosis with calibrated confidence, and phased remediation checklists for field agronomic record-keeping.
_Avoid_: Scan receipt, PDF dump, disease certificate

**Foliar Alignment Reticle**:
An interactive visual framing guide rendered over the camera viewfinder that assists the urban farmer in centering and focusing strictly on a single leaf blade before image acquisition.
_Avoid_: Camera box, crosshair, photo frame

**Vernacular Localization**:
A scoped bilingual presentation capability allowing instantaneous toggling between English and Filipino (Tagalog) exclusively across diagnostic findings (Primary Confirmed Diagnosis, botanical physical symptoms) and Philippine Integrated Pest Management (IPM) remediation protocols, while the overarching web application shell defaults strictly to English.
_Avoid_: Full-site translation, Tagalog hack, bilingual patch, untranslated remediation

**Foliar Saliency Map**:
A spatial activation grid (16x16 to 32x32 patch resolution) mapped onto foliar imagery indicating high-weight DINOv3 Vision Transformer attention patches, retained for offline model evaluation rather than client-facing scan views.
_Avoid_: Heatmap filter, attention blur, AI vision glow

**Angular Separation Margin**:
The geodesic distance (Delta theta) on the unit hypersphere between the primary diagnostic embedding and the nearest competing diagnostic class center, quantifying classification certainty in backend telemetry.
_Avoid_: Margin score, distance gap, softmax diff

**Botanical Physical Symptom Profile**:
A structured morphological profile presenting five physical symptom traits (spot diameter, chlorotic halo, concentric rings, sporulation, leaf texture) specific to the primary confirmed diagnosis as observed on the scanned leaf.
_Avoid_: Comparison matrix, symptom table, contrast grid
