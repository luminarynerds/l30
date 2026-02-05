<!--
Title: Staff Training: Event Moderation
Purpose: Event moderation training guide for staff
Owner: Training Team
Last-Reviewed: 2026-02-05
Status: current
Category: training
-->

# Staff Training Guide: Event Review Moderation

**Version**: 1.0
**Last Updated**: 2026-02-01
**For**: Library Staff, Content Moderators, Administrators

---

## Table of Contents

1. [Purpose and Overview](#purpose-and-overview)
2. [System Access](#system-access)
3. [Step-by-Step Instructions](#step-by-step-instructions)
4. [Moderation Guidelines](#moderation-guidelines)
5. [Common Scenarios](#common-scenarios)
6. [Troubleshooting](#troubleshooting)
7. [Best Practices](#best-practices)
8. [Escalation Contacts](#escalation-contacts)

---

## Purpose and Overview

### What is Event Review Moderation?

After patrons attend library events, they can submit reviews with ratings (1-5 stars) and optional comments. To maintain quality and prevent inappropriate content, all reviews require staff moderation before becoming visible to other patrons.

### Why is Moderation Important?

- **Quality Control**: Ensures reviews are constructive and relevant
- **Safety**: Prevents harassment, spam, and inappropriate content
- **Library Reputation**: Maintains professional standards
- **Legal Protection**: Shields library from liability for user-generated content

### Your Role as a Moderator

As a moderator, you will:
- Review pending patron feedback within 24-48 hours
- Approve quality reviews for public display
- Reject off-topic, spam, or low-quality content
- Remove inappropriate or policy-violating content
- Document decisions for audit trail

### Key Statistics

- **Target Response Time**: 24-48 hours for pending reviews
- **Typical Approval Rate**: 70-85%
- **Average Time per Review**: 1-2 minutes
- **Daily Volume**: 10-30 reviews (varies by season)

---

## System Access

### Required Permissions

You need one of the following roles:
- **STAFF** - Can moderate reviews
- **ADMIN** - Can moderate and delete reviews
- **SUPER_ADMIN** - Full access to all moderation features

### Logging In

1. Navigate to the staff portal at `https://library.example.com/staff`
2. Enter your staff email and password
3. Complete 2FA verification if enabled
4. Click "Sign In"

### Accessing the Moderation Queue

**Method 1: Navigation Menu**
1. Click "Events" in the main navigation
2. Select "Review Moderation" from dropdown
3. View the moderation dashboard

**Method 2: Direct URL**
- Go to: `https://library.example.com/staff/moderation/events`

**Method 3: Dashboard Widget**
- From staff dashboard, click "Pending Reviews" widget
- Shows count and quick access button

### First Time Setup

**Browser Requirements**:
- Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- JavaScript enabled
- Cookies enabled for authentication

**Display Settings**:
- Recommended screen resolution: 1280x720 or higher
- Enable notifications for queue alerts (optional)

---

## Step-by-Step Instructions

### Understanding the Moderation Queue

The queue displays all reviews awaiting moderation:

**Queue Columns**:
- **Event Title** - Which event was reviewed
- **Rating** - Star rating (1-5)
- **Comment** - Review text (first 100 characters shown)
- **Submitted By** - Patron email (partially masked)
- **Date** - When review was submitted
- **Age** - How long review has been pending
- **Actions** - Buttons to moderate

**Filtering Options**:
- **Status Filter**: PENDING (default), APPROVED, REJECTED
- **Date Range**: Last 7 days, 30 days, All time
- **Event Filter**: Filter by specific event
- **Search**: Find by patron email or keyword

**Sorting**:
- **Oldest First** (default) - Fair processing order
- **Newest First** - See latest submissions
- **Event Title** - Group by event
- **Rating** - See low ratings first

### Moderating a Review (Basic Flow)

#### Step 1: Read the Review

1. Click on a review row to expand details
2. Read the full comment carefully
3. Check the star rating
4. Note the event and patron information

**What to Check**:
- Is the review about the actual event?
- Is the language appropriate?
- Does it provide constructive feedback?
- Are there any policy violations?

#### Step 2: Choose an Action

You have three options:

**APPROVE** - Review is appropriate and will be displayed publicly
- Use when: Review is constructive, relevant, and appropriate
- Effect: Review becomes visible to all patrons
- Notification: None sent to patron (standard approval)

**REJECT** - Review is not appropriate but not harmful
- Use when: Off-topic, spam, duplicate, or low-quality
- Effect: Hidden from public, patron can still see it in their account
- Notification: None sent to patron
- Reason required: Yes (select from dropdown or enter custom)

**REMOVE** - Review violates policies or contains inappropriate content
- Use when: Harassment, profanity, personal attacks, prohibited content
- Effect: Marked as removed, hidden from everyone including patron
- Notification: Optional (can notify patron of removal)
- Reason required: Yes (detailed explanation)

#### Step 3: Execute the Action

**To Approve**:
1. Click the green "Approve" button
2. Optional: Add moderator notes (internal only)
3. Click "Confirm"
4. Review immediately appears on event page

**To Reject**:
1. Click the yellow "Reject" button
2. Select reason from dropdown:
   - Off-topic
   - Not constructive
   - Duplicate submission
   - Spam
   - Other (specify)
3. Add additional notes if needed
4. Click "Confirm"

**To Remove**:
1. Click the red "Remove" button
2. Select violation type:
   - Profanity/offensive language
   - Personal attack/harassment
   - Private information disclosed
   - Spam/advertising
   - Copyright violation
   - Other policy violation
3. Enter detailed removal reason (required)
4. Choose whether to notify patron
5. Click "Confirm"

#### Step 4: Verify Action

After taking action:
1. Review moves to appropriate status tab (APPROVED, REJECTED, or removed)
2. Queue count updates automatically
3. Action is logged with your username and timestamp
4. Next review automatically loads (if auto-advance enabled)

### Batch Processing Multiple Reviews

For efficiency when processing many reviews from the same event:

1. **Filter by Event**:
   - Use event filter dropdown
   - Select specific event
   - View all reviews for that event

2. **Quick Review**:
   - Read each review
   - Click action button directly from list view
   - No need to expand each review if content is clear

3. **Bulk Actions** (if enabled):
   - Select multiple reviews using checkboxes
   - Choose bulk action from dropdown
   - Apply same action to all selected
   - Note: Requires additional confirmation for safety

### Working with Flagged Reviews

Patrons or staff can flag reviews for attention:

**Flagged Review Indicator**:
- Red flag icon next to review
- "Flagged" badge in review header
- Flag reason shown in details

**Processing Flagged Reviews**:
1. Prioritize flagged reviews (handle first)
2. Read flag reason carefully
3. Evaluate if flag is justified
4. Take appropriate moderation action
5. Flag automatically clears after moderation

### Handling Review Responses

Staff and event organizers can respond to reviews:

**When Reviewing Responses**:
- Responses appear below the original review
- Check that responses are professional
- Remove inappropriate responses (separate action)
- Encourage constructive dialogue

**Moderating Responses**:
1. Click "View Responses" on a review
2. Each response can be moderated separately
3. Use same approval/rejection/removal criteria
4. Response moderation is logged independently

---

## Moderation Guidelines

### Approval Criteria

**APPROVE reviews that**:
- Provide constructive feedback about the event
- Use appropriate, professional language
- Are relevant to the event experience
- Include specific details or examples
- Express opinions (positive or negative) respectfully
- Are written by verified attendees
- Help other patrons make informed decisions

**Examples of Approvable Reviews**:
- "Great presentation on local history. Speaker was engaging and knowledgeable. Would have liked more time for Q&A."
- "Kids really enjoyed the craft activity. Well-organized and good for ages 5-10."
- "Disappointed that the author reading was cancelled at last minute, but library handled it professionally."
- "Excellent book discussion! Facilitator kept conversation on track. Looking forward to next month."

### Rejection Criteria

**REJECT reviews that**:
- Are off-topic or unrelated to the event
- Contain no substantive content ("good" or "bad" only)
- Are duplicate submissions by same patron
- Appear to be spam or automated
- Violate guidelines but not severely enough for removal
- Are test submissions or nonsense text

**Examples of Rejectable Reviews**:
- "Nice" (too short, no detail)
- "The parking situation at the library is terrible" (off-topic)
- Same review submitted 3 times (duplicate)
- "Check out this great deal at [website]" (spam)
- Random text: "asdf jkl;" (nonsense)

### Removal Criteria

**REMOVE reviews that contain**:
- Profanity, vulgarity, or offensive language
- Personal attacks on staff, speakers, or other patrons
- Harassment, threats, or bullying
- Private or confidential information
- Hate speech, discrimination, or bigotry
- Sexual content or inappropriate material
- Spam, advertising, or promotional content
- Copyright violations
- False or misleading information (malicious)

**Examples Requiring Removal**:
- "[Staff name] is incompetent and should be fired" (personal attack)
- "This speaker is a [slur]" (hate speech)
- "My phone number is 555-1234, call me" (private info)
- "Buy V1AGRA at [website]" (spam)
- Profanity-laden rant

### Age-Appropriate Content

**For Children's Events**:
- Higher scrutiny for language and content
- Remove anything not suitable for children
- Consider parent concerns about event content
- Be sensitive to developmental appropriateness

**For Adult Events**:
- Allow more frank discussion
- Still remove profanity and personal attacks
- Professional criticism is acceptable

### Handling Negative Reviews

**Legitimate Criticism**:
- APPROVE negative reviews if constructive
- Library can learn from honest feedback
- Other patrons benefit from balanced perspectives
- Staff can respond to address concerns

**Unconstructive Negativity**:
- REJECT if purely venting without substance
- REJECT if excessively hostile or aggressive
- REMOVE if contains personal attacks

**Example of Approvable Negative Review**:
- "Event started 20 minutes late with no explanation. Content was good but the disorganization was frustrating. Hope future events run on time."

**Example of Rejectable Negative Review**:
- "Worst event ever. Total waste of time. Library can't do anything right."

### Edge Cases and Difficult Decisions

**Sarcasm and Tone**:
- Consider whether sarcasm is good-natured or mean-spirited
- When in doubt, err on side of approval
- Remove only if clearly hostile

**Criticism of Library Policy**:
- APPROVE thoughtful criticism of policies
- REJECT if off-topic rant unrelated to event
- Example: "I wish the library allowed coffee in event rooms" (OK if relevant)

**Political or Controversial Topics**:
- APPROVE diverse viewpoints expressed respectfully
- REMOVE partisan attacks or inflammatory rhetoric
- Library remains neutral on political issues
- Example: Event on climate change may have mixed viewpoints (allow respectful disagreement)

**Mental Health or Crisis Content**:
- If review suggests reviewer is in crisis, escalate to supervisor
- Contact information for resources may be appropriate
- Do not engage as a counselor

---

## Common Scenarios

### Scenario 1: High Volume After Popular Event

**Situation**: Major event just ended, 50+ reviews submitted in 24 hours

**Steps**:
1. Notify supervisor of volume spike
2. Request additional moderators if needed
3. Sort by "Oldest First" to process fairly
4. Use event filter to batch process
5. Set target: Clear within 48 hours
6. Take breaks to maintain quality

**Tips**:
- Don't rush - quality over speed
- Ask for help early if overwhelmed
- Watch for duplicate submissions
- Look for patterns (same complaint repeated)

### Scenario 2: Controversial Review

**Situation**: Review criticizes speaker's controversial opinions, multiple patrons flag it

**Evaluation Checklist**:
- [ ] Does review describe event accurately?
- [ ] Is criticism substantive and specific?
- [ ] Is language respectful (no personal attacks)?
- [ ] Is political/social criticism relevant to event?
- [ ] Would average patron find this helpful?

**Decision Tree**:
- If all checkboxes checked → APPROVE (with supervisor consultation)
- If personal attacks present → REMOVE
- If off-topic political rant → REJECT
- If unclear → Escalate to supervisor

**Example**:
- APPROVE: "I disagree with the speaker's position on [issue], but I appreciated hearing a different perspective. Wish there was more time for debate."
- REMOVE: "This speaker is a [insult] and shouldn't be allowed in the library."

### Scenario 3: Review from Staff Member

**Situation**: Staff member or volunteer attended event and submitted review

**Policy**:
- Staff reviews require disclosure
- Check if reviewer identified themselves
- Higher standards for professionalism
- Avoid conflicts of interest

**Actions**:
- If staff identified: Process normally
- If staff not identified: Reject with note to resubmit with disclosure
- If reviewing own event/department: REJECT (conflict of interest)
- Escalate to supervisor if concerns

### Scenario 4: Personal Information in Review

**Situation**: Reviewer included their phone number, email, or other personal info

**Immediate Actions**:
1. REMOVE review immediately (privacy concern)
2. Select removal reason: "Private information disclosed"
3. Add note: "Personal contact information included"
4. Consider notifying patron (optional): "For your privacy, we removed your review as it contained personal contact information. Please resubmit without this information."

**Follow-up**:
- Document incident
- Consider privacy reminder in confirmation emails
- Report pattern if multiple occurrences

### Scenario 5: Duplicate Submissions

**Situation**: Same patron submitted same review 3 times (may be technical glitch)

**Steps**:
1. Compare all submissions - are they identical?
2. Check submission timestamps
3. Choose one to process (usually first submission)
4. REJECT duplicates with reason: "Duplicate submission"
5. Add note: "Keeping original submission dated [date]"

**Prevention**:
- Report technical issue to IT if pattern detected
- Consider rate limiting on submission form

### Scenario 6: Review in Non-English Language

**Situation**: Review submitted in Spanish, French, or other language

**Policy**:
- Library serves multilingual community
- Reviews in any language are welcome
- Moderator must understand content to approve

**Actions**:
1. Use translation tool (Google Translate, DeepL) to understand content
2. Apply same moderation standards
3. If appropriate, APPROVE in original language
4. If unable to translate or assess: Escalate to bilingual staff or supervisor
5. Document language for analytics

**Note**: Consider adding multilingual moderators for common languages

### Scenario 7: Suspected Fake or Bot Review

**Situation**: Review seems automated, uses generic phrases, doesn't mention event specifics

**Red Flags**:
- Generic text ("great event, very informative")
- Grammatical patterns suggesting automation
- Repeated phrasing across multiple reviews
- Account recently created
- Pattern of similar reviews from multiple accounts

**Actions**:
1. REJECT as spam if clear automation
2. Check other reviews from same account
3. If pattern detected, escalate to IT security
4. Document for abuse prevention
5. Consider IP blocking if coordinated attack

---

## Troubleshooting

### Issue: Cannot Access Moderation Queue

**Symptoms**:
- "Access Denied" error when accessing queue
- Moderation menu option not visible
- 403 Forbidden error

**Possible Causes**:
1. Insufficient role permissions
2. Account deactivated or suspended
3. Session expired
4. Browser cache issue

**Solutions**:
1. **Check your role**: Contact supervisor to verify you have STAFF or ADMIN role
2. **Log out and back in**: Clear session and re-authenticate
3. **Clear browser cache**: Ctrl+Shift+Delete (Chrome/Firefox), clear cookies and cached data
4. **Try different browser**: Rule out browser-specific issues
5. **Contact IT**: If problem persists after above steps

**Escalation**: If none of above work, email: `itsupport@library.example.com` with:
- Your username/email
- Error message screenshot
- Browser and version
- Steps you've already tried

### Issue: Review Not Loading or Stuck

**Symptoms**:
- Click on review, nothing happens
- Review details panel shows loading spinner indefinitely
- "Failed to load review" error

**Solutions**:
1. **Check internet connection**: Verify you're online
2. **Refresh page**: Press F5 or Ctrl+R
3. **Clear filters**: Reset all filters to default
4. **Try different review**: See if issue is specific to one review
5. **Check system status**: Visit `https://library.example.com/status`

**Workaround**:
- Use direct API if trained: `GET /api/v1/events/reviews/{id}`
- Note review ID and process later
- Skip and move to next review

**Escalation**: Email `itsupport@library.example.com` with review ID

### Issue: Action Buttons Not Working

**Symptoms**:
- Click Approve/Reject/Remove, nothing happens
- Button grays out but no confirmation dialog
- Error message: "Action failed"

**Solutions**:
1. **Check for form validation errors**: Ensure required fields are filled
2. **Verify network connectivity**: Check developer console for errors (F12)
3. **Disable browser extensions**: Especially ad blockers or script blockers
4. **Try keyboard shortcuts** (if available): A=Approve, R=Reject
5. **Use alternative method**: Right-click on review for context menu

**If Error Message Appears**:
- "Conflict": Review already moderated by someone else, refresh page
- "Unauthorized": Your session expired, log back in
- "Server error": Temporary backend issue, try again in 1-2 minutes

### Issue: Can't Find Specific Review

**Symptoms**:
- Patron reports submitting review, but you can't find it
- Review disappeared from queue
- Search returns no results

**Steps to Locate**:
1. **Check all status tabs**: May be in APPROVED or REJECTED already
2. **Adjust date filter**: Expand to "All time"
3. **Search by email**: Use patron's exact email address
4. **Check event filter**: Remove event filter to see all events
5. **Search by keyword**: Try text from their review

**Possible Reasons Review Missing**:
- Already moderated by another staff member (check APPROVED/REJECTED tabs)
- Submission failed (patron didn't see confirmation)
- Patron deleted their own review (before moderation)
- Technical issue (rare)

**Resolution**:
- If found in another tab: Inform patron of status
- If truly missing: Ask patron to resubmit
- If pattern detected: Report to IT

### Issue: Disagreement with Another Moderator's Decision

**Situation**: You disagree with how another moderator handled a review

**Protocol**:
1. **Do not override** another moderator's decision without discussion
2. **Review moderation guidelines** together
3. **Discuss with supervisor** if unable to resolve
4. **Document disagreement** for training purposes
5. **Establish consistency** through team discussion

**Escalation Path**:
1. Discuss with colleague who made decision
2. Bring to team lead or supervisor
3. Supervisor makes final call
4. Document outcome for future reference

**Team Learning**:
- Monthly moderation review meetings
- Discuss difficult cases as a team
- Update guidelines based on consensus
- Training for edge cases

---

## Best Practices

### Time Management

**Daily Routine**:
- **Morning** (15-20 min): Check pending queue, process urgent reviews
- **Afternoon** (15-20 min): Process remaining reviews, respond to flags
- **End of day** (5 min): Quick check for any urgent additions

**Efficiency Tips**:
- Process oldest reviews first (fairness)
- Batch process reviews from same event
- Use keyboard shortcuts when available
- Take breaks every 20-30 reviews (prevent fatigue)
- Don't process more than 50 reviews in one session

### Quality Control

**Self-Audit Checklist** (weekly):
- [ ] Review 5 of your recent APPROVED reviews - still appropriate?
- [ ] Review 5 of your recent REJECTED reviews - was rejection fair?
- [ ] Check your approval rate (target: 70-85%)
- [ ] Review flagged or appealed decisions
- [ ] Update personal notes on edge cases

**Consistency**:
- Reference guidelines before each session
- Keep notes on difficult decisions
- Discuss edge cases with team
- Participate in calibration meetings

### Professional Conduct

**Remember**:
- All actions are logged and auditable
- Patron privacy must be protected
- Remain neutral and objective
- Avoid personal bias
- Document decisions clearly
- Treat all reviews fairly

**Do Not**:
- Share patron information outside official channels
- Discuss specific reviews on social media
- Make personal comments about patrons
- Override decisions without proper authority
- Rush through reviews to meet quotas

### Communication

**With Patrons**:
- Professional and courteous
- Clear explanations for removals
- Direct to library policy when appropriate
- Escalate complaints to supervisor

**With Team**:
- Share challenging cases for discussion
- Contribute to guideline improvements
- Mentor new moderators
- Provide constructive feedback

### Continuous Improvement

**Stay Updated**:
- Attend moderation training (quarterly)
- Review policy updates
- Participate in team discussions
- Learn from mistakes

**Feedback Loop**:
- Track your statistics
- Compare with team averages
- Identify areas for improvement
- Seek feedback from supervisor

---

## Escalation Contacts

### Level 1: Peer Support

**When to Use**: Quick questions, technical issues, second opinion

**Contact**: Other moderators on duty
- Check staff directory for current moderators
- Use staff chat channel: `#moderation`
- Phone: Extension 4567 (moderation team)

### Level 2: Team Lead / Supervisor

**When to Use**:
- Policy interpretation needed
- Controversial decisions
- Patron complaints
- Technical issues unresolved at Level 1

**Contact**: Content Moderation Lead
- **Name**: Sarah Johnson
- **Email**: `sjohnson@library.example.com`
- **Phone**: (555) 123-4505
- **Hours**: Monday-Friday, 8am-6pm
- **Response Time**: Within 2 hours during business hours

### Level 3: Department Manager

**When to Use**:
- Escalations from patrons
- Legal concerns
- Policy violations by staff
- Major technical failures
- Resource needs

**Contact**: Digital Services Manager
- **Name**: Michael Chen
- **Email**: `mchen@library.example.com`
- **Phone**: (555) 123-4510
- **Hours**: Monday-Friday, 9am-5pm
- **Response Time**: Same day for urgent issues

### Level 4: Library Administration

**When to Use**:
- Legal threats or actions
- Media inquiries
- Major policy decisions
- Public relations crises

**Contact**: Library Director
- **Name**: Emily Rodriguez
- **Email**: `director@library.example.com`
- **Phone**: (555) 123-4520
- **Assistant**: (555) 123-4521

### Technical Support

**When to Use**:
- System errors
- Access issues
- Bug reports
- Feature requests

**Contact**: IT Help Desk
- **Email**: `itsupport@library.example.com`
- **Phone**: (555) 123-4500
- **Hours**: 24/7
- **Response Time**: Critical issues within 1 hour

### Legal/HR Issues

**When to Use**:
- Threatening reviews
- Harassment concerns
- Legal questions
- Privacy violations

**Contact**: Legal Counsel / HR
- **Legal Email**: `legal@library.example.com`
- **HR Email**: `hr@library.example.com`
- **Phone**: (555) 123-4530 (Legal), (555) 123-4540 (HR)

---

## Quick Reference Card

### Moderation Actions Quick Guide

| Situation | Action | Reason Code |
|-----------|--------|-------------|
| Constructive feedback | APPROVE | - |
| Off-topic | REJECT | Off-topic |
| Too short/vague | REJECT | Not constructive |
| Profanity | REMOVE | Offensive language |
| Personal attack | REMOVE | Harassment |
| Spam | REMOVE | Spam/advertising |
| Private info | REMOVE | Privacy concern |
| Duplicate | REJECT | Duplicate |

### Keyboard Shortcuts

- **A** - Approve selected review
- **R** - Reject selected review
- **X** - Remove selected review
- **N** - Next review
- **P** - Previous review
- **F** - Open filter menu
- **S** - Open search
- **?** - Show keyboard shortcuts

### Key Metrics to Monitor

- **Pending Count**: Keep below 50
- **Average Age**: Keep below 48 hours
- **Your Approval Rate**: Target 70-85%
- **Processing Time**: Average 1-2 minutes per review

---

## Training Completion Checklist

Before moderating independently, ensure you have:

- [ ] Read this training guide completely
- [ ] Reviewed the moderation guidelines section
- [ ] Completed hands-on training session with supervisor
- [ ] Moderated 10 practice reviews with feedback
- [ ] Know how to escalate issues
- [ ] Have access to moderation queue
- [ ] Saved escalation contact information
- [ ] Understand appeal process
- [ ] Know where to find help resources
- [ ] Signed content moderation agreement

**Supervisor Approval**:

- Staff Name: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Supervisor Name: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Date Completed: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Supervisor Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

---

**Document Version**: 1.0
**Effective Date**: 2026-02-01
**Next Review**: 2026-05-01
**Maintained By**: Digital Services Department

For questions about this training guide, contact: `training@library.example.com`
