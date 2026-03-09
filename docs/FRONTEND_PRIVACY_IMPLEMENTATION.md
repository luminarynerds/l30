# Frontend Privacy Features Implementation Guide

**Last Updated: March 2026**

## Overview

This document outlines privacy-conscious features that should be implemented in the LSC frontend React application.

## 1. Auto-Clear Terminal Sessions

### Purpose
Multi-user library computers must auto-clear patron sessions to prevent data exposure.

### Features to Implement

#### 1.1 Session Timeout
```
- Idle timeout: 5 minutes (configurable per branch)
- Warning: Show 1-minute warning before timeout
- Auto-logout: Session clears without patron action
- Action triggers reset: Any patron action (click, keystroke) resets timer
```

#### 1.2 Visual Indicators
```
- Timer display: "Session ends in: 1:23"
- Warning banner: Red/yellow background when time running out
- Countdown sound: Optional beep at 30-second mark
- Clear button: "Clear My Session" available at all times
```

#### 1.3 Implementation Locations
- Shared patron terminals (public area computers)
- Staff access points (circulation desk)
- Public WiFi kiosk login
- Any unauthenticated patron access point

#### 1.4 Exceptions
- No timeout for: Registered patrons on personal device (opt-in)
- Can disable: Accessibility settings for disabled patrons
- Override: Staff can disable timeout for specific sessions

### React Components to Create
```typescript
// src/components/session/SessionTimeout.tsx
- useSessionTimeout hook
- SessionTimeoutWarning component
- ClearSessionButton component

// src/hooks/useSessionTimeout.ts
- Track idle time
- Show warnings
- Auto-logout logic
```

## 2. Privacy Settings UI

### Location
```
Account Settings → Privacy & Security
```

### Settings to Display

#### 2.1 Discreet Receipts
```
Label: "Show Item Titles on Receipts"
Default: OFF (discreet by default)
Impact: "Printed notices will not show item titles for your privacy"
Toggle: Yes/No
```

#### 2.2 Staff Access Consent
```
Label: "Allow Staff to View My Checkout History"
Default: OFF (privacy-protected)
Impact: "Staff can only view your checkouts if you enable this"
Toggle: Yes/No
Help Text: "Staff access is logged for security"
View Access Log: Button to see who accessed your account
```

#### 2.3 Reading History Tracking
```
Label: "Track My Reading Activity"
Default: OFF (no tracking)
Impact: "Helps recommend books, but may show you read sensitive materials"
Toggle: Yes/No
Delete Reading History: Button to clear past reading data
```

#### 2.4 Notification Frequency
```
Label: "How Often to Receive Notifications"
Options:
  - Instant (immediately)
  - Daily digest (once per day at 6 AM)
  - Weekly digest (every Monday at 6 AM)
  - Never (no notifications)
Default: Instant
```

### React Component
```typescript
// src/components/account/PrivacySettings.tsx
- PrivacySettingToggle component
- NotificationFrequencySelector component
- StaffAccessLogViewer component
```

## 3. Staff Access Consent Workflow

### Patron-Side Notification

#### 3.1 Consent Prompt at Account Creation
```
"Help us protect your privacy"

☐ Allow library staff to view my checkout history
  This helps staff assist you with recommendations
  and resolving issues. Unchecking keeps your
  history private from staff view.

☑ Allow automatic reading recommendations
  Helps our AI recommend books you'll enjoy

☐ Track my reading activity
  Helps us understand patron interests

[Next] [Skip These Settings]
```

#### 3.2 Consent Change Notification
```
Email template:
Subject: Your privacy settings have been changed

Hi [PATRON_NAME],

You (or a library staff member) made changes to your
privacy settings on [DATE] at [TIME]:

✓ Staff can now view your checkout history
  (you changed this on [DATE])

Need to change anything?
Go to: Account > Privacy Settings

Questions?
Contact privacy@littleschittcreek.gov
```

#### 3.3 Staff Access Notification
```
Optional email to patron when staff views history:

Subject: Your library account was accessed

Hi [PATRON_NAME],

Library staff accessed your account on [DATE] at [TIME]:

What they accessed:
- Checkout history (past items returned)
- Current holds
- Account information

Staff member: [NAME/ID]
Reason: [Not shown - for security]

Your Privacy:
You can disable staff access anytime in:
Account > Privacy Settings > "Allow Staff Access"

Questions?
Contact privacy@littleschittcreek.gov
```

## 4. Discreet Receipt Display

### Online Receipt Display
```
When user views receipt online:

If discreet_receipts = TRUE:
  Show: "Item 1, Item 2, Item 3"
  Don't show: Titles, authors, subjects

If discreet_receipts = FALSE:
  Show: Full details (title, author, due date, fine)
```

### Print Receipt Behavior
```
Automatically handled by backend:
- Template receives: discreet_mode flag
- Template shows: Item count (discreet) or full details

No frontend change needed - template handles it
```

## 5. Sensitive Material Handling

### Online Display
```
When viewing checkouts with sensitive materials:

SENSITIVE items show:
- "Item: [Generic title]"
- "Format: Book"
- But NOT: Actual title, subject, description

CONFIDENTIAL items show:
- "Item 1"
- "Item 2"
- Nothing else visible
```

### Receipt Display
```
SENSITIVE items:
- Don't show title on printed receipt
- Show as: "Item 1 - Due [DATE]"

CONFIDENTIAL items:
- Patron ID only on hold slip
- Staff must scan barcode to see details
- Maximum privacy protection
```

### React Component
```typescript
// src/components/circulation/SensitiveItemDisplay.tsx
- Handles rendering based on sensitivity_level
- Shows generic text for sensitive items
- Blurs details appropriately
```

## 6. Privacy Policy & Consent Agreements

### Locations

#### 6.1 At Account Creation
```
New patron registration flow:

[Personal Info] → [Privacy Consent] → [Confirm]

Privacy Consent Screen:
- Link to full Privacy Policy (PRIVACY_POLICY.md)
- Key points summary
- Checkboxes for:
  ☑ I understand my privacy rights
  ☐ Enable reading history tracking
  ☐ Allow staff to view my history
  ☐ I consent to receive notifications
```

#### 6.2 In Account Settings
```
Account Settings → Privacy & Security

Section: "Privacy Policy & Agreements"
- Link: View Full Privacy Policy
- Link: GDPR Deletion Process
- Link: Staff Privacy Guidelines
- Updated: [Last update date]
```

#### 6.3 During Deletion
```
Delete Account Workflow:

[Eligibility Check] → [Choose Method] → [Confirmation]

Confirmation screen shows:
✓ What will be deleted (personal data)
✓ What will be anonymized (circulation stats)
✓ Email blocking (90 days)
✓ Data export option
✓ Contact info for questions
```

## 7. Frontend API Integration

### Endpoints to Integrate

```typescript
// Privacy settings
GET /api/v1/privacy/settings
PUT /api/v1/privacy/settings

// Staff access status
GET /api/v1/staff/patrons/{patron_id}/staff-access-status

// Session management
POST /api/v1/auth/logout
POST /api/v1/auth/session/clear

// Data export
GET /api/v1/privacy/export
  returns: JSON/CSV file of all patron data
```

### Example: Privacy Settings Hook
```typescript
// src/hooks/usePrivacySettings.ts

export const usePrivacySettings = () => {
  const [settings, setSettings] = useState<PrivacySettings>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPrivacySettings();
  }, []);

  const updateSetting = async (
    key: 'discreet_receipts' | 'allow_staff_access_to_history' | ...,
    value: boolean | string
  ) => {
    const updated = await api.put('/privacy/settings', {
      [key]: value
    });
    setSettings(updated);
  };

  return { settings, loading, updateSetting };
};
```

## 8. Privacy Icons & Badges

### Iconography
```
Lock icon (🔒): Data is private/encrypted
Eye icon (👁️): Being tracked (if enabled)
No-entry icon (🚫): Access denied
Warning icon (⚠️): Privacy risk
Checkmark (✓): Privacy protected
```

### Placement
```
Next to sensitive items: Lock icon
Next to checkout history: Eye icon (if tracking enabled)
Next to deleted items: Grayed out with checkmark
On receipts: "Privacy Mode" badge if discreet enabled
```

## 9. Mobile-Specific Considerations

### Responsive Design
```
Privacy Settings:
- Desktop: 2-column layout
- Tablet: 1.5-column layout
- Mobile: Full-width, stacked toggles

Session Timeout:
- Large warning button on mobile
- Countdown visible in header
- Easy "Clear Session" action
```

### Touch-Friendly
```
- Minimum 44px touch targets
- High contrast for warnings
- Large fonts for accessibility
- Swipe to clear session option
```

## 10. Testing Checklist

### Unit Tests
```
- Privacy settings update correctly
- Session timeout triggers properly
- Sensitive items display generically
- Discreet receipts format correctly
- Staff access check validates consent
```

### Integration Tests
```
- Full privacy settings workflow
- Session timeout and recovery
- Patron deletion flow
- Staff access restrictions
- Receipt generation with privacy flags
```

### User Testing
```
- Privacy settings are discoverable
- Timeout warnings are clear
- Patrons understand consent options
- Staff understand access restrictions
- Discreet receipts protect privacy
```

## Implementation Priority

### Phase 1 (High Priority)
1. Privacy Settings UI component
2. Staff access consent checking
3. Session timeout for shared terminals

### Phase 2 (Medium Priority)
1. Discreet receipt display
2. Sensitive material handling
3. Access log viewer

### Phase 3 (Low Priority)
1. Reading history visualization
2. Notification frequency UI
3. Privacy badges/icons throughout app

## Questions & Support

For questions about implementing these features:
- Review PRIVACY_POLICY.md for policy details
- Check GDPR_DELETION_PROCESS.md for deletion workflow
- Consult STAFF_PRIVACY_GUIDELINES.md for staff perspective
- Contact: privacy@littleschittcreek.gov
