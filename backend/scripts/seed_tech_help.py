#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed script for Tech Help Knowledge Base entries.

This script populates the knowledge base with common tech support topics
to reduce repetitive questions about basic computer tasks.
"""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.knowledge_base import KnowledgeEntry
from app.models.user import User


async def get_or_create_staff_user(db: AsyncSession) -> User:
    """Get or create a staff user for created_by references."""
    result = await db.execute(
        select(User).where(User.email == "staff@l30.org").limit(1)
    )
    staff = result.scalar_one_or_none()

    if not staff:
        # Try to get any staff user
        result = await db.execute(
            select(User).where(User.role == "STAFF").limit(1)
        )
        staff = result.scalar_one_or_none()

    if not staff:
        # Try admin
        result = await db.execute(
            select(User).where(User.role == "ADMIN").limit(1)
        )
        staff = result.scalar_one_or_none()

    return staff


async def seed_email_help(db: AsyncSession, staff_id: int):
    """Seed email-related help content."""
    print("Seeding email help content...")

    entries = [
        {
            "category": "tech_help",
            "title": "How to Create a Gmail Email Address",
            "content": """# Creating a Free Gmail Account

**Step 1: Go to Gmail**
- Open your web browser (Chrome, Firefox, Edge, Safari)
- Type **gmail.com** in the address bar
- Click "Create account"

**Step 2: Fill Out the Form**
- First name and last name
- Choose a username (this becomes your email: username@gmail.com)
- Create a strong password (at least 8 characters, mix of letters, numbers, symbols)
- Re-enter password to confirm

**Step 3: Add Your Phone Number**
- Enter your phone number (for security and password recovery)
- Google will text you a verification code
- Enter the code to verify

**Step 4: Complete Setup**
- Add recovery email (optional but recommended)
- Enter your birthday and gender
- Review and accept Google's Terms of Service
- Click "Next" and you're done!

**Tips:**
- Write down your email address and password in a safe place
- Set up 2-step verification for extra security
- Your Gmail also gives you access to YouTube, Google Drive, and other Google services

**Need Help?** Ask library staff to walk you through the process on one of our computers!
""",
            "tags": "email, gmail, google, account, registration, beginner",
            "is_featured": True,
        },
        {
            "category": "tech_help",
            "title": "How to Create an Outlook/Hotmail Email Address",
            "content": """# Creating a Free Outlook Email Account

**Step 1: Go to Outlook**
- Open your web browser
- Type **outlook.com** in the address bar
- Click "Create free account"

**Step 2: Choose Your Email Address**
- Type your desired email name
- Choose either **@outlook.com** or **@hotmail.com**
- Click "Next"

**Step 3: Create a Password**
- Create a strong password (at least 8 characters)
- Include uppercase, lowercase, numbers, and symbols
- Click "Next"

**Step 4: Add Your Name**
- Enter your first and last name
- This is how people will see your name when you send emails

**Step 5: Add Your Birthday and Country**
- Enter your date of birth
- Select your country/region
- Click "Next"

**Step 6: Verify Your Account**
- Microsoft will ask you to solve a puzzle (to prove you're human)
- Follow the instructions on screen

**Done!** You now have a free Outlook email address.

**Bonus:** Your Outlook account also works with Microsoft Office Online, OneDrive, and Skype!
""",
            "tags": "email, outlook, hotmail, microsoft, account, registration",
            "is_featured": True,
        },
        {
            "category": "tech_help",
            "title": "I Forgot My Email Password - What Do I Do?",
            "content": """# Recovering Your Email Password

## For Gmail:
1. Go to **gmail.com**
2. Click "Forgot password?"
3. Enter your email address
4. Google will ask how you want to recover:
   - **Text message** to your phone (fastest)
   - **Phone call** to your phone
   - **Recovery email** if you set one up
5. Enter the code you receive
6. Create a new password
7. Write it down in a safe place!

## For Outlook/Hotmail:
1. Go to **outlook.com**
2. Click "Can't access your account?"
3. Select "I forgot my password"
4. Enter your email address
5. Choose recovery method:
   - Text or call your phone
   - Use recovery email
   - Answer security questions
6. Follow instructions to reset password

## For Yahoo:
1. Go to **yahoo.com**
2. Click "Sign in"
3. Click "Forgot username or password?"
4. Enter your email or phone number
5. Verify your identity (text, call, or recovery email)
6. Create new password

## Important Tips:
- **Always set up recovery options** when creating an account (phone number, backup email)
- **Write down passwords** in a safe place at home
- **Use a password manager** like LastPass or 1Password (ask staff for help!)
- **Don't use the same password** for everything

## Can't Recover Your Account?
- Come to the library and ask staff for help
- We can help you create a NEW email account if needed
- Bring photo ID if you need to contact the email provider directly
""",
            "tags": "password, forgot, recovery, reset, gmail, outlook, yahoo",
            "is_featured": True,
        },
    ]

    for entry_data in entries:
        # Check if entry already exists
        result = await db.execute(
            select(KnowledgeEntry).where(
                KnowledgeEntry.category == entry_data["category"],
                KnowledgeEntry.title == entry_data["title"]
            )
        )
        existing = result.scalar_one_or_none()

        if not existing:
            entry = KnowledgeEntry(
                **entry_data,
                added_by_id=staff_id,
                added_by_name="Tech Help Team"
            )
            db.add(entry)
            print(f"  Created: {entry_data['title']}")
        else:
            print(f"  Already exists: {entry_data['title']}")

    await db.commit()


async def seed_basic_computer_skills(db: AsyncSession, staff_id: int):
    """Seed basic computer skills content."""
    print("Seeding basic computer skills content...")

    entries = [
        {
            "category": "tech_help",
            "title": "Computer Basics: Using a Mouse and Keyboard",
            "content": """# Basic Computer Skills

## Using a Mouse
- **Left Click**: Select items, click buttons, open programs
- **Right Click**: Shows options menu
- **Double Click**: Opens files and programs (two quick left clicks)
- **Scroll Wheel**: Move up and down on pages

**Practice Tip:** Try playing Solitaire to practice mouse skills!

## Keyboard Basics
- **Enter/Return**: Submit or "OK"
- **Backspace**: Delete what you just typed
- **Delete**: Remove text in front of cursor
- **Shift**: Hold for capital letters or symbols
- **Caps Lock**: Types ALL CAPITALS (press again to turn off)
- **Tab**: Move to next field in a form
- **Arrow Keys**: Move cursor up, down, left, right

## Common Shortcuts (hold Ctrl and press letter):
- **Ctrl + C**: Copy
- **Ctrl + V**: Paste
- **Ctrl + X**: Cut
- **Ctrl + Z**: Undo
- **Ctrl + S**: Save
- **Ctrl + P**: Print

On Mac, use **Command (⌘)** instead of Ctrl.

**Come to the library!** We offer free computer basics classes. Ask at the desk for the schedule.
""",
            "tags": "computer, basics, mouse, keyboard, beginner, shortcuts",
            "is_featured": False,
        },
        {
            "category": "tech_help",
            "title": "How to Connect to WiFi",
            "content": """# Connecting to WiFi

## On Windows:
1. Look for the **WiFi icon** in bottom right corner (looks like radio waves)
2. Click the WiFi icon
3. Find the network name (like "Library_Guest" or "LSC_Public")
4. Click the network name
5. Click "Connect"
6. Enter password if required
7. Check "Connect automatically" if you want to auto-connect next time

## On Mac:
1. Click the **WiFi icon** in top right corner
2. Click "Turn Wi-Fi On" if it's off
3. Select the network from the list
4. Enter password if required
5. Click "Join"

## On Phone/Tablet (Android):
1. Open **Settings**
2. Tap "Wi-Fi" or "Connections"
3. Turn WiFi ON
4. Tap the network name
5. Enter password
6. Tap "Connect"

## On iPhone/iPad:
1. Open **Settings**
2. Tap "Wi-Fi"
3. Turn WiFi ON
4. Tap the network name
5. Enter password
6. Tap "Join"

## Library WiFi:
- **Network Name**: Ask staff (usually "LSC_Public" or "Library_Guest")
- **Password**: Ask library staff or look for posted signs
- **Free to use** - no library card needed!
- **Time limits may apply** during busy times

## Troubleshooting:
- Make sure WiFi is turned ON
- Make sure you're close enough to the router
- Try "forgetting" the network and reconnecting
- Restart your device
- Ask library staff for help!
""",
            "tags": "wifi, wireless, internet, connection, network",
            "is_featured": False,
        },
        {
            "category": "tech_help",
            "title": "How to Print from a Library Computer",
            "content": """# Printing at the Library

## Step 1: Open Your Document
- Open the file you want to print (Word, PDF, webpage, etc.)

## Step 2: Click Print
- **Method 1**: Press **Ctrl + P** on keyboard
- **Method 2**: Click **File** menu → **Print**

## Step 3: Print Settings
- **Number of copies**: How many copies do you want?
- **Pages**: All pages or specific pages (example: 1-5, or just page 3)
- **Color or Black & White**: Color costs more
- **Double-sided**: Save paper by printing on both sides

## Step 4: Click Print
- Your document goes to the print queue
- Go to the **circulation desk** or **print release station**
- Staff will release your print job
- Pay for printing if required

## Printing Costs (Check with your library):
- **Black & White**: Usually 10-25 cents per page
- **Color**: Usually 50 cents - $1 per page
- Some libraries offer free printing for job seekers or students

## Tips:
- **Preview before printing** to avoid wasting paper
- **Print to PDF first** if you just need a digital copy
- **Use "Print Selection"** to print only highlighted text
- **Ask staff** before printing many pages

## Can't Print?
Common problems:
- Wrong printer selected (select library printer from list)
- Document not supported (try saving as PDF first)
- Printer out of paper or ink (tell staff)
- Account issues (ask staff for help)
""",
            "tags": "printing, printer, library, computer, documents",
            "is_featured": False,
        },
    ]

    for entry_data in entries:
        result = await db.execute(
            select(KnowledgeEntry).where(
                KnowledgeEntry.category == entry_data["category"],
                KnowledgeEntry.title == entry_data["title"]
            )
        )
        existing = result.scalar_one_or_none()

        if not existing:
            entry = KnowledgeEntry(
                **entry_data,
                added_by_id=staff_id,
                added_by_name="Tech Help Team"
            )
            db.add(entry)
            print(f"  Created: {entry_data['title']}")
        else:
            print(f"  Already exists: {entry_data['title']}")

    await db.commit()


async def seed_internet_safety(db: AsyncSession, staff_id: int):
    """Seed internet safety content."""
    print("Seeding internet safety content...")

    entries = [
        {
            "category": "tech_help",
            "title": "Staying Safe Online: Internet Safety Tips",
            "content": """# Internet Safety Guide

## Protecting Your Personal Information
**NEVER share online:**
- Social Security Number
- Credit card or bank account numbers
- Full date of birth
- Home address
- Passwords

**Be careful sharing:**
- Phone number
- Email address
- Photos of your home or car (may show address)

## Recognizing Scams

### Email Scams (Phishing):
- **"Your account has been suspended"** - Don't click! Log in directly to website instead
- **"You won a prize!"** - If you didn't enter, you didn't win
- **Urgent requests for money** - Even if it looks like it's from a friend, verify first
- **Poor grammar or spelling** - Real companies proofread their emails

### Phone Scams:
- **"IRS calling"** - IRS doesn't call you; they send letters
- **"Tech Support"** - Microsoft/Apple won't call about viruses
- **"Grandparent scam"** - "Grandma, it's me, I need bail money!" - Verify by calling back
- **Caller ID can be faked** - Don't trust it

### Red Flags:
- Pressure to act NOW
- Requests for gift cards or wire transfers
- Too good to be true deals
- Requests for remote access to your computer

## Password Safety
**Creating Strong Passwords:**
- At least 12 characters long
- Mix of uppercase, lowercase, numbers, symbols
- Don't use: name, birthday, "password", "123456"
- Use different passwords for different sites

**Password Tips:**
- Write them in a notebook at home (not on your computer!)
- Use a password manager (ask staff for recommendations)
- Never share passwords, even with family
- Change passwords if you think they've been compromised

## Safe Browsing
- Look for **https://** and padlock icon before entering personal info
- Don't click suspicious links in emails
- Keep software and antivirus updated
- Log out when done, especially on shared computers
- Clear browser history on public computers

## Social Media Safety
- Limit who can see your posts (use privacy settings)
- Don't accept friend requests from strangers
- Think before you post - it's public and permanent
- Don't share your location in real-time

## What To Do If You're Scammed
1. **Don't panic** - you're not alone
2. **Stop communicating** with the scammer
3. **Report it**:
   - FTC: reportfraud.ftc.gov
   - FBI: ic3.gov
   - Local police
4. **Change passwords** for affected accounts
5. **Monitor bank/credit accounts** for unauthorized charges
6. **Come to the library** - we can help you report it and secure your accounts

## Free Classes
Ask library staff about our Internet Safety workshops!
""",
            "tags": "safety, security, scams, phishing, privacy, passwords, fraud",
            "is_featured": True,
        },
        {
            "category": "tech_help",
            "title": "How to Spot Fake Websites and Phishing Emails",
            "content": """# Identifying Fake Websites and Phishing

## Fake Websites - Warning Signs:

### Check the URL (Web Address):
- **Real**: https://www.bankofamerica.com
- **Fake**: https://www.bankofamerica-security.com (extra words)
- **Fake**: https://www.bankofam3rica.com (letters replaced with numbers)
- **Fake**: http://bankofamerica.xyz (wrong ending - should be .com)

**Always look for:**
- **https://** (the "s" means secure)
- **Padlock icon** in address bar
- **Exact spelling** of company name

### Other Red Flags:
- Poor design or lots of typos
- Demands for immediate payment
- Offers that seem too good to be true
- Requests for unusual payment (gift cards, cryptocurrency)

## Phishing Emails - How to Spot Them:

### Common Phishing Tactics:
1. **Fake Urgency**: "Account will be closed in 24 hours!"
2. **Scare Tactics**: "Suspicious activity detected!"
3. **Too Good to Be True**: "You've won $1 million!"
4. **Impersonation**: Looks like it's from Amazon, IRS, your bank

### Red Flags in Emails:
- ❌ Generic greeting ("Dear Customer" instead of your name)
- ❌ Misspellings and poor grammar
- ❌ Mismatched email addresses (sender says "Amazon" but email is from "amaz0n-security@gmail.com")
- ❌ Asks for personal information
- ❌ Suspicious links or attachments

### How to Check Links BEFORE Clicking:
**On computer:**
- Hover your mouse over the link (don't click!)
- Look at bottom left of browser - it shows real URL
- If it looks suspicious, don't click!

**On phone:**
- Hold your finger on the link
- A preview box pops up showing the real URL

## What to Do If You Get a Phishing Email:

### ✅ DO:
- Delete it immediately
- Report as spam/phishing
- If it claims to be from your bank, log into your bank's website DIRECTLY (type the address yourself)
- Forward to: spam@uce.gov (Federal Trade Commission)

### ❌ DON'T:
- Click any links
- Download attachments
- Reply to the email
- Call phone numbers in the email

## Real-World Examples:

### Fake IRS Email:
- ❌ "You have a tax refund waiting. Click here to claim."
- ✅ Reality: IRS sends letters, not emails

### Fake Package Delivery:
- ❌ "Package delivery failed. Update your address: [link]"
- ✅ Reality: Check your actual USPS/UPS/FedEx account directly

### Fake Tech Support:
- ❌ "Your computer has a virus! Call this number now!"
- ✅ Reality: Real antivirus software doesn't send emails like this

## When in Doubt:
1. **Don't click** anything in the email
2. **Go directly** to the company's website (type it yourself)
3. **Call** the company using a phone number from their official website
4. **Ask library staff** - we can help you verify if something is real

**Remember**: Legitimate companies will NEVER ask for passwords, credit cards, or Social Security numbers via email!
""",
            "tags": "phishing, scams, fake websites, email scams, fraud, security",
            "is_featured": True,
        },
    ]

    for entry_data in entries:
        result = await db.execute(
            select(KnowledgeEntry).where(
                KnowledgeEntry.category == entry_data["category"],
                KnowledgeEntry.title == entry_data["title"]
            )
        )
        existing = result.scalar_one_or_none()

        if not existing:
            entry = KnowledgeEntry(
                **entry_data,
                added_by_id=staff_id,
                added_by_name="Tech Help Team"
            )
            db.add(entry)
            print(f"  Created: {entry_data['title']}")
        else:
            print(f"  Already exists: {entry_data['title']}")

    await db.commit()


async def seed_video_calls_and_modern_tech(db: AsyncSession, staff_id: int):
    """Seed video calling and modern tech content."""
    print("Seeding video calls and modern tech content...")

    entries = [
        {
            "category": "tech_help",
            "title": "How to Join a Zoom Video Call",
            "content": """# Joining a Zoom Meeting (Step-by-Step)

## Before the Meeting:
**You'll need:**
- Computer with camera and microphone (or smartphone/tablet)
- Internet connection
- Meeting link or Meeting ID from host

## Option 1: Join from Email Link (Easiest!)
1. Check your email for the Zoom meeting invitation
2. Click the blue **"Join Zoom Meeting"** link
3. If asked, click "Open Zoom" or "Launch Meeting"
4. First time? Zoom will download automatically
5. Wait for host to let you in

## Option 2: Join with Meeting ID
1. Go to **zoom.us/join** in web browser
2. Enter the **Meeting ID** (9-11 digit number)
3. Click **"Join"**
4. Enter your name when asked
5. Enter password if required

## When You Join:
- Camera icon: Click to turn video on/off
- Microphone icon: Click to mute/unmute yourself
- **Best practice**: Start with video and mic OFF until you're ready

## During the Meeting:
- **Mute yourself** when not speaking (avoids background noise)
- **Unmute to talk**: Click microphone icon
- **Turn on video**: Click camera icon
- **Chat**: Click "Chat" button to type messages
- **Raise hand**: Click "Reactions" → "Raise Hand" to ask a question

## Ending the Call:
- Click red **"Leave Meeting"** button
- Click **"Leave Meeting"** to confirm
- You can close the Zoom window

## Troubleshooting:
**Can't hear anyone:**
- Check your volume is up
- Click arrow next to microphone icon → select correct speaker

**They can't hear you:**
- Click arrow next to microphone icon → select correct microphone
- Make sure you're not muted

**No video showing:**
- Click arrow next to camera icon → select correct camera
- Check if camera is covered or has a privacy shutter

## Tips for Better Video Calls:
- Sit facing a window or light source (don't sit with window behind you)
- Position camera at eye level
- Minimize background noise
- Wear headphones to reduce echo
- Test your setup before important calls

**Need help?** Ask library staff to help you join your first Zoom call!
""",
            "tags": "zoom, video call, online meeting, telehealth, virtual",
            "is_featured": True,
        },
        {
            "category": "tech_help",
            "title": "Downloading and Saving Files from the Internet",
            "content": """# How to Download and Find Files

## Downloading a File:
1. Click the **download link** or **download button**
2. Your browser may ask "Save" or "Open"
   - **Save**: Keeps the file on your computer
   - **Open**: Opens immediately (may not save)
3. Choose **"Save"** (or "Save As")
4. Choose where to save it (see below)
5. Click **"Save"**
6. Wait for download to finish

## Where Did My File Go?

### Default Download Location:
**Windows**: C:\\Users\\YourName\\Downloads
**Mac**: Finder → Downloads folder

### Finding Downloaded Files:
**Method 1 - Download Button:**
- Look for **download arrow icon** in browser (top right)
- Click it to see recent downloads
- Click file name to open
- Click folder icon to see where it's saved

**Method 2 - File Explorer (Windows):**
1. Click **folder icon** on taskbar
2. Click **"Downloads"** on left side
3. Look for your file (sorted by date, newest first)

**Method 3 - Finder (Mac):**
1. Click **Finder** icon
2. Click **"Downloads"** in sidebar
3. Files are sorted by date

## Organizing Your Downloads:
- Don't let Downloads folder get messy!
- Create folders: Documents, Photos, Music, etc.
- Move files from Downloads to proper folders
- Delete files you don't need anymore

## Common File Types:
- **.pdf** - Documents (need PDF reader)
- **.docx** - Microsoft Word document
- **.xlsx** - Excel spreadsheet
- **.jpg or .png** - Photos/images
- **.zip** - Compressed folder (needs to be "unzipped")
- **.exe** - Program installer (Windows) - be careful!

## Safety Tips:
⚠️ **Before downloading:**
- Only download from trusted websites
- Be careful with .exe files (can contain viruses)
- Use antivirus software
- If unsure, ask library staff first!

## Scanning Downloaded Files:
- Right-click file
- Choose "Scan with [Antivirus Name]"
- Wait for scan to complete

## Need Help?
Ask library staff to show you how to download and find files!
""",
            "tags": "download, files, saving, downloads folder, internet, browser",
            "is_featured": False,
        },
    ]

    for entry_data in entries:
        result = await db.execute(
            select(KnowledgeEntry).where(
                KnowledgeEntry.category == entry_data["category"],
                KnowledgeEntry.title == entry_data["title"]
            )
        )
        existing = result.scalar_one_or_none()

        if not existing:
            entry = KnowledgeEntry(
                **entry_data,
                added_by_id=staff_id,
                added_by_name="Tech Help Team"
            )
            db.add(entry)
            print(f"  Created: {entry_data['title']}")
        else:
            print(f"  Already exists: {entry_data['title']}")

    await db.commit()


async def main():
    """Main seed function."""
    print("=" * 60)
    print("Seeding Tech Help Content")
    print("=" * 60)

    async with AsyncSessionLocal() as db:
        try:
            # Get staff user
            staff = await get_or_create_staff_user(db)
            if not staff:
                print("ERROR: No staff user found. Please create a staff user first.")
                return

            staff_id = staff.id
            print(f"Using staff user: {staff.email}\n")

            # Seed all categories
            await seed_email_help(db, staff_id)
            await seed_basic_computer_skills(db, staff_id)
            await seed_internet_safety(db, staff_id)
            await seed_video_calls_and_modern_tech(db, staff_id)

            print("\n" + "=" * 60)
            print("Tech help content seeded successfully!")
            print("=" * 60)
            print("\nCategories added:")
            print("  - Email (Gmail, Outlook, Password Recovery)")
            print("  - Basic Computer Skills (Mouse, Keyboard, WiFi, Printing)")
            print("  - Internet Safety (Scams, Phishing, Passwords)")
            print("  - Video Calls & Modern Tech (Zoom, Downloads)")

        except Exception as e:
            print(f"\nERROR during seeding: {e}")
            import traceback
            traceback.print_exc()
            await db.rollback()
            raise


if __name__ == "__main__":
    asyncio.run(main())
