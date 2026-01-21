# Board Management - Code Examples & Use Cases

## Table of Contents
1. [Adding Board Members](#adding-board-members)
2. [Scheduling Meetings](#scheduling-meetings)
3. [Creating and Recording Votes](#creating-and-recording-votes)
4. [Managing Meeting Minutes](#managing-meeting-minutes)
5. [Uploading and Managing Documents](#uploading-and-managing-documents)
6. [Custom Hooks and Utilities](#custom-hooks-and-utilities)

## Adding Board Members

### Use Case 1: Add a New Board Chair

**Frontend Workflow:**
1. Navigate to Board Management > Board Members
2. Click "Add Member" button
3. Fill form with:
   - First Name: Jane
   - Last Name: Smith
   - Email: jane.smith@library.org
   - Phone: (555) 123-4567
   - Role: CHAIR
   - Position: Executive Director
   - Department: Administration
4. Click "Add Member"

**Expected API Flow:**
```typescript
// Frontend sends
POST /api/v1/board/members
{
  "first_name": "Jane",
  "last_name": "Smith",
  "email": "jane.smith@library.org",
  "phone": "(555) 123-4567",
  "role": "CHAIR",
  "position": "Executive Director",
  "department": "Administration"
}

// Backend responds
{
  "id": 1,
  "first_name": "Jane",
  "last_name": "Smith",
  "email": "jane.smith@library.org",
  "phone": "(555) 123-4567",
  "role": "CHAIR",
  "position": "Executive Director",
  "department": "Administration",
  "joined_date": "2026-01-21",
  "is_active": true
}
```

### Use Case 2: Update Member Role

**Frontend Workflow:**
1. Click edit button on a member row
2. Change Role from "MEMBER" to "TREASURER"
3. Click "Update Member"

**Expected API Flow:**
```typescript
// Frontend sends
PUT /api/v1/board/members/5
{
  "role": "TREASURER"
}

// Backend responds with updated member
```

### Use Case 3: Bulk Member Import

**Custom Implementation Example:**
```typescript
// Add to your backend for CSV import
async function importMembersFromCSV(file: File, token: string) {
  const text = await file.text()
  const rows = text.split('\n').slice(1) // Skip header

  for (const row of rows) {
    const [first_name, last_name, email, phone, role, position, department] = row.split(',')

    await api.post('/api/v1/board/members', {
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      email: email.trim(),
      phone: phone?.trim(),
      role: role.trim(),
      position: position?.trim(),
      department: department?.trim()
    })
  }
}
```

## Scheduling Meetings

### Use Case 1: Schedule Regular Board Meeting

**Frontend Workflow:**
1. Navigate to Board Management > Meetings
2. Click "Schedule Meeting"
3. Fill form:
   - Title: "January 2026 Board Meeting"
   - Description: "Regular monthly board meeting"
   - Date: 2026-01-28
   - Start Time: 09:00
   - End Time: 11:00
   - Location: "Board Room A, Building 1"
   - Agenda:
     ```
     1. Call to Order
     2. Approval of Previous Minutes
     3. Treasurer's Report
     4. Committee Reports
     5. New Business
     6. Adjournment
     ```
4. Click "Schedule Meeting"

**Expected Response:**
```json
{
  "id": 1,
  "title": "January 2026 Board Meeting",
  "description": "Regular monthly board meeting",
  "scheduled_date": "2026-01-28",
  "start_time": "09:00",
  "end_time": "11:00",
  "location": "Board Room A, Building 1",
  "agenda": "1. Call to Order\n2. Approval of Previous Minutes\n3. Treasurer's Report\n4. Committee Reports\n5. New Business\n6. Adjournment",
  "attendees": 0,
  "status": "SCHEDULED",
  "meeting_minutes_id": null
}
```

### Use Case 2: Update Meeting Status After Completion

**Frontend Workflow:**
1. Click "Details" on a meeting
2. Click "Edit"
3. Change Status to "COMPLETED"
4. Update attendee count
5. Click "Update Meeting"

**Expected API Flow:**
```typescript
// Frontend sends
PUT /api/v1/board/meetings/1
{
  "status": "COMPLETED",
  "attendees": 8
}
```

### Use Case 3: Get Upcoming Meetings (Backend Helper)

**Backend Implementation Example:**
```python
@app.route('/api/v1/board/meetings/upcoming', methods=['GET'])
def get_upcoming_meetings():
    """Fetch meetings scheduled for the next 30 days"""
    today = datetime.now().date()
    thirty_days_later = today + timedelta(days=30)

    meetings = BoardMeeting.query.filter(
        BoardMeeting.scheduled_date.between(today, thirty_days_later),
        BoardMeeting.status.in_(['SCHEDULED', 'IN_PROGRESS'])
    ).order_by(BoardMeeting.scheduled_date).all()

    return jsonify([meeting.to_dict() for meeting in meetings])
```

## Creating and Recording Votes

### Use Case 1: Create Vote on Budget Approval

**Frontend Workflow:**
1. Navigate to Board Management > Voting
2. Click "Create Vote"
3. Fill form:
   - Title: "Approve 2026 Operating Budget"
   - Description: "Board vote on the proposed 2026 operating budget of $5.2M"
   - Status: "Open for Voting"
   - Due Date: 2026-02-10
4. Click "Create Vote"

**Expected Response:**
```json
{
  "id": 1,
  "title": "Approve 2026 Operating Budget",
  "description": "Board vote on the proposed 2026 operating budget of $5.2M",
  "status": "OPEN",
  "created_date": "2026-01-21",
  "due_date": "2026-02-10",
  "votes_for": 0,
  "votes_against": 0,
  "votes_abstain": 0,
  "user_vote": null
}
```

### Use Case 2: Record Individual Vote

**Frontend Workflow:**
1. View vote item with status "OPEN"
2. See three buttons: "Vote For", "Vote Against", "Abstain"
3. Click "Vote For"
4. Vote is immediately recorded and buttons disabled
5. See message: "You voted: FOR"

**Expected API Flow:**
```typescript
// Frontend sends
POST /api/v1/board/votes/1/record
{
  "vote_type": "FOR"
}

// Response updates vote counts
{
  "votes_for": 6,
  "votes_against": 1,
  "votes_abstain": 1,
  "user_vote": "FOR"
}
```

### Use Case 3: View Vote Results

**Frontend Display Example:**
```
Vote Item: "Approve 2026 Operating Budget"
Status: CLOSED - Motion Passed

For (6)          [████████████████████░░░░░░░░] 75%
Against (1)      [████░░░░░░░░░░░░░░░░░░░░░░░░░] 12.5%
Abstain (1)      [████░░░░░░░░░░░░░░░░░░░░░░░░░] 12.5%

Total Votes: 8
```

### Use Case 4: Close Vote and Calculate Results (Backend)

**Backend Implementation Example:**
```python
@app.route('/api/v1/board/votes/<int:vote_id>/close', methods=['POST'])
def close_vote(vote_id):
    """Close a vote and calculate results"""
    vote = BoardVote.query.get(vote_id)
    vote.status = 'CLOSED'

    results = db.session.query(
        VoteRecord.vote_type,
        func.count(VoteRecord.id).label('count')
    ).filter(VoteRecord.vote_id == vote_id).group_by(VoteRecord.vote_type).all()

    vote_counts = {r[0]: r[1] for r in results}
    vote.votes_for = vote_counts.get('FOR', 0)
    vote.votes_against = vote_counts.get('AGAINST', 0)
    vote.votes_abstain = vote_counts.get('ABSTAIN', 0)

    db.session.commit()
    return jsonify(vote.to_dict())
```

## Managing Meeting Minutes

### Use Case 1: Create Minutes from Meeting

**Frontend Workflow:**
1. Navigate to Board Management > Minutes
2. Click "Create Minutes"
3. Fill form:
   - Title: "January 28, 2026 Board Meeting Minutes"
   - Attendees: "8 board members"
   - Minutes Content:
     ```
     Meeting called to order at 9:00 AM by Jane Smith, Chair.

     APPROVAL OF PREVIOUS MINUTES:
     Minutes from December 2025 meeting approved as distributed.

     TREASURER'S REPORT:
     John Doe presented Q4 2025 financial report. Revenue exceeded
     projections by 5%. Capital expenditures on track.

     COMMITTEE REPORTS:
     - Finance Committee: Budget approved for submission
     - Policy Committee: Updates to attendance policy discussed

     NEW BUSINESS:
     Board approved new strategic initiative to expand digital services.

     ADJOURNMENT:
     Meeting adjourned at 11:00 AM.
     ```
   - Action Items:
     ```
     1. Jane Smith - Submit annual report to state - Due: 2026-02-15
     2. John Doe - Distribute quarterly financial forecast - Due: 2026-02-01
     3. Policy Committee - Finalize attendance policy revisions - Due: 2026-02-28
     ```
4. Click "Create Minutes"

**Status: DRAFT (Can still edit)**

### Use Case 2: Publish Minutes

**Frontend Workflow:**
1. Find minutes in DRAFT status
2. Click "Publish" button
3. Confirm dialog appears
4. Click "Publish"
5. Status changes to "PUBLISHED"
6. Minutes can no longer be edited

**Expected API Flow:**
```typescript
// Frontend sends
POST /api/v1/board/minutes/1/publish
{}

// Response
{
  "status": "PUBLISHED",
  "success": true
}
```

### Use Case 3: Download Minutes as Text

**Frontend Action:**
1. Click "View" on any minutes
2. Modal shows full content
3. Click "Download" button
4. File saves as "January_28_2026_Board_Meeting_Minutes.txt"

**File Contents Example:**
```
January 28, 2026 Board Meeting Minutes
Meeting Date: January 28, 2026
Status: PUBLISHED
Attendees: 8 board members

MEETING MINUTES
===============
Meeting called to order at 9:00 AM by Jane Smith, Chair.
[Full minutes content...]

ACTION ITEMS
============
1. Jane Smith - Submit annual report to state - Due: 2026-02-15
2. John Doe - Distribute quarterly financial forecast - Due: 2026-02-01
3. Policy Committee - Finalize attendance policy revisions - Due: 2026-02-28

Generated on: January 21, 2026
```

### Use Case 4: Print Minutes

**Frontend Action:**
1. Click "View" on minutes
2. Click "Print" button
3. System print dialog appears
4. User selects printer and options
5. Minutes print formatted nicely

## Uploading and Managing Documents

### Use Case 1: Upload Multiple Documents

**Frontend Workflow:**
1. Navigate to Board Management > Documents
2. Click file input
3. Select multiple files:
   - Board_Policies_2026.pdf (850 KB)
   - Strategic_Plan_2026-2030.docx (2.1 MB)
   - Financial_Report_Q4_2025.xlsx (450 KB)
4. Click "Upload"
5. Toast: "3 document(s) uploaded successfully"

**Expected API Flow:**
```typescript
// Frontend sends (multipart/form-data)
POST /api/v1/board/documents/upload
Files: [file1, file2, file3]

// Response
{
  "success": true,
  "count": 3,
  "documents": [
    {
      "id": 1,
      "filename": "Board_Policies_2026.pdf",
      "file_size": 850000,
      "category": "Board Policies",
      "uploaded_date": "2026-01-21"
    },
    // ... more documents
  ]
}
```

### Use Case 2: Search and Filter Documents

**Frontend Workflow:**
1. Navigate to Documents section
2. Type "policy" in search box
3. Select "Board Policies" from category dropdown
4. Results show only documents matching:
   - Filename or description contains "policy"
   - Category is "Board Policies"
   - Status is "Active" (not archived)

### Use Case 3: Download Document

**Frontend Action:**
1. Find document in list
2. Click download icon
3. Browser downloads file with original filename
4. Toast confirms: "Document downloaded"

**Expected API Flow:**
```typescript
// Frontend sends
GET /api/v1/board/documents/1/download

// Backend responds with file
// Content-Disposition: attachment; filename="Board_Policies_2026.pdf"
```

### Use Case 4: Archive Old Documents

**Backend Implementation:**
```python
@app.route('/api/v1/board/documents/<int:doc_id>/archive', methods=['POST'])
def archive_document(doc_id):
    """Archive a document"""
    doc = BoardDocument.query.get(doc_id)
    doc.is_archived = True
    db.session.commit()
    return jsonify({'success': True})
```

## Custom Hooks and Utilities

### Use Case 1: Custom Hook for Board Data

**Custom React Hook Example:**
```typescript
// src/hooks/useBoardData.ts
import { useCallback, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'

export function useBoardData(type: 'members' | 'meetings' | 'votes' | 'minutes') {
  const { token } = useAuth()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (!token) return
    try {
      setLoading(true)
      const response = await api.get(`/api/v1/board/${type}`)
      setData(Array.isArray(response) ? response : response[type] || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching data')
    } finally {
      setLoading(false)
    }
  }, [token, type])

  return { data, loading, error, fetch }
}

// Usage
function MyComponent() {
  const { data: members, loading, fetch } = useBoardData('members')

  useEffect(() => {
    fetch()
  }, [])

  return <div>{members.map(m => <div key={m.id}>{m.first_name}</div>)}</div>
}
```

### Use Case 2: Vote Analytics Utility

**Utility Function Example:**
```typescript
// src/utils/voteAnalytics.ts
interface VoteItem {
  votes_for: number
  votes_against: number
  votes_abstain: number
}

export function calculateVoteResults(vote: VoteItem) {
  const total = vote.votes_for + vote.votes_against + vote.votes_abstain

  return {
    total,
    forPercent: total > 0 ? (vote.votes_for / total) * 100 : 0,
    againstPercent: total > 0 ? (vote.votes_against / total) * 100 : 0,
    abstainPercent: total > 0 ? (vote.votes_abstain / total) * 100 : 0,
    passed: vote.votes_for > vote.votes_against,
    quorumMet: total >= Math.ceil(8 / 2), // Assuming 8 board members
  }
}

// Usage
const results = calculateVoteResults(vote)
console.log(`Motion ${results.passed ? 'passed' : 'failed'} with ${results.forPercent.toFixed(1)}% approval`)
```

### Use Case 3: Document Management Utility

**Utility Function Example:**
```typescript
// src/utils/documentUtils.ts
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

export function getFileIcon(filename: string) {
  const ext = filename.split('.').pop()?.toLowerCase()
  const iconMap: Record<string, string> = {
    pdf: '📄',
    doc: '📝',
    docx: '📝',
    xls: '📊',
    xlsx: '📊',
    ppt: '🎞️',
    pptx: '🎞️',
    txt: '📄',
  }
  return iconMap[ext || ''] || '📎'
}

export function canDownloadDocument(doc: any): boolean {
  // Add business logic like expiration dates, access levels, etc.
  return !doc.is_archived && doc.file_size > 0
}

// Usage
const size = formatFileSize(document.file_size) // "2.5 MB"
const icon = getFileIcon(document.filename) // "📊"
```

## Testing Examples

### Integration Test: Create and Vote on Motion

```typescript
// Example test using Cypress or Vitest
describe('Board Management Voting', () => {
  it('should create a vote and record votes', () => {
    // Setup
    cy.login('admin@example.com', 'password')
    cy.visit('/admin/board')

    // Navigate to voting
    cy.contains('Voting').click()
    cy.contains('Create Vote').click()

    // Fill form
    cy.get('input[name="title"]').type('Approve Annual Budget')
    cy.get('textarea[name="description"]').type('2026 Operating Budget')
    cy.get('select[name="status"]').select('OPEN')
    cy.get('input[name="due_date"]').type('2026-02-10')
    cy.contains('button', 'Create Vote').click()

    // Verify vote created
    cy.contains('Approve Annual Budget').should('be.visible')

    // Record vote
    cy.contains('button', 'Vote For').click()
    cy.contains('You voted: FOR').should('be.visible')

    // Verify UI updated
    cy.contains('For (1)').should('be.visible')
  })
})
```

## Performance Optimization Examples

### Memoized Component Example

```typescript
import { memo } from 'react'

const BoardMemberRow = memo(({ member, onEdit, onDelete }: Props) => {
  return (
    <tr>
      <td>{member.first_name} {member.last_name}</td>
      <td>{member.role}</td>
      <td>
        <button onClick={() => onEdit(member)}>Edit</button>
        <button onClick={() => onDelete(member.id)}>Delete</button>
      </td>
    </tr>
  )
})

export default BoardMemberRow
```

### Debounced Search Example

```typescript
import { useMemo, useCallback } from 'react'

function DocumentsSection() {
  const [search, setSearch] = useState('')
  const [filteredDocs, setFilteredDocs] = useState<BoardDocument[]>([])

  const debouncedSearch = useMemo(
    () => debounce((query: string) => {
      setFilteredDocs(
        documents.filter(doc =>
          doc.filename.toLowerCase().includes(query.toLowerCase())
        )
      )
    }, 300),
    [documents]
  )

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    debouncedSearch(e.target.value)
  }, [debouncedSearch])

  return <input onChange={handleSearch} placeholder="Search documents..." />
}
```
