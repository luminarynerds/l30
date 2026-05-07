# AI Support Ticket -- Data Fields Audit

## Fields Included in Escalated Tickets

All fields persisted to the `agent_support_tickets` table in `submit_ticket()`:

| Field | Source | ticket_generator.py line |
|-------|--------|--------------------------|
| public_id | Generated (L30-XXXX) | :233 |
| library_id | TicketContext | :269 |
| library_name | TicketContext | :270 |
| l30_version | TicketContext | :271 |
| destination | TicketDraft (library_team or l30_support) | :272 |
| category | TicketDraft (validated) | :273 |
| severity | TicketDraft (validated) | :274 |
| summary | TicketDraft (AI-generated) | :275 |
| description | TicketDraft (AI-generated) | :276 |
| attempted_steps | TicketDraft (AI-generated) | :277 |
| referenced_docs | TicketDraft (RAG source paths) | :278 |
| config_excerpts | TicketDraft (library config snippets) | :279 |
| conversation_transcript | Full staff/agent transcript | :280 |
| reporter_name | TicketContext (staff member name) | :281 |
| reporter_email | TicketContext (staff member email) | :282 |
| reporter_role | TicketContext (staff member role) | :283 |
| status | Hardcoded 'open' | :267 |

Additionally, the Claude API call in `generate_draft()` (:155-191) sends these
fields in the prompt to the Anthropic API:

- library_name, library_id, l30_version (ticket_generator.py:95-96)
- escalation_reason (ticket_generator.py:97)
- library_config_snapshot (ticket_generator.py:99-100)
- Full conversation transcript with timestamps (ticket_generator.py:102-103)
- Referenced doc paths (ticket_generator.py:105-108)

Note: reporter_name/email/role are NOT sent in the Claude prompt -- they are
only attached at persistence time.

## PII Scrubbing

AnonymizationService (anonymization_service.py) uses a two-layer approach:

### Layer 1: Regex (always active)
Patterns defined at anonymization_service.py:35-69:

| Pattern | Replacement | What it catches |
|---------|-------------|-----------------|
| _EMAIL_RE | [EMAIL] | Email addresses |
| _CARD_NUMBER_RE | [CARD_NUMBER] | Library cards (LSC-XXXXXX) |
| _EAC_NUMBER_RE | [CARD_NUMBER] | Ebook access cards (EAC-XXXXXXXX) |
| _SSN_RE | [SSN] | Social Security Numbers |
| _PHONE_RE | [PHONE] | Phone numbers |
| _DOB_KEYWORD_RE | [DOB] | Dates of birth (with keyword context) |

### Layer 2: Ollama NER (when Ollama is available)
Uses local LLM to detect unstructured PII (anonymization_service.py:139-175):

| NER Label | Replacement | What it catches |
|-----------|-------------|-----------------|
| person/name/patron | [PATRON] | Names |
| address/location | [ADDRESS] | Street addresses |
| Plus all regex types as fallback | | |

### What gets scrubbed in `submit_ticket()`
ticket_generator.py:237-247:

- Transcript messages: each message's `.content` is passed through `anonymizer.anonymize()` (:241)
- Summary: `draft.summary` is anonymized (:245)
- Description: `draft.description` is anonymized (:246)

### What does NOT get scrubbed

- **reporter_name**: stored raw (ticket_generator.py:281)
- **reporter_email**: stored raw (ticket_generator.py:282)
- **reporter_role**: stored raw (ticket_generator.py:283)
- **attempted_steps**: stored raw (ticket_generator.py:277)
- **config_excerpts**: stored raw (ticket_generator.py:279)
- **library_config_snapshot**: sent raw to the Anthropic API in `generate_draft()` (:99-100)

The reporter_* fields are intentional -- they identify the staff member filing
the ticket, not a patron. However, `attempted_steps` and `config_excerpts` are
AI-generated and could contain patron PII that the model echoed back.

## Verdict

**Partial.** Patron PII in transcript, summary, and description is scrubbed
via the two-layer AnonymizationService before persistence. This covers the
primary risk surface. However:

1. **attempted_steps is not anonymized** (ticket_generator.py:277). This is an
   AI-generated field that could echo patron names, card numbers, or other PII
   from the conversation. It should be passed through `anonymizer.anonymize()`
   the same way summary and description are.

2. **config_excerpts is not anonymized** (ticket_generator.py:279). If library
   config contains patron-specific data (unlikely but possible in custom
   fields), it would pass through unscrubbed.

3. **Ollama dependency for name detection**: Regex alone cannot catch patron
   names. If Ollama is down, names in transcript/summary/description survive
   scrubbing. The code logs a warning (anonymization_service.py:136) but does
   not block ticket creation.

4. **Data sent to Anthropic API**: The full unscrubbed transcript and config
   snapshot are sent to the Anthropic API during draft generation
   (ticket_generator.py:155-191). Anonymization only happens at persistence
   time in `submit_ticket()`, not before the API call. This means patron PII
   in the conversation is sent to Anthropic's API even though it is scrubbed
   from the stored ticket.

### Recommendations

- Pass `attempted_steps` through AnonymizationService before persistence.
- Consider anonymizing the transcript before sending it to the Anthropic API
  in `generate_draft()`, not just at persistence time in `submit_ticket()`.
- Add a health check or circuit breaker: if Ollama NER is unavailable, flag
  the ticket as "regex-only scrubbing" so staff reviewers know name detection
  was degraded.
