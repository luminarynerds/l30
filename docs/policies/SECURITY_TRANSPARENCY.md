# LSC Security and Monitoring Transparency

**Effective Date:** February 1, 2026
**Last Updated:** March 2026
**Status:** Active

---

## 1. Core Principle: Transparency Over Surveillance

LSC is committed to security and patron safety while explicitly rejecting the "surveillance state" model that records everything and assumes guilt.

**Our commitment**:
- **Security is transparent**: Patrons know what monitoring exists
- **Monitoring is limited**: Only what's necessary for security
- **Data is protected**: Strong privacy controls on what we do collect
- **Accountability is clear**: Oversight of security practices
- **Patrons have access**: They can see their own data

This policy describes exactly what LSC monitors, why, how long we keep it, who can access it, and what we explicitly do NOT monitor.

---

## 2. Physical Security Systems (Announced)

### Security Cameras

**Locations with Cameras**:
- Main facility entrances (all entries/exits)
- Restrooms (EXTERNAL ONLY-camera films hallway entrance, not inside)
- Common/public areas (circulation desk, computer area, study areas)
- Parking areas (if LSC-managed)

**Locations WITHOUT Cameras**:
- Any enclosed private spaces (bathrooms, changing rooms, offices, etc.)
- Inside patron private spaces
- Meeting rooms (not recorded unless patron requests recording)
- Staff-only areas (for staff privacy)

**Signage**:
- Clear signs at all camera locations: "Video surveillance in operation"
- No hidden cameras
- Camera locations posted at entry and on website

### Camera Footage Retention

**Retention Period**: 30 days

**Why 30 days?**
- Sufficient time to investigate incidents (most incidents reported within 7 days)
- Longer retention significantly increases privacy invasion risk
- Balances security with privacy

**Access to Footage**:
- **Library staff**: Only with director approval and documented reason (investigating specific incident)
- **Police**: Only with warrant or court order
- **Patron**: Can request their own footage (if identifiable in footage)
- **Audit trail**: Every access to footage logged with name, date, time, reason

**Deletion Process**:
- Automatic deletion after 30 days
- No manual review required (unless incident under investigation)
- Cannot be "kept just in case"

### What Cameras Are NOT

- **Not for behavioral tracking**: We don't analyze patron movement patterns
- **Not for facial recognition**: Prohibited for general surveillance
- **Not for targeting**: Never used to single out individuals based on appearance
- **Not for entry control**: Used only for post-incident investigation

---

## 3. Application Monitoring and Error Tracking (Announced)

### Error Monitoring (Sentry)

LSC uses Sentry, an error monitoring service, to detect and fix software bugs in our online catalog and patron portal.

**What Sentry collects**:
- Application error messages and stack traces (technical debugging data)
- Browser type, operating system, and screen resolution
- URL where the error occurred
- Timestamp of the error

**What Sentry does NOT collect**:
- Patron names, email addresses, or account information
- Reading history, search queries, or checkout data
- Passwords or payment information
- Any personally identifiable information (PII is scrubbed before transmission)

**Data handling**:
- Error data is transmitted over encrypted connections (HTTPS/TLS)
- Sentry is a third-party service; LSC's Sentry project is access-controlled to authorized IT staff only
- Error data is retained for 90 days, then automatically deleted
- Sentry's privacy policy: https://sentry.io/privacy/

### Performance Monitoring (OpenTelemetry)

LSC uses OpenTelemetry, an open-source observability framework, to monitor application performance and reliability.

**What OpenTelemetry collects**:
- API response times and latency metrics
- Database query performance (query duration, not query content)
- HTTP request metadata (method, status code, endpoint path)
- Service health metrics (uptime, error rates)

**What OpenTelemetry does NOT collect**:
- Request or response bodies (no patron data captured)
- Authentication tokens or session data
- Patron-identifiable information
- Reading history, search terms, or personal preferences

**Data handling**:
- Telemetry data is processed internally and not shared with third parties
- Retained for 30 days for performance analysis, then automatically deleted
- Access restricted to IT staff for system administration purposes

---

## 4. Digital/System Monitoring (Announced)

### Computer Session Logs

**What is recorded**:
- Which computer terminal was used
- When it was logged in/out (start and end time)
- How long session lasted
- **Nothing else**: NOT what sites visited, NOT what documents viewed, NOT what was searched

**Why**:
- Facility management (usage patterns to inform hours/availability)
- IT security (identify unusual activity, failed logins)
- Can help locate lost items (patron may remember which computer they used)

**NOT recorded**:
- Websites visited (browser history not captured)
- Search queries (what patron looked for)
- Documents downloaded or viewed
- Personal communications or messages
- Patron names (sessions are anonymous by default)

**Access**:
- IT staff only (for system management)
- Director (for facility usage analysis-anonymized)
- **NOT accessible** to circulation/public staff

**Retention**: 90 days (IT needs for security purposes)

### Library Catalog and Account Access

**What is logged**:
- Patron login to account (timestamp only)
- Searches performed (title/author/keyword searched for)
- Items checked out, renewed, placed on hold

**What is NOT logged**:
- Details of items viewed but not checked out
- Reading history of what patron viewed but didn't interact with
- Time spent on specific items

**Why**:
- Account security (detect unauthorized access)
- Collection development (understand what patrons need)
- Service improvement

**Privacy Controls**:
- Patron can opt out of reading history tracking
- Default: Disabled (reads history not tracked)
- If opted in: Patron can delete reading history anytime
- Reading history not shared with staff
- Patron can request anonymization

**Access**:
- Patron: Can see and delete their own history anytime
- Staff: Cannot access patron reading history (unless patron grants permission)
- Administrators: Can view anonymized patterns (not linked to individuals)

---

## 5. Physical Access and Entry Logs

### Door Access/Swipe Logs

**What is recorded**:
- Library card swipe at entrance (time only)
- Which entry point (if multiple)
- No patron name stored with swipe
- Anonymized for aggregate analysis

**Why**:
- Emergency accountability (do we know who was in building)
- Facility usage data (how many visits, peak times)
- Helps ensure everyone can exit in emergency

**NOT recorded**:
- Where patron goes within facility
- How long they stay
- What areas they visit
- Departure time (only entry time)

**Access**:
- Director: For facility management and emergency procedures
- Administrators: For usage statistics
- Emergency responders: In case of emergency
- **NOT accessible** to staff for tracking patrons

**Retention**: 90 days (emergency procedures and facility management)

---

## 6. Communication Monitoring (Very Limited)

### Email and Chat: General Policy

**LSC does not monitor patron-to-patron communication** (email, chat, messages) except:

1. **Reported abuse**: If patron reports another patron for harassment, email may be reviewed to verify claim
2. **Illegal activity**: If law enforcement requests communication records with warrant
3. **System security**: Automatic spam/phishing filtering (not manual review)

**Access**:
- Patron: Can request copy of their messages
- Law enforcement: Only with warrant
- Email system: Automatic filtering only (spam, phishing)
- **Never** reviewed by staff for general purposes

### Staff Email

**Staff email is NOT private**:
- May be monitored for security, legal compliance, and investigation of complaints
- Patron notice: LSC website states staff email is not private

### Chat Systems

**If LSC provides patron chat service** (reference librarian chat, etc.):
- Chats are logged for service quality and training purposes
- Patron informed at start of chat: "This chat may be recorded"
- Chats retained for 1 year
- Access limited to library staff and supervisors

---

## 7. Behavior Observation and "Monitoring"

### Observation Without Recording

**Staff can observe**:
- Observable behavior in public spaces
- Safety-related situations that need de-escalation
- Patron using library services

**BUT staff cannot**:
- Create detailed behavior logs of patrons
- Document patron "mood" or behavior without incident
- Track patron presence patterns ("they're always here at 2pm")
- Make judgments about patron motivation

**Exception**: If incident occurs, behavior is documented only as it relates to incident (see SAFETY_INCIDENT_MANAGEMENT.md)

### Explicit Bans on Targeted Observation

LSC explicitly does NOT:
- Single out patrons for observation based on appearance
- Monitor patrons more closely based on race, gender, age, disability, housing status, etc.
- Create "watch lists" of patrons (except formal bans)
- Track patron location within facility
- Document patron social patterns (who they talk to, sit near)

---

## 8. Data Retention: Quick Reference

| Data Type | Collected | Retention | After Expiry |
|---|---|---|---|
| **Security Camera Footage** | Announced | 30 days | Auto-delete |
| **Computer Session Logs** | Announced | 90 days | Auto-delete |
| **Door Swipe Logs** | Announced | 90 days | Auto-delete |
| **Patron Account Logs** | Announced (Privacy Policy) | Indefinite* | Deletable by patron |
| **Incident Records** | Announced (Safety Policy) | 1-5 years | See retention schedule |
| **Email (general)** | Limited | N/A | N/A |
| **Patron Chat** | Announced | 1 year | Auto-delete |
| **Staff Email** | Not private | Per policy | Per policy |
| **Error Monitoring (Sentry)** | Announced | 90 days | Auto-delete |
| **Performance Telemetry** | Announced | 30 days | Auto-delete |
| **Monitoring Logs** | Announced | 1 year | Auto-delete |

*Patron can request deletion (GDPR/CCPA compliance)

---

## 9. What LSC Explicitly Does NOT Monitor

### Explicit Prohibitions

LSC **does NOT** and **will not**:

- **Facial recognition**: Never use facial recognition for patron identification or tracking
- **Behavioral profiling**: Never create behavior prediction models or profiles of patrons
- **Biometric data**: Never collect fingerprints, facial biometrics, iris scans, etc.
- **Movement tracking**: Never track patron location within facility using GPS or similar
- **Communication content monitoring**: Never listen to, read, or view patron communications except as noted above
- **Heat mapping**: Never create patron movement pattern heat maps or flow analysis
- **Demographic targeting**: Never use demographic data to target patrons for surveillance or exclusion
- **Predictive algorithms**: Never use algorithms to predict patron behavior or risk
- **License plate readers**: Never use for patron tracking or identification
- **Drones/aerial surveillance**: Never use unmanned surveillance of patron behavior
- **Hidden cameras**: Never place secret/hidden cameras anywhere on premises
- **Staff spying on patrons**: Staff cannot report what patrons are reading, researching, or viewing

### Why These Prohibitions Matter

These technologies could enable:
- Discrimination (targeting minorities, homeless, etc.)
- Privacy invasion (knowing what people read, research, believe)
- Chilling effect (patrons afraid to explore sensitive topics)
- Mistakes (algorithms often have bias)
- Abuse (power to track and monitor patrons unfairly)

---

## 10. Transparency Reporting

### Annual Transparency Report

LSC publishes annual report (public, on website) including:

**What LSC Monitors**:
- Total hours of security camera footage reviewed
- Number of incidents investigated using camera footage
- Number of door access logs requested (and by whom)
- Number of chat transcripts accessed
- Data retention volumes

**What Doesn't Happen**:
- Zero instances of facial recognition (we don't use it)
- Zero instances of behavior prediction (we don't use it)
- Zero secret cameras (we only use announced systems)
- Zero patron tracking within facility

**Requests for Data**:
- Number of law enforcement requests received
- Number of requests honored (with/without warrant)
- Number of requests declined
- Types of requests (subpoena, warrant, etc.)
- Patron requests for own data (granted/denied)

**Policy Changes**:
- Any new monitoring systems added
- Any changes to data retention periods
- Any incidents where monitoring practices violated policy
- Community feedback received

### Transparency Report Template

```
LSC SECURITY TRANSPARENCY REPORT [YEAR] - EXAMPLE
(The following is a template showing the format and type of information
included in LSC's annual transparency report.)

DATA COLLECTION ACTIVITY:
- Security cameras reviewed: 18 times (all for incident investigation)
- Door access logs reviewed: 6 times (for emergency procedures)
- Computer session logs reviewed: 0 times (no IT security incidents)
- Patron chats accessed: 3 times (for quality assurance and training)
- Email communications reviewed: 2 times (in response to harassment report)

NOT USED (As Promised):
- Facial recognition: 0 times (never implemented)
- Behavioral profiling: 0 times (never used)
- Patron tracking systems: 0 times (never implemented)
- Hidden cameras: 0 (never installed)
- Predictive algorithms: 0 times (never used)

LAW ENFORCEMENT REQUESTS:
- Requests received: 1
  - Type: Warrant for video footage
  - Related to: Theft outside facility
  - Compliance: Footage provided (public safety appropriate)

PATRON REQUESTS:
- Requests for own data: 12
- Granted: 12
- Denied: 0
- Average processing time: 5 days

RETENTION COMPLIANCE:
- Footage deleted on schedule: Yes
- Logs auto-deleted on schedule: Yes
- No data retained beyond policy: Yes

POLICY VIOLATIONS:
- Staff accessing data without authorization: 0
- Unauthorized monitoring initiated: 0
- Data breaches: 0

CHANGES IN 2026:
- None (all systems maintained as described in policy)

COMMUNITY FEEDBACK:
- Concerns raised about camera in common area: 1
  - Resolution: Added additional signage and information on website

NEXT YEAR COMMITMENTS:
- Continue quarterly review of monitoring practices
- Investigate [specific concern from community]
- No new monitoring systems planned
- Continue strong encryption of all monitoring data
```

---

## 11. Legal Framework: Monitoring and Patron Rights

### Privacy Laws Applicable to LSC

- **GDPR (if patron is EU resident)**: Right to access, delete, and know what data is collected
- **CCPA/CPRA (if patron is CA resident)**: Right to access, delete, correct, and opt-out of data sale or sharing
- **State privacy laws**: Additional protections in some states
- **State library confidentiality statutes**: Most states have specific laws protecting the confidentiality of library patron records, including circulation records, registration data, and use of library materials. LSC complies with all applicable state library confidentiality statutes. These statutes generally:
  - Prohibit disclosure of patron borrowing records without patron consent or court order
  - Require a warrant, subpoena, or court order before library records can be released to law enforcement
  - Protect patron registration information from public disclosure
  - May impose penalties on library staff who unlawfully disclose patron information
- **ALA Library Bill of Rights**: LSC adheres to the American Library Association's principles on patron privacy and intellectual freedom

### Patron Rights

Patrons have the right to:

1. **Know what is monitored**: This policy is public
2. **Access their own data**: Request copy of:
   - Their account activity logs
   - Any incident reports mentioning them
   - Video footage showing them
3. **Opt out**: From reading history tracking, email notifications, etc.
4. **Delete their data**: Request deletion of account and associated data after use
5. **Challenge inaccurate data**: Dispute incident records
6. **File complaint**: If monitoring practices violate policy

**Procedure for accessing own data**:
- Email or visit: privacy@littleschittcreek.gov or visit any LSC branch
- Request what data (video, logs, incident records, etc.)
- Specify date range if applicable
- Response within 30 days
- Free for first annual request; additional requests may have small fee

---

## 12. Law Enforcement and Legal Requests

### When LSC Can Provide Data to Police

**With Warrant**: LSC provides any requested data
- Video footage
- Access logs
- Communications
- Patron records

**Without Warrant**: LSC does NOT provide patron data to police (absent emergency/exceptions)

**Examples**:
- Police want to know if patron visited library on date X: Require warrant
- Police believe patron committed crime: Require warrant/subpoena
- Missing child case with credible lead: May provide info without warrant (safety exception)

### Documenting Police Requests

LSC maintains log of all law enforcement requests:
- Date of request
- Agency requesting
- Type of data requested
- Authority cited (warrant, subpoena, etc.)
- Data provided or denied
- Date provided to patron (except ongoing investigation)

**Patron notification**: Unless investigation is ongoing, patron is notified that law enforcement requested their data.

---

## 13. Community Oversight

### Monitoring Review Board

LSC establishes quarterly review of monitoring practices:
- Staff representative
- Community privacy advocate
- ADA coordinator (if needed)
- Patron representative

**Board reviews**:
- Are monitoring systems operating as described in policy?
- Has any unauthorized monitoring occurred?
- Are data retention schedules being followed?
- Are patron privacy rights being respected?
- Should policy be updated?

### Public Accountability

- Quarterly review meetings open to public (or summary published)
- Annual transparency report published on website
- Community can raise concerns about monitoring practices
- Annual community forum on privacy and security balance

---

## 14. Data Security and Protection

### How LSC Protects Data

**Encryption**:
- All camera feeds encrypted in transit and at rest
- Database access logs encrypted
- Email communications encrypted in transit
- Passwords never stored in plain text

**Access Control**:
- Only authorized staff can access monitoring data
- Every access logged
- Multiple access levels (IT vs. Director vs. Police)
- Regular audit of who has access to what

**Breach Response**:
- If data is compromised or breached:
  1. Immediate notification to affected patrons
  2. Public disclosure of what data was compromised
  3. Offer credit monitoring if financial data involved
  4. Investigation into cause and fix
  5. Notification to regulatory agencies if required

---

## 15. Related Policies and Documents

- **PRIVACY_POLICY.md** - General privacy commitments (reading history, staff access)
- **SAFETY_INCIDENT_MANAGEMENT.md** - Incident documentation and limits
- **PATRON_BANNING_APPEAL.md** - Use of monitoring in enforcement
- **GDPR_DELETION_PROCESS.md** - Data deletion procedures
- **STAFF_TRAINING_SAFETY_POLICIES.md** - Staff training on privacy and safety practices

---

## 16. Policy Review and Amendment

This policy is reviewed annually by Monitoring Review Board:
- Assessment of whether monitoring remains necessary
- Any incidents of unauthorized monitoring
- Community feedback on balance of security and privacy
- Any new technologies or requests evaluated against policy

Material changes require Library Director approval and community notification.

**Policy version**: 1.0
**Next review date**: February 2027
**Last amended**: March 2026

---

## Appendix A: Customer Notice - Security and Monitoring

```
LSC SECURITY AND MONITORING PRACTICES

To protect the safety of our patrons and staff, the Library Service Community
uses the following security measures. We are committed to transparency and to
respecting your privacy.

SECURITY CAMERAS:
- Cameras in public areas (entrances, circulation desk, study areas)
- NOT in bathrooms, private meeting rooms, or staff-only areas
- Footage retained for 30 days, then automatically deleted
- Only reviewed if investigating a specific incident

COMPUTER ACCESS LOGS:
- We record when computers are used and for how long
- We do NOT record what websites you visit or what you search for
- Access logs help us provide good service and facility management

ACCOUNT LOGS:
- When you log into your library account, we record it
- You can view and delete your reading history anytime
- Reading history tracking is OFF by default

APPLICATION MONITORING:
- We use error tracking (Sentry) to fix software bugs - no personal data collected
- We use performance monitoring (OpenTelemetry) to keep our systems fast and reliable
- These tools do NOT collect your name, reading history, searches, or account details

WHAT WE DO NOT DO:
- We do not use facial recognition
- We do not track where you go in the library
- We do not monitor conversations
- We do not create profiles of patron behavior
- We do not have hidden cameras

YOUR RIGHTS:
- Access: You can request a copy of camera footage showing you
- Privacy: You control your reading history (can opt in/out)
- Questions: Contact privacy@littleschittcreek.gov or call (555) 123-4567

For our complete transparency policy, see our Privacy Policy and Security
Transparency document on our website.

Questions? Contact LSC Privacy Officer at privacy@littleschittcreek.gov or (555) 123-4567
```

