# LSC Library System - System Access and Account Management

**Read time: 5 minutes**

Guide for managing system access, passwords, two-factor authentication, and account recovery for Little Schitt Creek Library staff.

---

## Table of Contents
1. [First Time Access](#first-time-access)
2. [Password Management](#password-management)
3. [Two-Factor Authentication](#two-factor-authentication)
4. [Account Recovery](#account-recovery)
5. [Remote Access (VPN)](#remote-access-vpn)
6. [Device Security](#device-security)
7. [Security Best Practices](#security-best-practices)
8. [IT Support](#it-support)

---

## First Time Access

### What You'll Receive on Day 1

1. **Staff ID number** (on badge): Used for login and identification
   - Format: 3 letters (first 3 of last name) + 4 digits
   - Example: "SMI0001" for John Smith

2. **Temporary password** (via email): One-time password to set your real password
   - Check email inbox (and spam folder)
   - Will be like "TempP@ss2026"
   - You MUST change this on first login

3. **System URL**: https://littleschitt.com
   - Bookmark this for quick access

### First Login Steps

1. **Navigate to**: https://littleschitt.com
2. **Enter username**: Your staff ID (e.g., "SMI0001")
3. **Enter password**: Temporary password from email
4. **Click "Login"**
5. **System prompts**: "You must change your password"
6. **Create new password**:
   - Minimum 8 characters
   - Must include at least one number
   - Must include at least one uppercase letter
   - Examples of strong passwords:
     - "LibraryStaff2026!"
     - "Reading123Books"
     - "SchittLib@2026"
7. **Re-enter password** to confirm
8. **Click "Change Password"**
9. **You're in!** System opens to your Dashboard

---

## Password Management

### Password Requirements

Your password must:
- Be at least 8 characters long
- Contain at least one number (0-9)
- Contain at least one uppercase letter (A-Z)
- Contain at least one lowercase letter (a-z)
- Not be a dictionary word
- Not be a previous password (last 5 don't repeat)

**Strong password examples**:
```
✓ Library@Schitt2026
✓ ReadingBooks123
✓ Patron$Help2026
```

**Weak password examples**:
```
✗ password123 (no uppercase)
✗ PASSWORD123 (no lowercase)
✗ Password (no number)
✗ 12345678 (no letters)
✗ January2026 (dictionary word)
```

### Changing Your Password

Regular password changes recommended (every 90 days):

1. **Log in to system**
2. Click your **name** (top right corner)
3. Click **"Account Settings"**
4. Click **"Change Password"**
5. **Enter current password**
6. **Enter new password** (must meet requirements above)
7. **Re-enter new password** to confirm
8. Click **"Update Password"**
9. **Confirmation**: "Password changed successfully"
10. Continue using system (no need to log out)

### Forgotten Password

If you forget your password:

1. Go to login page: https://littleschitt.com
2. Click **"Forgot Password?"** link
3. **Enter your email address** (registered with library)
4. Click **"Send Reset Link"**
5. **Check email** (and spam folder)
6. Click link in reset email
7. **Create new password** (must meet requirements)
8. Click **"Reset Password"**
9. **Log in with new password**

**Reset link expires in 24 hours** - request new if expired

**If you don't receive email**:
1. Check spam/junk folder
2. Verify email address on file is correct
3. Wait 5 minutes and try again
4. Contact IT: extension 5000

---

## Two-Factor Authentication (2FA)

### What is 2FA?

Two-factor authentication adds extra security:
- Something you know: Your password
- Something you have: Your phone (authenticator app)

Even if someone knows your password, they need your phone to log in.

### Setting Up 2FA

**Recommended: Use an authenticator app** (most secure)

1. Install authenticator app on your phone:
   - Google Authenticator (free)
   - Microsoft Authenticator (free)
   - Authy (free)

2. **First time login**:
   - Enter username and password
   - System prompts for 2FA setup
   - Click **"Set Up 2FA"**

3. **Scan QR code**:
   - Open authenticator app
   - Select "Add new account"
   - Scan QR code on screen
   - App generates 6-digit code

4. **Enter code**:
   - Type 6 digits in prompt
   - Click "Verify"

5. **Save backup codes**:
   - System displays 10 backup codes
   - **Write these down or print them**
   - Store somewhere safe (home, safe box)
   - Never share backup codes
   - Example: "ABCD-EFGH"

6. **Confirm setup**: Click "I've saved my backup codes"

### Alternative: SMS/Text Message

If you can't use authenticator app:

1. Click **"Set Up 2FA"**
2. Select **"Text Message"** option
3. Enter phone number
4. Click "Send Code"
5. **Check text message** (may take 30 seconds)
6. Enter 6-digit code from text
7. Click "Verify"
8. Save backup codes

### Logging In with 2FA

Every login now requires 2FA:

1. **Enter username and password** (normal)
2. **System asks for 2FA code**:
   - Open authenticator app
   - Find LSC Library entry
   - Copy 6-digit code
   - **Code expires every 30 seconds**
3. **Type code** in prompt
4. Click "Verify" or press Enter
5. **You're logged in!**

### Using Backup Codes

If you lose phone or authenticator app:

1. **At 2FA code prompt**: Select "Use backup code"
2. **Enter backup code** (e.g., "ABCD-EFGH")
3. Click "Verify"
4. You're logged in
5. **Contact IT immediately** to re-register your new phone

**Backup codes are single-use only** - each code works once

### Re-registering 2FA

If you get a new phone:

1. **Before you do**:
   - Have backup codes ready
   - Have IT phone number

2. **Log in using backup code**

3. **Access Settings**:
   - Click your name
   - Click "Account Settings"
   - Click "Security"

4. **Re-register 2FA**:
   - Click "Re-register Authentication Device"
   - New QR code appears
   - Scan with authenticator app on new phone
   - Enter new 6-digit code
   - Confirm

5. **New backup codes generated**:
   - Save these
   - Old backup codes no longer work

---

## Account Recovery

### Locked Out of Account

If you've locked yourself out:

1. **Wait 15 minutes**:
   - System automatically unlocks after 5 failed login attempts
   - Lockout duration: 15 minutes

2. **Try again**:
   - After 15 minutes, you can attempt login
   - Try again with correct password

3. **If still locked after 15 min**:
   - Contact supervisor or IT
   - They can manually unlock

### 2FA Problems

**"I can't access my authenticator app"**:

1. If you have backup codes:
   - Use "Use backup code" option
   - Enter one backup code
   - Log in successfully

2. If you don't have backup codes:
   - Contact IT immediately: extension 5000
   - Verify identity (staff ID, date of hire)
   - IT will reset 2FA for you
   - You'll need to set up 2FA again

**"I lost my phone with the authenticator app"**:

1. If you have backup codes:
   - Use one backup code to log in
   - Contact IT to register new phone

2. If you don't have backup codes:
   - Contact IT: extension 5000
   - May need to come in person for verification
   - IT will reset 2FA
   - Get new phone, set up 2FA again

### Lost or Stolen Device

If your computer/laptop is lost or stolen:

1. **Contact IT immediately**: extension 5000
   - Report device missing/stolen
   - Provide device information (serial number if known)
   - Report theft to police if applicable

2. **IT will**:
   - Disable your account remote access
   - Revoke active sessions
   - Secure any data on device

3. **Get new device**:
   - Use new computer/laptop
   - Log in normally with your username/password
   - May need to set up 2FA again on new device

---

## Remote Access (VPN)

### Request VPN Access

If you need to work from home:

1. **Request from**: IT Support or your supervisor
   - Email: support@littleschitt.com
   - Or call extension: 5000

2. **What to provide**:
   - Your name and staff ID
   - Reason for remote access (e.g., "Work from home on Fridays")
   - Personal laptop details if using your own device

3. **IT will**:
   - Create VPN account
   - Send VPN configuration
   - Provide VPN software or instructions

### Using VPN

**From home before library opens**:

1. **Install VPN software**:
   - Follow IT's instructions
   - Cisco AnyConnect or similar

2. **Connect to VPN**:
   - Enter VPN server address
   - Enter your staff ID as username
   - Enter VPN password (different from login password)
   - Click "Connect"

3. **Wait for connection** (30-60 seconds)

4. **Then access library system**:
   - Open browser
   - Go to https://littleschitt.com
   - Log in as normal

5. **When done**:
   - Click "Disconnect" in VPN software
   - Close VPN software

### VPN Security

- **Don't share VPN credentials** - For you only
- **Don't use public WiFi without VPN** - Could expose password
- **Close VPN when done** - Prevents unauthorized access
- **Report VPN problems** to IT - Don't try to fix yourself

---

## Device Security

### Securing Your Workstation

Library computers are security-sensitive:

1. **Lock when away**:
   - Windows: Ctrl+Alt+Delete, then click "Lock"
   - Mac: Control+Shift+Power
   - Or click your profile, select "Lock"

2. **Never leave logged in**:
   - Always log out at end of shift
   - Always lock when stepping away
   - Even for bathroom break

3. **Don't share login credentials**:
   - Your login is for you only
   - Not for coworkers
   - Not for anyone under any circumstances

4. **Don't write down passwords**:
   - Not on post-it notes
   - Not in files
   - Not on whiteboards
   - Memorize or use a password manager

### Your Personal Device (Laptop, Tablet, Phone)

If you use personal device for library work (if allowed):

1. **Install security software**:
   - Antivirus and malware protection
   - Keep Windows/Mac/iOS/Android updated

2. **Use strong WiFi password** at home
   - Not "password" or "12345678"
   - At least 12 characters
   - Include numbers and symbols

3. **Don't access library system** on public WiFi
   - Airports, coffee shops, public libraries
   - Use VPN if you must on public WiFi

4. **Report if compromised**:
   - If you think your device is hacked
   - If malware detected
   - Contact IT immediately
   - May not be able to use personal device anymore

---

## Security Best Practices

### Password Safety

- **Never share your password** - Not with anyone
- **Never reuse passwords** - Use unique password for library system
- **Never write it down** - Memorize it
- **Change regularly** - Every 90 days recommended
- **Use strong passwords** - Follow requirements above

### 2FA Safety

- **Save backup codes** - Store in safe place
- **Never share backup codes** - Treat like passwords
- **Protect your phone** - Use PIN lock
- **Report lost phone** - Contact IT immediately
- **Secure authenticator app** - Don't install on untrusted devices

### Access Control

- **Always log out** - End of shift, end of work session
- **Always lock** - When stepping away
- **Never share login** - Each person has unique login for audit trail
- **Report suspicious activity** - If you see odd behavior, report it
- **Close browser tabs** - Don't leave sensitive info visible

### Physical Security

- **Don't leave computer unattended** - Lock when away
- **Protect your staff ID** - Like a security badge
- **Secure your phone** - With PIN/fingerprint
- **Be aware of surroundings** - Someone watching keyboard?
- **Report security concerns** - Anything unusual

---

## IT Support

### Contact Information

**During Business Hours** (9 AM - 6 PM, Mon-Fri):
- **Phone**: Extension 5000
- **Email**: support@littleschitt.com
- **In-person**: IT Help Desk (2nd floor)
- **Response time**: 5-15 minutes

**After Hours** (Emergency only):
- **On-call**: (555) 123-4999
- **Email**: security.contact@littleschitt.com

### What to Report to IT

- Can't log in after 15 minutes
- Forgot password and reset didn't work
- 2FA problems (lost phone, no backup codes)
- Suspicious activity (locked out unexpectedly)
- Think your account was compromised
- Need to register new phone
- Device security issue
- Device lost or stolen

### What IT Will Ask

When you contact IT support:
1. Your name and staff ID
2. What problem you're experiencing
3. What error message (if any)
4. What you've already tried
5. When it started happening
6. If this affects your ability to work

---

## Checklist: First Week

Complete these items in your first week:

- [ ] Day 1: Log in with temporary password
- [ ] Day 1: Change temporary password to permanent
- [ ] Day 1: Set up 2-Factor Authentication
- [ ] Day 1: Save backup codes somewhere safe
- [ ] Day 1: Update profile photo (if applicable)
- [ ] Day 2: Test logging out and back in
- [ ] Day 3: Test VPN access (if needed for your role)
- [ ] Week 1: Confirm you can receive reset emails
- [ ] Week 1: Verify 2FA still working daily
- [ ] Week 1: Report any access issues immediately

---

## FAQ

**Q: How often should I change my password?**
A: At least every 90 days. Change sooner if you suspect compromise.

**Q: Can I use the same password for library system and other accounts?**
A: No - use unique password for library system only.

**Q: What if I forget my backup codes?**
A: Contact IT to reset 2FA, then set up with new codes.

**Q: Can I disable 2FA for convenience?**
A: No - it's required for all accounts for security.

**Q: What if I'm out of backup codes?**
A: Contact IT to generate new backup codes.

**Q: Do I need VPN to access from library building?**
A: No - VPN only needed from outside library.

**Q: Can I share my account with a coworker?**
A: No - each person must have their own account.

**Q: What if my workstation gets stuck?**
A: Restart computer or call IT. Never use someone else's account.

---

**Version**: 1.0.0
**Last Updated**: January 21, 2026
**Status**: Ready for Staff

For more information:
- Password: Contact IT for requirements
- 2FA: See authenticator app documentation
- VPN: Request from IT Support
- Security: See SECURITY.md for policies
