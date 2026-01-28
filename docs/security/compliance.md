# LSC Library - Compliance & Regulations

## Overview

This document outlines compliance requirements relevant to library systems and how LSC Library meets those requirements.

---

## GDPR (General Data Protection Regulation)

### Applicability
Applies if serving patrons in the European Union.

### Data Subject Rights

**Right to Access:**
- Implemented: `GET /api/v1/users/me` returns all user data
- Format: JSON export available
- Timeline: Provided immediately upon request

**Right to Portability:**
- Implemented: Export account data as JSON
- Includes: Profile, checkouts, holds, preferences
- Format: Machine-readable JSON

**Right to Erasure (Right to be Forgotten):**
- Implemented: `PATCH /api/v1/users/{id}/delete-account`
- Removes: Personal info, transaction history (anonymized), passwords
- Retains: Anonymized circulation history (legal requirement), financial records
- Timeline: Completed within 30 days

**Right to Rectification:**
- Implemented: `PATCH /api/v1/users/me`
- Users can update: Name, email, address, phone, preferences
- Timeline: Changes take effect immediately

### Data Processing

**Legal Basis for Processing:**
- Contract: User registration = contract for library services
- Legitimate Interest: System logs, analytics
- Consent: Marketing emails (if implemented)

**Data Processing Agreement:**
- Required with hosting provider (AWS, DigitalOcean, etc.)
- Required with email provider (SendGrid)
- Required with error tracking (Sentry)

**Data Retention Policy:**
```
Active accounts: Indefinite (user controls)
Inactive accounts: Archive after 3 years, delete after 7 years
Transaction history: 7 years (financial/legal requirement)
System logs: 30 days active, 1 year archived
Backups: 30 days, then deleted
```

**Data Breach Notification:**
- Timeline: Within 72 hours of discovery
- Authority: Local data protection authority
- Users: If high risk to rights and freedoms
- Documentation: All breaches logged (even if not reportable)

**Privacy Policy:**
- Location: Website footer, /privacy-policy
- Contents: What data collected, why, how long, user rights
- Updates: Users notified of material changes

---

## FERPA (Family Educational Rights and Privacy Act)

### Applicability
Applies if serving students in educational institutions (schools, universities).

### Educational Records

**Definition:**
- Reading history
- Course enrollment
- Learning program progress
- Grades/certifications (if applicable)

**Protection Requirements:**
- Reading history: Confidential per FERPA
- Checkout history: Only accessible to student and authorized staff
- No disclosure without consent
- Parent access: If student is under 18 or dependent

**Student Deletion:**
- Complies with records retention requirements
- Right to request deletion after graduation
- Financial records retained per institutional policy

**Implementation:**
```python
# Only student and authorized staff can access
@router.get("/users/{user_id}/reading-history")
async def get_reading_history(
    user_id: int,
    current_user: User = Depends(get_current_user)
):
    # Check: user is requesting own data OR user is authorized staff
    if current_user.id != user_id and current_user.role not in ["staff", "admin"]:
        raise HTTPException(403, "Access denied")

    # Return reading history
```

---

## COPPA (Children's Online Privacy Protection Act)

### Applicability
Applies if the system collects personal information from children under 13.

**Note:** Current system serves public library patrons (mixed ages). If children are users:

### Requirements

**Parental Consent:**
- Required for registration under age 13
- Verifiable consent mechanism
- Parent can review/delete child's information

**Data Collection Limits:**
- No collection beyond necessary for service
- No marketing/tracking of children
- No location data
- No photos/videos

**Privacy Policy:**
- Must be clear and understandable
- Describe data collection practices
- Explain parental rights

### Implementation (if needed)

```python
@router.post("/auth/register")
async def register(registration: UserRegistration):
    if registration.age < 13:
        # Require parental consent
        if not registration.parental_consent_token:
            raise HTTPException(
                400,
                "Parental consent required for users under 13"
            )
        # Verify parental consent token
        verify_parental_consent(registration.parental_consent_token)

    # Continue with registration
```

---

## PCI-DSS (Payment Card Industry Data Security Standard)

### Applicability
Applies if processing credit card payments directly.

**Note:** Current system assumes payment via third-party processor (recommended).

### If NOT Processing Cards Directly

**Recommended Approach:**
- Use Stripe, Square, or PayPal
- Never store credit card data
- Payment provider handles PCI compliance
- We only store payment status/receipt

### If Processing Cards Directly (NOT RECOMMENDED)

**Requirements:**
- PCI-DSS Level 1 certification required
- Quarterly security audits
- Annual penetration testing
- Secure network architecture
- Strong access controls
- Regular monitoring and testing
- Information security policy

**Implementation Cost:**
- Certification: $50,000 - $500,000+
- Annual audits: $20,000 - $50,000
- Infrastructure: $10,000+

**Recommendation:** Use payment processor instead.

---

## ADA (Americans with Disabilities Act)

### Applicability
All public-facing websites and applications.

### Requirements

**WCAG 2.1 AA Compliance:**
- Perceivable: Text alternatives, captions, adaptable content
- Operable: Keyboard accessible, enough time, seizure prevention
- Understandable: Readable, predictable, input assistance
- Robust: Compatible with assistive technologies

### Implementation

**Current Status:**
- WCAG 2.1 AA compliant
- Screen reader compatible
- Keyboard navigation supported
- Color contrast ratios meet AA standards

**Testing:**
```bash
# Run accessibility tests
npm run test:a11y

# Manual testing with screen reader
# - NVDA (Windows)
# - JAWS (Windows)
# - VoiceOver (macOS)
```

**Continuous Monitoring:**
- Automated accessibility checks in CI/CD
- Regular manual audits
- User feedback mechanism

---

## State Library Regulations

### Varies by State

Each state may have specific requirements for library systems. Common requirements:

**Patron Privacy:**
- Reading history confidential
- No disclosure without court order
- Audit trail for access

**Records Retention:**
- Financial: 7 years minimum
- Circulation: Varies (3-7 years)
- Patron data: Until account closed + retention period

**Data Security:**
- Encryption for sensitive data
- Secure backups
- Incident response plan

**Reporting:**
- Annual statistics
- Usage reports
- Compliance certifications

### Implementation Checklist

- [ ] Review state library commission requirements
- [ ] Implement required retention periods
- [ ] Set up required reporting
- [ ] Document compliance procedures
- [ ] Annual compliance audit

---

## Industry Best Practices

### OWASP Top 10

LSC Library addresses all OWASP Top 10 vulnerabilities:

1. **Broken Access Control:** Role-based access control enforced
2. **Cryptographic Failures:** HTTPS, bcrypt, encrypted backups
3. **Injection:** ORM parameterization, input validation
4. **Insecure Design:** Security by design, threat modeling
5. **Security Misconfiguration:** Secure defaults, regular updates
6. **Vulnerable Components:** Automated dependency scanning
7. **Authentication Failures:** Strong password policy, account lockout
8. **Software/Data Integrity:** Code signing, verified dependencies
9. **Logging Failures:** Comprehensive logging, monitoring
10. **Server-Side Request Forgery:** Input validation, URL allowlists

### NIST Cybersecurity Framework

**Identify:**
- Asset inventory maintained
- Risk assessment performed
- Business requirements documented

**Protect:**
- Access controls implemented
- Data encryption enabled
- Security awareness training

**Detect:**
- Continuous monitoring (Sentry)
- Anomaly detection
- Security event logging

**Respond:**
- Incident response plan documented
- Communication procedures established
- Analysis and mitigation procedures

**Recover:**
- Recovery planning
- Backup and restore procedures
- Post-incident improvement

---

## Compliance Audits

### Internal Audits

**Quarterly:**
- Review access controls
- Check data retention compliance
- Verify encryption status
- Test backup restoration

**Annually:**
- Full security audit
- Compliance review
- Policy updates
- Team training

### External Audits

**When Required:**
- PCI-DSS: Annually (if applicable)
- HIPAA: Annually (if healthcare data)
- SOC 2: Annually (if customers require)
- Penetration test: Annually (recommended)

### Audit Documentation

Required documentation:
- Security policies
- Incident response plan
- Data retention policy
- Privacy policy
- Training records
- Audit logs
- Compliance certifications

---

## Compliance Checklist

### Pre-Launch

- [ ] Privacy policy published
- [ ] Terms of service published
- [ ] Cookie consent (if EU users)
- [ ] Data retention policy documented
- [ ] Incident response plan created
- [ ] Backup and recovery tested
- [ ] Security audit completed
- [ ] Accessibility audit completed

### Ongoing

- [ ] Weekly: Review security logs
- [ ] Monthly: Audit user access
- [ ] Quarterly: Compliance review
- [ ] Annually: External security audit
- [ ] Annually: Privacy policy review
- [ ] As needed: Breach notification

---

## Data Protection Impact Assessment (DPIA)

### When Required

- Large-scale processing of sensitive data
- Systematic monitoring of public areas
- Processing special category data at scale

### Our Assessment

**Data Processed:**
- Personal: Name, email, address (optional), phone (optional)
- Library: Reading history, checkouts, fines
- System: IP address, login timestamps

**Risks Identified:**
- Data breach: Patron information exposed
- Unauthorized access: Staff viewing patron data
- Data loss: Backup failure

**Mitigation Measures:**
- Encryption: At rest and in transit
- Access controls: Role-based permissions
- Backups: Daily encrypted backups
- Monitoring: Real-time security monitoring
- Training: Regular staff security training

---

## International Considerations

### Multi-Region Compliance

If operating in multiple countries:

**Data Residency:**
- Store EU user data in EU region
- Store US user data in US region
- Comply with local data laws

**Transfer Mechanisms:**
- Standard Contractual Clauses (SCC) for EU-US transfer
- Privacy Shield (if applicable)
- Binding Corporate Rules (for large orgs)

---

**Last Updated:** January 28, 2026
**Maintained by:** LSC Security Team
**Next Review:** April 28, 2026

**See Also:**
- [Security Overview](./overview.md)
- [Security Practices](./practices.md)
- [Incident Response](./incident-response.md)
