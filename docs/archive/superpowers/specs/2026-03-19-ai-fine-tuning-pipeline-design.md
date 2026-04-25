# L30 AI Fine-Tuning & Knowledge Pipeline Design

**Date:** 2026-03-19
**Status:** Approved
**Scope:** RAG knowledge pipeline, training data factory, fine-tuning pipeline, starter kit, library onboarding

## Overview

A three-layer system that enables any L30 library installation to:
1. Immediately improve AI answer quality through a populated RAG knowledge base
2. Automatically build fine-tuning datasets from real patron interactions
3. Fine-tune per-persona models via cloud GPU providers when enough data exists

Each library maintains its own models, knowledge base, and training data. A starter kit provides a shared baseline of general library science knowledge.

## Architecture

### Layer 1: Knowledge Pipeline (RAG)

Four data ingestion paths feed a unified knowledge base:

**Manual Entry** -- Staff admin UI for adding Q&A pairs, policy summaries, and service descriptions. Tagged by persona domain (reference, youth, digital, outreach). Supports bulk paste.

**Patron Interaction Capture** -- Automatic logging of every agent conversation with metadata:
- Which persona handled it
- Patron satisfaction signal (positive feedback, follow-up questions, abandonment)
- Whether staff corrected or took over the conversation
- Full message history (anonymized -- see Data Privacy section)

**Document Import** -- Upload PDFs, Word docs, or paste text. Existing document processing service chunks content (~500 words, ~50 word overlap), embeds via nomic-embed-text, stores in pgvector. After chunking, the system also extracts Q&A pairs from the content using the current model.

**Synthetic Generation** -- Background job takes existing documents and knowledge entries, generates candidate Q&A pairs using the current model, queues them for staff review. Fastest way to bootstrap a training dataset. **Guardrail: synthetic examples always land in the Review bucket regardless of quality score, and may not exceed 40% of total approved training data per persona.**

**All paths converge into the `knowledge_entries` table** with fields for: content, source type, persona domain, embedding vector, quality score, review status, version, location scope, and expiration date.

#### Knowledge Base Properties

**Versioning** -- All knowledge entries maintain edit history. Tracks when entries were created, modified, and by whom. Enables knowing what data a model was trained on and rolling back bad edits.

**Conflict Detection** -- Entries with high embedding similarity (>0.92) in the same domain are flagged for manual staff review. This catches likely contradictions (e.g., conflicting hours or policies) without attempting automated resolution. Flagged entries surface in the admin dashboard.

**Freshness/Expiry** -- Entries can have optional expiration dates. Expired entries automatically drop out of RAG results and are excluded from training data exports. Useful for seasonal programs, temporary policies, event schedules.

**Multi-Location Awareness** -- Knowledge entries are scoped to a specific library location or marked as system-wide. A multi-branch library system can have different hours, collections, and staff knowledge per location. RAG queries are location-aware; training data inherits location scope from its source. (Note: "location" refers to physical library branches/sites, distinct from git branches.)

---

### Layer 2: Training Data Factory

**Automatic Formatting** -- Patron interactions and knowledge entries are converted into instruction/response pairs:
```
User: [patron question]
Assistant: [agent response]
```
Multi-turn conversations become multiple training examples. Document-extracted Q&A pairs follow the same format.

**Quality Scoring** -- Each training example receives a composite score (0-100). Default formula (weights configurable per library):
- Patron satisfaction (30%): `(conversations with positive signal) / (total conversations) * 100`
- Staff correction bonus (25%): if staff corrected the answer, the corrected version scores 100; uncorrected good answers score 75; uncorrected abandoned conversations score 0
- Consistency (20%): no contradiction flags = 100; flagged = 0 until resolved
- Freshness (15%): not expired = 100; within 30 days of expiry = 50; expired = 0
- Completeness (10%): both Q and A exceed 20 words = 100; one is short = 50; either is trivial = 0

**Three Buckets:**
- **Approved** (score 80+) -- automatically enters the training pool
- **Review** (score 40-79) -- queued for staff review in admin UI
- **Rejected** (score below 40) -- discarded, staff can override

**Per-Persona Pools** -- Training examples tagged by persona domain. Fine-tuning the youth services model uses only youth-tagged examples. Shared knowledge (hours, locations, general policy) enters all pools.

**Source Diversity Requirement** -- No single source type may exceed 50% of the approved training pool per persona. This prevents model collapse from synthetic-heavy datasets and ensures real patron interaction data is the foundation.

**Staff Dashboard:**
- Total training examples per persona
- Pending review count
- Quality distribution chart
- Source type breakdown (manual/patron/document/synthetic percentages)
- Readiness meter showing progress toward fine-tuning threshold (e.g., "Reference: 847/1,000 examples ready")

**Location Scoping** -- Training data inherits location scope from its source. System-wide fine-tune uses all locations; location-specific model uses only that location's data plus system-wide shared knowledge.

---

### Layer 3: Fine-Tuning Pipeline

#### Readiness Check

Before fine-tuning can be triggered, the system validates:
- Minimum 1,000 approved training examples for the target persona
- No more than 20% of examples flagged with conflicts
- At least 3 different source types represented
- No single source type exceeds 50% of approved pool
- Minimum 5 GB free disk space after projected model size (see Disk Space Management)
- **Expected timeline: most libraries reach readiness after 3-6 months of operation.** New libraries without patron interaction data will need to accumulate real conversations before qualifying -- this is intentional to ensure training quality.

#### Three Modes

**One-Button (default)** -- Staff clicks "Train Model" on the persona page. L30 picks the best provider based on configured preferences, exports the dataset, submits the job, and monitors it through the job state machine (see Error Handling). New model appears in Ollama and persona switches automatically. Staff gets a notification.

**Guided Wizard (advanced)** -- Accessible via "Advanced Training." Steps through:
1. Dataset preview and filtering
2. Base model selection (llama3.2:1b for lightweight, 3b for capable)
3. Provider selection with cost estimates
4. Training parameters (epochs, learning rate, LoRA rank) with sensible defaults and explanations
5. Confirmation screen with estimated cost and time

**Manual Export** -- "Export Training Data" downloads a JSONL file in standard instruction-tuning format. Includes a README with commands for running training via unsloth on their own GPU. After training, upload the GGUF file through "Import Model" page.

#### Provider Integration

L30 stores API keys per provider in library config. Each provider gets an adapter:
- **RunPod** -- serverless GPU, cheapest option (~$2-5 per 3b fine-tune on 1,000 examples)
- **Together AI** -- fine-tuning API, simplest integration (~$5-10 per run)
- **Modal** -- Python-native, good developer experience (~$3-8 per run)
- **Self-hosted** -- library provides their own GPU endpoint

Expected re-training frequency: quarterly, or when significant knowledge changes occur.

#### Training Method

Uses QLoRA (4-bit quantized LoRA) on the base model:
- Most memory-efficient approach
- Works on a single GPU with 8+ GB VRAM
- Produces a small adapter (~100-500MB)
- Merge and quantization happen on the cloud provider before download
- Final GGUF downloaded to local Ollama (expected size: 1.5-2.5GB for 3b model)

#### Model Return Path

1. Cloud provider trains QLoRA adapter
2. Cloud provider merges adapter with base model
3. Cloud provider quantizes to GGUF (Q4_K_M)
4. L30 downloads the GGUF file (~1.5-2.5GB for 3b)
5. L30 creates an Ollama Modelfile and imports the model
6. Previous model version is retained until confirmed working

Total transient disk needed during this process: ~5GB (download + import workspace).

#### Model Lifecycle

- Each fine-tuning run creates a versioned model (e.g., `lsc-reference-v3`)
- **Retention policy: current + one previous version per persona.** Older versions auto-pruned. Libraries can manually keep additional versions if disk allows.
- A/B comparison: staff must evaluate at least 20 side-by-side comparisons per persona before promotion is unlocked
- Rollback: one click to revert a persona to previous model

#### Error Handling & Job State Machine

Fine-tuning jobs follow a state machine:
```
queued -> submitted -> training -> merging -> downloading -> importing -> completed
                         |            |            |
                         v            v            v
                       failed      failed       failed
```

**Failure handling:**
- **Provider API errors**: retry up to 3 times with exponential backoff, then mark failed
- **Job timeout**: 2-hour maximum for 3b model, configurable. Timeout = auto-cancel + mark failed
- **Quota exhaustion**: surface provider error message to staff, suggest trying a different provider
- **Download failure**: retry 3 times, resume partial downloads if supported
- **Import failure**: keep downloaded GGUF for manual import, surface error

**On failure**: staff gets a notification with the error, suggested fix, and option to retry or switch providers. No billing action is taken by L30 (billing disputes are between the library and the provider).

#### Disk Space Management

**Model size estimates:**
- llama3.2:1b Q4_K_M GGUF: ~800MB
- llama3.2:3b Q4_K_M GGUF: ~2GB
- Transient workspace during import: ~3GB

**Retention policy:**
- Current + one previous version per persona (default)
- Auto-prune triggered when free disk drops below 10GB
- Fine-tuning blocked if projected free space after completion would be below 5GB
- Dashboard shows disk usage breakdown by model

---

### Data Privacy & Governance

**Anonymization Pipeline** -- Before patron interactions enter the training data factory:
1. Strip patron names, card numbers, email addresses, phone numbers via regex + NER
2. Replace with generic placeholders ("[PATRON]", "[CARD_NUMBER]", etc.)
3. Remove any personally identifiable information from the Q&A pair
4. Original un-anonymized conversation retained in `agent_conversations` table (subject to retention policy), anonymized version stored in training pool

**Retention Policy:**
- Raw patron conversations: configurable, default 12 months, then auto-purged
- Anonymized training examples: retained indefinitely (no PII)
- Knowledge entries: retained until manually deleted or expired

**Patron Opt-Out:**
- Patrons can request their conversations be excluded from training data
- Opt-out removes their anonymized examples from the training pool
- Does not affect already-trained models (retraining required to fully remove influence)

**Bulk Purge:** Admin can purge all training data from a date range, source type, or patron identifier.

**Staff Authorization:**
- **Admin role**: trigger fine-tuning, rollback models, manage providers, configure retention, bulk purge
- **Staff role**: review/approve training data, run A/B comparisons, add knowledge entries
- Inherits from L30's existing role-based access system

---

### Starter Kit

Ships with every L30 installation:

**Base Knowledge (~500-1,000 entries):**
- Library science fundamentals (Dewey, LC classification, MARC basics)
- Common reference question patterns
- Standard policy templates (borrowing, fines, meeting rooms, computer use)
- Reader's advisory basics (genre definitions, age-level guidance, popular series)
- General library tech (ILS concepts, OPAC, interlibrary loan)

**Base Model** -- Pre-fine-tuned "library-assistant-base" GGUF model built from starter knowledge. Built by the L30 team on external GPU infrastructure, shipped as a static artifact with each L30 release, versioned alongside the release. Every library starts from this instead of raw llama3.2, then diverges as they add their own data.

**Default Personas** -- Four starter personas with system prompts and domain tags pre-configured. Libraries can rename, modify, delete, or add their own.

---

### Library Onboarding

**Self-Service Setup Wizard:**
1. Connect Ollama (auto-detect or manual URL)
2. Import starter kit (base model + knowledge entries)
3. Configure library basics (name, locations, hours, contact info)
4. Customize personas (keep defaults or modify)
5. Choose data capture preferences (auto-capture patron interactions, document import)
6. Optional: bulk import existing documents (policies, handbooks)

**Managed Onboarding (paid service):**
All self-service steps plus:
- Initial document import and knowledge base population
- Custom persona development
- Staff training on admin tools
- First synthetic data generation run
- Follow-up check after 30 days

---

### Testing & Validation

**Pre-Deployment Testing:**
- Automatic test suite: 50 standard library questions scored against expected answers
- Side-by-side comparison UI: staff see same question answered by old vs new model, vote on which is better (minimum 20 comparisons required before promotion)
- Regression check: ensures new model didn't get worse at previously good answers
- Domain-specific tests per persona

**Ongoing Monitoring:**
- Patron satisfaction tracked as: `(conversations with positive signal) / (total conversations) * 100` over a 7-day rolling window
- Answer quality drop detection with alerting
- Knowledge base staleness alerts (training data contradicts current knowledge)
- Monthly "model health" report in admin dashboard

**Automatic Rollback Triggers:**
- Satisfaction score drops more than 20% vs the 30-day baseline within the first 48 hours of a new model
- Staff manually flags more than 5 bad answers in a day
- Manual rollback available anytime via admin

---

## Cost Estimates

| Item | Cost | Frequency |
|------|------|-----------|
| Cloud fine-tune (3b, 1k examples) | $2-10 per run | Quarterly |
| Cloud fine-tune (1b, 1k examples) | $1-5 per run | Quarterly |
| Disk per model version | 1.5-2.5 GB | Per persona per version |
| Embedding storage (pgvector) | ~10-50 MB per 1,000 entries | Grows with knowledge base |
| Ollama inference | CPU only, no cost | Continuous |

## Implementation Priority

1. **Knowledge Pipeline (RAG)** -- immediate quality improvement, no GPU needed
2. **Training Data Factory** -- start accumulating data now
3. **Data Privacy/Anonymization** -- must ship with or before patron data capture
4. **Starter Kit** -- build the base knowledge and model
5. **Fine-Tuning Pipeline** -- build when libraries approach data thresholds
6. **Onboarding Wizard** -- build alongside fine-tuning pipeline
