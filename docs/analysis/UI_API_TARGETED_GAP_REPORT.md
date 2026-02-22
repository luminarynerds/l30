# Targeted UI/API Gap Report

Generated from `frontend/reports/ui-api-coverage.json`.

## Executive Summary

- Total uncovered endpoints: **289**
- Likely UI workflow gaps: **139**
- Likely backend-only/integration: **37**
- Needs manual triage: **113**

## Uncovered Endpoints by Domain (Top 20)

| Domain | Uncovered endpoints | Likely UI gaps | Backend-only/integration | Manual triage |
| --- | ---: | ---: | ---: | ---: |
| `staff` | 36 | 36 | 0 | 0 |
| `board` | 35 | 35 | 0 | 0 |
| `legal` | 17 | 0 | 0 | 17 |
| `cannabis` | 16 | 1 | 1 | 14 |
| `indie` | 14 | 1 | 0 | 13 |
| `makerspace` | 14 | 1 | 0 | 13 |
| `outreach` | 14 | 5 | 1 | 8 |
| `strategic` | 14 | 2 | 1 | 11 |
| `acquisition` | 13 | 12 | 1 | 0 |
| `equipment` | 13 | 1 | 4 | 8 |
| `rfid` | 13 | 0 | 3 | 10 |
| `gutenberg` | 11 | 11 | 0 | 0 |
| `state-compliance` | 10 | 0 | 10 | 0 |
| `admin` | 9 | 0 | 4 | 5 |
| `book-drop` | 9 | 9 | 0 | 0 |
| `edi` | 9 | 0 | 9 | 0 |
| `circulation` | 4 | 4 | 0 | 0 |
| `overdrive` | 4 | 4 | 0 | 0 |
| `catalog` | 3 | 3 | 0 | 0 |
| `comic-cataloging` | 3 | 3 | 0 | 0 |

## Priority Domains for UI Follow-up

### `staff` (36 likely UI gaps)
- `/staff/makerspace/certification-types` via `createCertificationType` (`src/api/domains/makerspace/makerspace-api.ts, src/api/domains/makerspace/staff-makerspace-api.ts`)
- `/staff/makerspace/certification-types/${typeId}` via `updateCertificationType` (`src/api/domains/makerspace/staff-makerspace-api.ts`)
- `/staff/makerspace/consumables` via `createConsumable` (`src/api/domains/makerspace/makerspace-api.ts, src/api/domains/makerspace/staff-makerspace-api.ts`)
- `/staff/makerspace/consumables/${consumableId}` via `updateConsumable` (`src/api/domains/makerspace/staff-makerspace-api.ts`)
- `/staff/makerspace/consumables/${consumableId}/adjust-stock` via `adjustConsumableStock` (`src/api/domains/makerspace/makerspace-api.ts, src/api/domains/makerspace/staff-makerspace-api.ts`)
- `/staff/makerspace/incidents/${incidentId}/resolve` via `resolveIncident` (`src/api/domains/makerspace/makerspace-api.ts, src/api/domains/makerspace/staff-makerspace-api.ts`)
- `/staff/makerspace/jobs/${jobId}/review` via `reviewJob` (`src/api/domains/makerspace/makerspace-api.ts, src/api/domains/makerspace/staff-makerspace-api.ts`)
- `/staff/makerspace/jobs/reorder` via `reorderJobQueue, reorderJobs` (`src/api/domains/makerspace/makerspace-api.ts, src/api/domains/makerspace/staff-makerspace-api.ts`)

### `board` (35 likely UI gaps)
- `/board/action-items/${actionItemId}` via `deleteActionItem, updateActionItem` (`src/api/domains/admin/board-api.ts`)
- `/board/action-items/${actionItemId}/status` via `updateActionItemStatus` (`src/api/domains/admin/board-api.ts`)
- `/board/committees/${committeeId}/members/${memberId}` via `updateCommitteeMember` (`src/api/domains/admin/board-committees-api.ts`)
- `/board/committees/${committeeId}/members/${memberId}/remove` via `removeCommitteeMember` (`src/api/domains/admin/board-committees-api.ts`)
- `/board/documents/${documentId}` via `deleteDocument` (`src/api/domains/admin/board-api.ts`)
- `/board/documents/${documentId}/archive` via `archiveDocument` (`src/api/domains/admin/board-api.ts`)
- `/board/documents/${documentId}/publish` via `publishDocument` (`src/api/domains/admin/board-api.ts`)
- `/board/documents/${documentId}/versions/${versionNumber}` via `getDocumentVersion` (`src/api/domains/admin/board-api.ts`)

### `acquisition` (12 likely UI gaps)
- `/acquisition/funds/${fundId}/budget-check${query}` via `checkFundBudget` (`src/api/domains/admin/acquisition-po-api.ts`)
- `/acquisition/isbn-lookup/bulk` via `bulkLookupISBNs` (`src/api/domains/admin/acquisition-api.ts`)
- `/acquisition/purchase-orders/${id}` via `getPurchaseOrder` (`src/api/domains/admin/acquisition-api.ts`)
- `/acquisition/purchase-orders/${poId}` via `getPurchaseOrder, updatePurchaseOrder` (`src/api/domains/admin/acquisition-po-api.ts`)
- `/acquisition/purchase-orders/${poId}/approve` via `approvePurchaseOrder` (`src/api/domains/admin/acquisition-po-api.ts`)
- `/acquisition/purchase-orders/${poId}/budget-validation` via `validatePOBudget` (`src/api/domains/admin/acquisition-po-api.ts`)
- `/acquisition/purchase-orders/${poId}/items` via `addPOItem` (`src/api/domains/admin/acquisition-api.ts, src/api/domains/admin/acquisition-po-api.ts`)
- `/acquisition/purchase-orders/${poId}/items/${itemId}` via `removePOItem, updatePOItem` (`src/api/domains/admin/acquisition-po-api.ts`)

### `gutenberg` (11 likely UI gaps)
- `/gutenberg/books/${bookId}` via `getGutenbergBook` (`src/api/domains/catalog/gutenberg-api.ts`)
- `/gutenberg/books/gutenberg/${gutenbergId}` via `getGutenbergBookByGutenbergId` (`src/api/domains/catalog/gutenberg-api.ts`)
- `/gutenberg/dashboard` via `getPatronDashboard` (`src/api/domains/catalog/gutenberg-api.ts`)
- `/gutenberg/downloads` via `recordDownload` (`src/api/domains/catalog/gutenberg-api.ts`)
- `/gutenberg/downloads${query}` via `getMyDownloads` (`src/api/domains/catalog/gutenberg-api.ts`)
- `/gutenberg/favorites` via `getMyDownloads` (`src/api/domains/catalog/gutenberg-api.ts`)
- `/gutenberg/favorites/${bookId}` via `getMyDownloads` (`src/api/domains/catalog/gutenberg-api.ts`)
- `/gutenberg/favorites${query}` via `getMyDownloads` (`src/api/domains/catalog/gutenberg-api.ts`)

### `book-drop` (9 likely UI gaps)
- `/book-drop/check-in-results/${resultId}/damage-check-required` via `getDamageCheckRequirement` (`src/api/domains/circulation/book-drop-api.ts`)
- `/book-drop/check-in-results/${resultId}/resolve-claims-returned` via `resolveClaimsReturned` (`src/api/domains/circulation/book-drop-api.ts`)
- `/book-drop/process-book-drop` via `processBookDrop` (`src/api/domains/circulation/book-drop-api.ts`)
- `/book-drop/sessions/${sessionId}/batch` via `checkInBatch` (`src/api/domains/circulation/book-drop-api.ts`)
- `/book-drop/sessions/${sessionId}/destination-summary` via `getDestinationSummary` (`src/api/domains/circulation/book-drop-api.ts`)
- `/book-drop/sessions/${sessionId}/summary` via `getSessionSummary` (`src/api/domains/circulation/book-drop-api.ts`)
- `/book-drop/sip2-devices` via `createSIP2Device, listSIP2Devices` (`src/api/domains/circulation/book-drop-api.ts`)
- `/book-drop/sip2-devices/${deviceId}` via `getSIP2Device, updateSIP2Device` (`src/api/domains/circulation/book-drop-api.ts`)

### `outreach` (5 likely UI gaps)
- `/outreach/bulk-checkouts` via `createBulkCheckout` (`src/api/domains/services/outreach-api.ts`)
- `/outreach/bulk-checkouts/${checkoutId}/items` via `addBulkCheckoutItems` (`src/api/domains/services/outreach-api.ts`)
- `/outreach/bulk-checkouts/${checkoutId}/return` via `returnBulkCheckoutItem` (`src/api/domains/services/outreach-api.ts`)
- `/outreach/bulk-checkouts/${checkoutId}/return-all` via `returnAllBulkCheckoutItems` (`src/api/domains/services/outreach-api.ts`)
- `/outreach/institutional-cards/${cardId}/checkout` via `institutionalCheckout` (`src/api/domains/services/outreach-api.ts`)

### `circulation` (4 likely UI gaps)
- `/circulation/checkin` via `checkinItem` (`src/api/domains/circulation/circulation-api.ts`)
- `/circulation/holds/process-expired` via `processExpiredHolds` (`src/api/domains/circulation/circulation-api.ts`)
- `/circulation/jobs/process-expired-holds` via `jobProcessExpiredHolds` (`src/api/domains/circulation/circulation-api.ts`)
- `/circulation/jobs/process-overdue-fines` via `jobProcessOverdueFines` (`src/api/domains/circulation/circulation-api.ts`)

### `overdrive` (4 likely UI gaps)
- `/overdrive/account/checkouts` via `getUnifiedCheckouts` (`src/api/domains/circulation/overdrive-api.ts`)
- `/overdrive/account/holds` via `getUnifiedHolds` (`src/api/domains/circulation/overdrive-api.ts`)
- `/overdrive/account/summary` via `getAccountSummary` (`src/api/domains/circulation/overdrive-api.ts`)
- `/overdrive/holds/${holdId}/suspend` via `suspendOverDriveHold` (`src/api/domains/circulation/overdrive-api.ts`)

### `catalog` (3 likely UI gaps)
- `/catalog/covers/populate${queryString}` via `populateCovers` (`src/api/domains/catalog/catalog-api.ts`)
- `/catalog/covers/stats` via `getCoverStats` (`src/api/domains/catalog/catalog-api.ts`)
- `/catalog/search/advanced` via `searchAdvanced` (`src/api/domains/catalog/catalog-api.ts`)

### `comic-cataloging` (3 likely UI gaps)
- `/comic-cataloging/issues/${issueId}` via `getComicIssue, updateComicIssue` (`src/api/comic-cataloging-api.ts`)
- `/comic-cataloging/issues/${issueId}/advisories` via `createContentAdvisory, listContentAdvisories` (`src/api/comic-cataloging-api.ts`)
- `/comic-cataloging/story-arcs/${arcId}` via `updateStoryArc` (`src/api/comic-cataloging-api.ts`)

## Notes

- Classification is heuristic based on endpoint/function/file naming and should be validated with product/ops owners.
- This report complements static coverage and may miss dynamically constructed calls.

## Follow-up

See the agent execution checklist: [`UI_API_REMEDIATION_AGENT_TODO.md`](./UI_API_REMEDIATION_AGENT_TODO.md).

