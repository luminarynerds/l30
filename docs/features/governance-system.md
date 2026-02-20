# Governance System

## Overview

The LSC Governance System provides comprehensive tools for library board management, including member management, meeting scheduling, agenda building, minute taking, voting, and strategic planning. The system supports transparency through public access to board information while providing staff tools for meeting preparation and documentation.

## Key Features

- Board member directory (public)
- Meeting scheduling and management
- Agenda creation and publishing
- Meeting minutes with voting records
- Document management
- Attendance tracking
- Action item tracking
- Strategic planning integration
- Public transparency (meetings, documents, minutes)
- AI-assisted meeting preparation

## User Roles Involved

- **Public**: View board member directory, meeting schedule, approved minutes, public documents
- **Board Member**: View all meetings/documents, participate in votes (future)
- **Staff**: Create meetings, manage agendas, take minutes, prepare board packets
- **Admin**: Manage board members, approve minutes, configure settings

## Database Models

### BoardMember
**Table**: `board_members`

Key fields:
- `id`: Primary key
- `full_name`: Member's full name
- `position`: President, Vice President, Secretary, Treasurer, Trustee
- `email`: Contact email
- `phone`: Contact phone
- `bio`: Member biography (public)
- `photo_url`: Profile photo URL
- `term_start`: Term start date
- `term_end`: Term end date
- `is_current`: Currently serving flag
- `appointed_by`: Who appointed them
- `is_voting_member`: Can vote (vs. ex-officio)

Purpose: Public directory of board members with contact info and bios.

### BoardMeeting
**Table**: `board_meetings`

Key fields:
- `id`: Primary key
- `title`: Meeting title (e.g., "Monthly Board Meeting")
- `meeting_type`: regular, special, emergency, annual, committee
- `scheduled_date`: Meeting date/time
- `location`: Physical location or "Virtual"
- `virtual_link`: Zoom/video link
- `is_public`: Open to public flag
- `is_cancelled`: Cancellation flag
- `agenda_published`: Agenda published flag
- `minutes_approved`: Minutes approved flag
- `created_by_id`: Staff who created
- `created_at`, `updated_at`: Timestamps

Relationships:
- `agenda_items`: One-to-many agenda items
- `attendances`: One-to-many attendance records
- `action_items`: One-to-many action items
- `minutes`: One-to-one minutes record

Meeting types:
- `regular`: Regular monthly/quarterly meeting
- `special`: Special called meeting
- `emergency`: Emergency meeting
- `annual`: Annual meeting
- `committee`: Committee meeting

### AgendaItem
**Table**: `agenda_items`

Key fields:
- `id`: Primary key
- `meeting_id`: Foreign key to meetings (CASCADE on delete)
- `title`: Agenda item title
- `description`: Item description
- `item_type`: discussion, vote, report, presentation, executive_session
- `presenter`: Who presents (name or board member)
- `estimated_minutes`: Estimated time for item
- `sort_order`: Display order on agenda
- `attachments`: JSONB array of attachment URLs

Item types:
- `discussion`: General discussion
- `vote`: Requires a vote
- `report`: Staff/committee report
- `presentation`: Guest presentation
- `executive_session`: Closed session

### BoardMinutes
**Table**: `board_minutes`

Key fields:
- `id`: Primary key
- `meeting_id`: Foreign key to meetings (unique)
- `content`: Minutes content (rich text/markdown)
- `summary`: Executive summary
- `attendees_present`: List of attendees
- `attendees_absent`: List of absent members
- `motions_made`: Summary of motions
- `approved`: Approval flag
- `approved_by_id`: Admin who approved
- `approved_at`: Approval timestamp
- `recorded_by_id`: Staff who recorded
- `created_at`, `updated_at`: Timestamps

Purpose: Official meeting minutes for transparency and legal record.

### MeetingAttendance
**Table**: `meeting_attendance`

Key fields:
- `id`: Primary key
- `meeting_id`: Foreign key to meetings (CASCADE on delete)
- `board_member_id`: Foreign key to board members
- `attendance_status`: present, absent, excused, virtual
- `check_in_time`: When checked in
- `check_out_time`: When left

Unique constraint: `(meeting_id, board_member_id)`

Attendance statuses:
- `present`: Physically present
- `absent`: Did not attend
- `excused`: Excused absence
- `virtual`: Attended remotely

### BoardVote
**Table**: `board_votes`

Key fields:
- `id`: Primary key
- `meeting_id`: Foreign key to meetings
- `agenda_item_id`: Foreign key to agenda items (nullable)
- `motion_text`: Text of the motion
- `motion_by`: Who made the motion
- `seconded_by`: Who seconded
- `vote_type`: voice, roll_call, ballot
- `passed`: Boolean result
- `vote_count_yes`: Yes votes
- `vote_count_no`: No votes
- `vote_count_abstain`: Abstentions
- `notes`: Additional notes
- `created_at`: Timestamp

Relationships:
- `vote_casts`: Individual vote records (for roll call)

Vote types:
- `voice`: Voice vote (no individual records)
- `roll_call`: Individual votes recorded
- `ballot`: Secret ballot (no individual attribution)

### BoardVoteCast
**Table**: `board_vote_casts`

Key fields:
- `id`: Primary key
- `vote_id`: Foreign key to votes (CASCADE on delete)
- `board_member_id`: Foreign key to board members
- `vote`: yes, no, abstain
- `created_at`: Timestamp

Unique constraint: `(vote_id, board_member_id)`

Purpose: Record individual votes for roll call votes.

### MeetingActionItem
**Table**: `meeting_action_items`

Key fields:
- `id`: Primary key
- `meeting_id`: Foreign key to meetings
- `description`: Action item description
- `assigned_to`: Person responsible
- `due_date`: Target completion date
- `status`: pending, in_progress, completed, cancelled
- `completion_notes`: Notes on completion
- `created_at`, `updated_at`: Timestamps

Purpose: Track follow-up actions from meetings.

Action statuses:
- `pending`: Not yet started
- `in_progress`: Work underway
- `completed`: Finished
- `cancelled`: No longer needed

### BoardDocument
**Table**: `board_documents`

Key fields:
- `id`: Primary key
- `title`: Document title
- `description`: Document description
- `document_type`: policy, bylaws, minutes, report, resolution, financial, other
- `file_url`: Document file URL
- `file_size`: File size in bytes
- `upload_date`: Upload timestamp
- `is_public`: Public access flag
- `status`: draft, published, archived
- `published_date`: Publication date
- `meeting_id`: Related meeting (nullable)
- `uploaded_by_id`: Staff who uploaded
- `tags`: JSONB array of tags

Document types:
- `policy`: Board policy
- `bylaws`: Bylaws
- `minutes`: Meeting minutes (PDF)
- `report`: Staff/committee report
- `resolution`: Board resolution
- `financial`: Financial report
- `other`: Other documents

### BoardMeetingBrief
**Table**: `board_meeting_briefs`

Key fields:
- `id`: Primary key
- `meeting_id`: Foreign key to meetings (unique)
- `ai_summary`: AI-generated meeting summary
- `key_topics`: JSONB array of key discussion topics
- `suggested_agenda_items`: JSONB array of suggested items
- `background_research`: JSONB research context
- `generated_at`: Generation timestamp
- `generated_by_id`: Staff who generated

Purpose: AI-assisted meeting preparation for staff.

## API Endpoints

### Public Endpoints (Prefix: `/board`)

#### Get Board Members
```
GET /board/members
Query: current_only (default: true)
```
- Returns public board member directory
- Includes bio, photo, position, term
- Ordered by position, name

#### Get Specific Board Member
```
GET /board/members/{member_id}
```
- Returns single board member details
- Public information only

#### Get Public Meetings
```
GET /board/meetings
Query: upcoming_only, limit
```
- Returns public meeting schedule
- Excludes cancelled meetings
- Ordered by date (desc)

#### Get Meeting Details
```
GET /board/meetings/{meeting_id}
```
- Returns meeting information
- Public meetings only

#### Get Meeting Agenda
```
GET /board/meetings/{meeting_id}/agenda
```
- Returns agenda items ordered by sort_order
- Public if agenda published

#### Get Public Documents
```
GET /board/documents
Query: document_type, limit
```
- Returns published public documents
- Filter by type
- Ordered by published date (desc)

#### Get Approved Minutes
```
GET /board/minutes
Query: limit
```
- Returns approved meeting minutes
- Public access for transparency
- Ordered by approval date (desc)

### Authenticated Endpoints (Staff/Admin)

#### Create Board Member
```
POST /board/members
Body: BoardMemberCreate
```
- Admin only
- Creates new board member record
- Validates term dates

#### Update Board Member
```
PUT /board/members/{member_id}
Body: BoardMemberUpdate
```
- Admin only
- Updates member information
- Can mark as no longer current

#### Create Meeting
```
POST /board/meetings
Body: BoardMeetingCreate
```
- Staff/admin
- Creates new meeting
- Sends calendar invites (future)

#### Update Meeting
```
PUT /board/meetings/{meeting_id}
Body: BoardMeetingUpdate
```
- Staff/admin
- Updates meeting details
- Can cancel meeting

#### Add Agenda Item
```
POST /board/meetings/{meeting_id}/agenda
Body: AgendaItemCreate
```
- Staff/admin
- Adds item to agenda
- Sets sort order

#### Update Agenda Item
```
PUT /board/agenda/{item_id}
Body: AgendaItemUpdate
```
- Staff/admin
- Updates agenda item
- Can reorder items

#### Create Minutes
```
POST /board/meetings/{meeting_id}/minutes
Body: BoardMinutesCreate
```
- Staff
- Records official minutes
- Includes votes, attendees

#### Approve Minutes
```
POST /board/minutes/{minutes_id}/approve
```
- Admin only
- Marks minutes as approved
- Makes public

#### Record Vote
```
POST /board/meetings/{meeting_id}/votes
Body: BoardVoteCreate
```
- Staff during meeting
- Records vote on motion
- Captures individual votes if roll call

#### Record Attendance
```
POST /board/meetings/{meeting_id}/attendance
Body: AttendanceCreate
```
- Staff
- Records who attended
- Supports check-in/check-out

#### Upload Document
```
POST /board/documents
Body: BoardDocumentCreate (multipart/form-data)
```
- Staff/admin
- Uploads board document
- Sets visibility and type

#### Generate Meeting Brief (AI)
```
POST /board/meetings/{meeting_id}/brief/generate
```
- Staff
- Generates AI-assisted meeting prep
- Summarizes context, suggests agenda items
- Uses past minutes and documents

## Business Rules

### Board Member Rules
1. Only one member per position (President, etc.)
2. Term dates must be valid (end >= start)
3. `is_current` flag determines directory visibility
4. Voting member status determines vote eligibility

### Meeting Rules
1. Cancelled meetings hidden from public schedule
2. Agenda must be published before meeting (typically 48 hours)
3. Virtual meetings require virtual_link
4. Minutes not public until approved
5. Attendance recorded only for scheduled meetings

### Agenda Rules
1. Items ordered by sort_order
2. Vote items should have attached resolutions
3. Executive session items not public
4. Estimated minutes help plan meeting length

### Minutes Rules
1. Must include attendees present/absent
2. Must summarize all motions and votes
3. Requires admin approval before public
4. Immutable after approval (legal record)
5. PDF copy archived for compliance

### Voting Rules
1. Roll call votes record individual member votes
2. Voice votes record only totals
3. Ballot votes anonymous (no individual records)
4. Quorum required (not enforced in system)
5. Abstentions don't count toward majority

### Document Rules
1. Public documents visible to all
2. Draft documents visible to staff only
3. Published status required for public access
4. Archived documents maintained for historical record
5. Meeting-related documents linked to meeting

## Workflows

### Meeting Scheduling Workflow
1. Staff creates meeting (date, time, location)
2. Sets meeting type (regular/special)
3. Adds preliminary agenda items
4. Generates AI meeting brief:
   - Reviews past minutes
   - Identifies ongoing action items
   - Suggests agenda items
5. Finalizes agenda
6. Sets `agenda_published` flag
7. Sends invites to board members
8. Meeting appears on public schedule

### Meeting Preparation Workflow (AI-Assisted)
1. Staff opens meeting brief generator
2. System analyzes:
   - Previous meeting minutes
   - Pending action items
   - Recent board documents
   - Strategic goals
3. AI generates:
   - Executive summary of context
   - Key topics to address
   - Suggested agenda items
   - Background research
4. Staff reviews and edits suggestions
5. Adds to formal agenda
6. Publishes agenda 48 hours before meeting

### Meeting Execution Workflow
1. Staff sets up meeting (in-person/virtual)
2. Board members arrive
3. Staff records attendance (check-in)
4. Meeting proceeds through agenda
5. For vote items:
   - Member makes motion
   - Another seconds
   - Discussion
   - Vote taken (voice/roll call/ballot)
   - Staff records results
6. Staff notes action items
7. Meeting adjourns
8. Staff records check-out times

### Minutes Approval Workflow
1. Staff drafts minutes during/after meeting
2. Includes:
   - Attendees
   - Summary of discussions
   - Motions and votes
   - Action items
   - Next meeting date
3. Staff saves draft minutes
4. Admin reviews draft
5. Admin approves minutes
6. Minutes published to public
7. PDF archived

### Document Management Workflow
1. Staff uploads board document
2. Sets document type and visibility
3. If public:
   - Sets status to published
   - Appears in public documents
4. If confidential:
   - Keeps as draft or non-public
   - Visible to staff only
5. Links to meeting if relevant
6. Document searchable by title/tags

### Action Item Tracking Workflow
1. Action item created during meeting
2. Assigned to staff member or committee
3. Due date set
4. Status: pending
5. Assignee updates status to in_progress
6. Work completed
7. Status updated to completed with notes
8. Reported at next board meeting
9. If not completed:
   - Discussed at meeting
   - Extended or cancelled

## Configuration Options

### Meeting Settings
- Quorum requirement (not enforced)
- Default meeting duration
- Agenda publication deadline (e.g., 48 hours)
- Minutes approval deadline

### Document Settings
- Allowed file types
- Maximum file size
- Retention period for archived documents

### Notification Settings
- Email notifications for meeting invites
- Agenda publication notifications
- Minutes approval notifications
- Action item reminders

## Common Use Cases

### Use Case 1: Schedule Regular Board Meeting
**Actor**: Staff
**Precondition**: Monthly board meeting schedule
**Steps**:
1. Create meeting for third Tuesday of month
2. Set location or virtual link
3. Add standard agenda items:
   - Call to order
   - Approve previous minutes
   - Director's report
   - Financial report
   - New business
4. Generate AI brief for context
5. Publish agenda 48 hours before
6. Send invites to board members

### Use Case 2: Record Board Vote
**Actor**: Staff (During Meeting)
**Precondition**: Motion on floor
**Steps**:
1. Member moves to approve new policy
2. Another member seconds
3. Discussion ensues
4. President calls for roll call vote
5. Staff records each member's vote:
   - President: Yes
   - Vice President: Yes
   - Secretary: Yes
   - Treasurer: No
   - Trustee 1: Yes
   - Trustee 2: Abstain
6. Motion passes 4-1 with 1 abstention
7. Vote recorded in system
8. Included in minutes

### Use Case 3: Public Access to Board Information
**Actor**: Community Member
**Precondition**: None (public access)
**Steps**:
1. Visit library website
2. Navigate to "About > Board of Trustees"
3. View board member directory
4. View meeting schedule
5. Download approved minutes from last meeting
6. Download board bylaws
7. See upcoming meeting agenda

### Use Case 4: Track Action Item to Completion
**Actor**: Staff
**Precondition**: Action item from last meeting
**Steps**:
1. Board requests updated technology plan
2. Action item created:
   - Description: "Update 5-year technology plan"
   - Assigned to: Technology Director
   - Due date: Next meeting
   - Status: pending
3. Director begins work (status: in_progress)
4. Director completes plan (status: completed)
5. Notes added: "Plan updated with AI/automation focus"
6. Presented at next board meeting
7. Board approves plan (recorded in vote)

### Use Case 5: Emergency Board Meeting
**Actor**: Admin
**Precondition**: Emergency situation (facility closure)
**Steps**:
1. Create emergency meeting
2. Set meeting type: emergency
3. Set date: tomorrow
4. Add agenda: facility emergency response
5. Add virtual link
6. Notify board members immediately
7. Publish agenda
8. Hold meeting
9. Record vote on emergency response
10. Publish minutes promptly

## Edge Cases and Limitations

### Edge Case 1: Meeting Cancelled After Agenda Published
**Scenario**: Meeting cancelled due to weather
**Handling**: Set `is_cancelled` flag. Meeting remains in database but hidden from public schedule. Agenda preserved for rescheduling.

### Edge Case 2: Vote Tie
**Scenario**: 3-3 vote on motion
**Handling**: System records vote counts. Staff notes tie in minutes. President may break tie per bylaws (manual process).

### Edge Case 3: Member Leaves During Meeting
**Scenario**: Member has emergency, leaves before vote
**Handling**: Record check-out time. Vote reflects reduced quorum. Minutes note departure.

### Edge Case 4: Minutes Approved Then Error Found
**Scenario**: Approved minutes contain error
**Handling**: Cannot edit approved minutes. Board votes to amend/correct at next meeting. Amendment recorded in new minutes.

### Edge Case 5: Confidential Document Accidentally Made Public
**Scenario**: Staff sets wrong visibility on document
**Handling**: Immediately unpublish. Audit who accessed. Notify board. Can't "unring bell" if already downloaded.

### Limitation 1: No Quorum Enforcement
System doesn't prevent votes without quorum. Staff must manually verify quorum.

### Limitation 2: No Electronic Voting
Board members can't vote through system. Votes recorded by staff only.

### Limitation 3: No Version Control for Documents
Document uploads replace, don't version. Keep separate versioning if needed.

### Limitation 4: No Calendar Integration
Meeting invites sent manually. No auto-sync to Google/Outlook calendars.

### Limitation 5: No Offline Access
Minutes and documents require internet access. No offline mobile app.

### Limitation 6: No E-Signature
Approved minutes don't have digital signatures. Printed and signed offline.

## Integration with Strategic Planning

The governance system integrates with strategic planning:

1. **Board Oversight**: Board approves strategic plans
2. **Progress Reports**: Strategic plan progress reported at meetings
3. **Goal Tracking**: Strategic goals added to board agendas
4. **Milestones**: Major milestones celebrated in board meetings
5. **Document Linking**: Strategic plans stored as board documents

## Honest Capacity Features

The governance module now explicitly supports honest planning conversations so leadership can protect staff from overload and communicate realistic commitments.

1. **"We Can't Do Everything" Acknowledgment**
   - Initiatives can include explicit scope boundaries and "not in this cycle" notes.
   - Board packets should surface these limits next to approvals to avoid accidental over-commitment.

2. **Service Level Reality Checks**
   - Each major proposal should document expected service-level impact (maintain, improve, or temporarily reduce).
   - Dashboards should highlight when adopted work exceeds available delivery capacity.

3. **Staffing Impact Visibility**
   - Proposals should include staffing assumptions (new hires, reassignment, overtime risk).
   - Board review should include estimated FTE impact and department-level workload shifts.

4. **Trade-off Discussions**
   - Agenda templates should include a required trade-off section: what quality, speed, or scope changes are being accepted.
   - Meeting minutes should preserve these trade-offs as part of decision rationale.

5. **"What We Stop" to Start Something New**
   - New initiative approvals should require identifying paused, deferred, or cancelled work.
   - Strategic reports should show started-vs-stopped work to reduce invisible scope creep.

6. **Budget Reality Integration**
   - Governance workflows should pair strategic approvals with current budget status and remaining discretionary funds.
   - Proposals should flag unfunded mandates before approval.

7. **Community Expectation Management**
   - Public-facing updates should clearly communicate phased delivery, queueing, and constraints.
   - Public timelines should distinguish aspirational goals from funded, staffed commitments.

8. **Advocacy for Adequate Resources**
   - Board briefing tools should support explicit "resource gap" statements tied to service risk.
   - Leadership can use approved gaps to escalate staffing and funding requests to municipal partners.

9. **Data for Budget Requests**
   - Capacity dashboards should package trend data (wait times, backlog, vacancy impact, service reductions) for budget season.
   - Historical demand-vs-capacity reporting should support evidence-based funding requests.

> **Principle**: Honesty about limits protects staff, improves trust, and leads to more sustainable service delivery.

## Performance Considerations

1. **Public Queries**: Board member and meeting queries optimized for public access
2. **Document Storage**: Files stored externally (S3), only URLs in database
3. **Cascade Deletes**: Meeting deletion cleans up agenda items, attendance
4. **Selective Loading**: Minutes and documents loaded on-demand

## Compliance and Legal Requirements

1. **Open Meeting Laws**: Public meetings comply with state open meeting laws
2. **Record Retention**: Minutes archived per legal requirements
3. **Public Access**: Approved minutes and documents publicly accessible
4. **Executive Sessions**: Confidential discussions not recorded in public minutes

## Related Features

- **Strategic Planning**: Board-level strategic goals and milestones
- **Document Management**: Board policies and documents
- **User Accounts**: Staff and admin access control

## Testing Recommendations

1. **Access Control Tests**: Verify public vs. authenticated endpoints
2. **Approval Workflow Tests**: Ensure minutes not public until approved
3. **Vote Recording Tests**: Verify roll call votes recorded correctly
4. **Cascade Delete Tests**: Verify cleanup when meeting deleted
5. **Visibility Tests**: Ensure draft documents not visible to public
6. **AI Generation Tests**: Verify meeting brief generation
7. **Compliance Tests**: Ensure minutes include required information
