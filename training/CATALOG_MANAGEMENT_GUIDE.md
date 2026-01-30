# LSC Library System - Catalog Management Guide

**Read time: 20 minutes**

Complete guide to managing the library catalog: adding items, editing details, bulk operations, and search functionality in the Little Schitt Creek Library system.

---

## Table of Contents
1. [Catalog Overview](#catalog-overview)
2. [Adding New Catalog Items](#adding-new-catalog-items)
3. [Editing Item Details](#editing-item-details)
4. [Deleting Items](#deleting-items)
5. [Bulk Operations](#bulk-operations)
6. [Search and Filter](#search-and-filter)
7. [Item Metadata](#item-metadata)
8. [OverDrive Catalog Integration](#overdrive-catalog-integration)
9. [Inventory Management](#inventory-management)
10. [Troubleshooting](#troubleshooting)

---

## Catalog Overview

### What is the Catalog?

The library's complete record of all items available:
- Physical books
- Digital media (eBooks, audiobooks, movies, music)
- Equipment (laptops, hotspots, projectors)
- Special collections (rare books, archives)
- Serials and periodicals

### Catalog vs. Inventory

**Catalog Record**: Information about an item
- Title, author, ISBN
- Description, publication info
- Subject categories, keywords
- Call number, location

**Inventory**: Physical copies/instances
- Individual copy of a book
- Barcode and condition
- Current checkout status
- Location in library

**Example**:
```
Catalog Record:
- Title: The Great Gatsby
- Author: F. Scott Fitzgerald
- ISBN: 9780743273565

Inventory:
- Copy 1: Barcode 2024001, Good condition, Adult section
- Copy 2: Barcode 2024002, Needs repair, Repair room
- Copy 3: Barcode 2024003, Available, Young adult section
```

### Item Types

The system manages these item types:

| Type | Description | Checkout Duration |
|------|-------------|-------------------|
| **Book** | Printed books, paperback, hardcover | 28 days |
| **eBook** | Digital books via OverDrive, Hoopla, etc | Simultaneous users limited |
| **Audiobook** | Audio format via Libby, Audiobooks.com | 28 days |
| **DVD/Blu-ray** | Movies, documentary, educational videos | 7 days |
| **CD/Album** | Music, podcasts, audiobooks | 14 days |
| **Equipment** | Laptops, hotspots, projectors, cameras | 1-7 days |
| **Periodical** | Magazines, newspapers, journals | 7 days (reference) |
| **Serial** | Ongoing series, collection subscriptions | 14 days |
| **Special Collection** | Archives, rare books, local history | Ask librarian |
| **Database Access** | Online subscriptions (non-circulating) | N/A |

---

## Adding New Catalog Items

### Method 1: Single Item with ISBN (Fastest)

Most efficient for common books:

1. **Navigation**: Click **Catalog** > **Add Item**
2. **Search existing catalog**:
   - Enter ISBN (barcode number)
   - Click **"Search External Sources"**
3. **System searches**:
   - Library of Congress database
   - ISBN databases
   - Returns matching records
4. **Select matching record**:
   - Verify title, author, publication date
   - Click **"Import Record"**
5. **Record populated automatically**:
   - Title, author, publisher
   - Description, ISBN, publication date
   - Subject categories
   - Call number (usually auto-assigned)
6. **Review and edit** if needed:
   - Verify all information correct
   - Add local notes if applicable
   - Set copy count
7. **Add item details**:
   - Barcode number
   - Copy number (1 of 3, etc)
   - Condition (new, good, fair, poor)
   - Location
   - Call number
8. **Click "Add Item to Catalog"**

**Time**: 1-2 minutes per item (if ISBN available)

### Method 2: Manual Item Creation

For items without ISBN or not in databases:

1. Click **Catalog** > **Add Item**
2. Click **"Manual Entry"** tab
3. **Enter item information**:

**Required Fields**:
- Title
- Item type (Book, eBook, DVD, etc)
- Publication date or year

**Recommended Fields**:
- Author(s)
- Publisher
- ISBN/ISSN if available
- Description (summary)
- Language

**Optional Fields**:
- Edition
- Number of pages
- Physical dimensions
- Illustrator, translator
- Series name/number

4. **Subject/Category**:
   - Click **"Add Subject"**
   - Search or browse categories:
     - Adult Fiction
     - Adult Non-Fiction
     - Young Adult
     - Children
     - Local History
   - Select applicable categories
   - Can add multiple

5. **Call Number**:
   - System auto-suggests based on category
   - Can edit if using different system
   - Example: "813.6 FIT" for adult fiction

6. **Click "Create Catalog Record"**

7. **Add inventory items** (physical copies):
   - Barcode number
   - Copy number
   - Condition
   - Location
   - Click **"Add Inventory Item"**

8. **Continue adding copies** as needed

**Time**: 5-10 minutes per item

### Method 3: ISBN Barcode Lookup

Using barcode scanner directly:

1. Click **Catalog** > **Add Item**
2. Have barcode scanner ready
3. Scan ISBN from item or barcode
4. System looks up in databases
5. If found: Returns record (same as Method 1)
6. If not found: Opens manual entry form with ISBN populated

**Time**: 2-3 minutes

### Adding Multiple Copies of Same Item

If purchasing multiple copies of one title:

1. Create catalog record (as above)
2. In **"Inventory Items"** section:
   - Enter first barcode
   - Click **"Add Inventory Item"**
   - Repeat for each copy
   - Different barcode, same call number, same location

**Bulk option for exact duplicates**:
1. Click **"Duplicate Copy"** button
2. Specify number of copies needed (e.g., 5)
3. System auto-generates sequential barcodes
4. Add starting barcode number
5. Click **"Create All"**

---

## Editing Item Details

### Quick Edit (Individual Field)

Edit single field without opening full form:

1. Open catalog record
2. Click on field you want to edit
3. Field becomes editable
4. Make change
5. Press Tab or click outside field
6. **Auto-saves** (no button needed)

**Editable fields**:
- Title
- Author
- Publication date
- Description
- Call number
- Location
- Condition
- Availability status

### Full Edit (Multiple Fields)

Edit multiple fields or make detailed changes:

1. Open catalog record
2. Click **"Edit Record"** button
3. Full edit form opens
4. Make changes to any fields
5. Scroll to bottom
6. Click **"Save Changes"**
7. Confirmation message appears
8. **Change history logged** with date/staff member

### Edit Inventory Items

Change details of specific copy:

1. Open catalog record
2. Scroll to **"Inventory Items"** section
3. Click on specific copy (barcode)
4. Edit options:
   - Barcode number
   - Copy number
   - Condition
   - Location (shelf location)
   - Status (Available/Checked Out/Missing/Repair)
5. Click **"Save"**

### Change Item Condition

Track item wear and tear:

1. Open inventory item
2. Click **"Condition"** field
3. Select from options:
   - **New**: Never used
   - **Good**: Minor wear, fully functional
   - **Fair**: Noticeable wear, still usable
   - **Poor**: Significant damage, may need repair
   - **Repair Needed**: Out of circulation
5. Click **"Update"**
6. System tracks condition history

**When to mark for repair**:
- Water damage
- Torn pages
- Broken spine
- Stained or marked
- Missing dust jacket
- Non-functional digital access

### Mark Item Missing

If item cannot be located during inventory:

1. Open inventory item
2. Click **"Status"** dropdown
3. Select **"Missing"**
4. Reason options:
   - Possible theft
   - Lost during reshelving
   - Misplaced in storage
   - Never returned (assume lost)
5. Click **"Save"**
6. Item no longer shows as available
7. Can be marked "Found" later if rediscovered

---

## Deleting Items

### When to Delete Items

**Delete catalog record when**:
- Duplicate/erroneous entries created
- Item never actually acquired
- Item fundamentally wrong information

**Do NOT delete when**:
- Item damaged (mark for repair instead)
- Item outdated (keep for historical reference)
- Item unpopular (keep for collection completeness)
- Item still in collection somewhere

### Delete Inventory Item (Single Copy)

Remove one copy while keeping catalog record:

1. Open catalog record
2. Find inventory item to remove
3. Click **"Delete Copy"** button
4. Confirm deletion
5. System asks: "Why are you deleting?"
   - Options: Lost, Damaged beyond repair, Withdrawn from collection
   - Add comments if needed
6. Click **"Confirm Delete"**
7. Copy removed from circulation
8. **Deletion logged** for audit trail

### Delete Entire Catalog Record

Remove title completely from system:

1. Open catalog record
2. Click **"Delete Record"** button
3. **Strong warning appears**:
   - "This will delete the entire record and all inventory items"
   - "This action cannot be undone"
   - "All checkout history associated will remain"
4. Enter reason (required):
   - "Duplicate record"
   - "Never acquired"
   - "System error"
   - etc.
5. Supervisor approval required
6. Click **"Yes, Delete Permanently"**
7. Record completely removed

**Note**: Supervisor can only delete within 30 days. After 30 days, requires admin approval.

---

## Bulk Operations

### Bulk Edit Multiple Items

Change details for many items at once:

1. **Navigation**: Click **Catalog** > **Bulk Operations**
2. **Select items**:
   - Click **"Add Search Criteria"**
   - Filter by:
     - Subject/category
     - Location
     - Publication date range
     - Condition
     - Item type
   - Results show matching items
   - Select all or choose specific items
3. **Choose action**:
   - **Change Location**: Move items to different shelf/section
   - **Update Condition**: Mark multiple items (e.g., "Fair")
   - **Add Tags/Keywords**: Batch add subject terms
   - **Adjust Price/Value**: Update item cost for inventory
4. **Enter new values**
5. **Preview changes**
6. Click **"Apply to All"**
7. System processes bulk update
8. **Report shows**:
   - Number successfully updated
   - Any errors or conflicts
   - Estimated time for processing

### Bulk Import Items

Add many items from spreadsheet:

1. Click **Catalog** > **Bulk Import**
2. **Prepare spreadsheet** (CSV or Excel) with columns:
   - ISBN, Title, Author, Publisher, Pub Date
   - Item Type, Call Number, Location, Barcode
   - Condition, Price, Copy Number

3. **Template download**:
   - Click **"Download Template"**
   - Ensure format correct

4. **Upload file**:
   - Click **"Choose File"**
   - Select your spreadsheet
   - Click **"Upload"**

5. **Validation**:
   - System checks:
     - Required fields present
     - ISBN format valid
     - No duplicate barcodes
     - Item types recognized
   - Shows validation report

6. **Preview**:
   - Review items to be imported
   - Shows how many will be added
   - Shows any warnings

7. **Import**:
   - Click **"Import Items"**
   - System processes (takes time for large batches)
   - Shows progress bar

8. **Report**:
   - Download import report
   - Shows successful imports (usually green)
   - Shows errors/conflicts (usually red)
   - Can retry failed imports

**Bulk import tips**:
- Verify all barcodes unique BEFORE importing
- ISBN lookup more reliable than manual data
- Test with small batch first (10 items)
- Run during off-hours for large imports (>1000 items)

### Bulk Delete Items

Remove multiple items systematically:

1. Click **Catalog** > **Bulk Operations**
2. Create filter to select items:
   - Condition = "Poor"
   - OR Status = "Missing"
   - OR Date added is very old
3. Review results
4. Click **"Delete Selected"**
5. System asks for confirmation
6. Shows audit log entry for each deletion

---

## Search and Filter

### Basic Catalog Search

For patron or staff searches:

1. **Navigation**: Click **Catalog** > **Search Catalog**
2. **Search options**:
   - Title (type partial or full title)
   - Author (first or last name works)
   - ISBN/Barcode (exact match required)
   - Subject/Category

3. **Search behavior**:
   - Searches across all fields
   - Partial matches work ("harry" finds "harry potter")
   - Case-insensitive
   - Results sorted by relevance

4. **Results show**:
   - Title, author, publication date
   - Available copies (green indicator)
   - Item type icon
   - Call number
   - Click to view full details

### Advanced Search

More precise filtering:

1. Click **Catalog** > **Advanced Search**
2. **Filter options**:
   - **Item Type**: Book, eBook, DVD, etc
   - **Subject**: Multiple selections allowed
   - **Publication Date Range**: "Published between 2020-2024"
   - **Language**: English, Spanish, French, etc
   - **Publisher**: Specific publisher
   - **Audience**: Adult, Teen, Children, All ages
   - **Availability**: Available now, Checked out, On hold
   - **Location**: Specific shelf/branch
   - **Rating/Reviews**: 4+ stars, etc (if enabled)

3. **Combine filters**:
   - All selected filters applied (AND logic)
   - Narrows results significantly

4. **Results**:
   - Sort by: Relevance, Title, Author, Pub Date
   - Shows matching items
   - Can export results

### Full-Text Search

Search across all item data:

1. Click **Catalog** > **Full-Text Search**
2. Enter search term
3. Searches:
   - Title
   - Author
   - Description/Summary
   - Subject tags
   - Publisher
   - Location notes
   - All metadata

4. Results show which field matched

### Search Tips

**For most effective searches**:

| Goal | Search For | Example |
|------|-----------|---------|
| Find exact title | Full title | "The Great Gatsby" |
| Find by author | Last name or full name | "Fitzgerald" or "F. Scott Fitzgerald" |
| Find by subject | Subject term | "Mystery" or "Science Fiction" |
| Find by ISBN | Exact ISBN | "9780743273565" |
| Find series | Series name | "Harry Potter" (finds all books) |
| Find by condition | Use advanced filters | Condition = "Good" |
| Find by location | Use advanced filters | Location = "Adult Fiction" |

---

## Item Metadata

### Complete Item Record Fields

**Basic Information**:
- Title (required)
- Subtitle
- Author(s) (required for books)
- Editor
- Illustrator
- Translator

**Publication Information**:
- Publisher
- Publication date (required)
- Place of publication
- ISBN/ISSN
- Edition

**Physical Description**:
- Item type (required)
- Language
- Number of pages
- Dimensions
- Weight
- Format (hardcover, paperback, etc)

**Subject & Classification**:
- Dewey Decimal Call Number
- Subject headings (multiple)
- Keywords/tags
- Target audience (Adult/Teen/Children)
- Genre

**Descriptive Information**:
- Summary/description
- Table of contents (for books)
- ISBN barcode location
- Price/value for insurance
- Acquisition source

**Digital Information** (for eBooks/Media):
- URL/access link
- Platform (OverDrive, Hoopla, etc)
- Simultaneous users allowed
- License terms
- DRM protection status

**Inventory Information**:
- Call number
- Location in library
- Barcode number
- Copy number
- Condition
- Date acquired
- Replacement cost

**System Information**:
- Date added to catalog
- Date last modified
- Modified by (staff member)
- Checkout count
- Last checkout date
- Popularity score

### Finding Call Numbers

Call numbers organize items on shelf:

**Dewey Decimal System** (most common in public libraries):
```
000-099: Computer & Information Sciences
100-199: Philosophy & Psychology
200-299: Religion
300-399: Social Sciences (includes 340s Law, 350s Admin)
400-499: Language
500-599: Natural Sciences & Math
600-699: Technology
700-799: Arts & Recreation
800-899: Literature
900-999: History & Geography

900-999 commonly organized by:
900-909: World History
910-919: Geography & Travel
920-929: Biography (often "BIO" + first 3 letters of last name)
930-999: History by region
```

**Fiction Shelving**:
- Usually "FIC" or "F"
- Followed by first 3 letters of author's last name
- Example: "FIC FIT" for F. Scott Fitzgerald

**System auto-assigns** when you select category:
- Select "Adult Fiction"  System assigns "FIC"
- Select "Science Fiction"  System suggests "813.6"
- Can override if needed

---

## OverDrive Catalog Integration

### OverDrive in the Catalog

OverDrive is a digital content service that provides eBooks, audiobooks, and other digital media. These items are integrated into the library's catalog and function alongside physical materials.

### OverDrive Holdings and Synchronization

**How OverDrive items appear in the catalog**:

1. **Catalog Display**: OverDrive items appear in search results just like physical books
   - Marked with a digital icon or "eBook/Audiobook" label
   - Show availability status
   - Display platform information

2. **Automatic Synchronization**: OverDrive holdings are automatically synchronized with the library catalog
   - Happens on a scheduled basis (usually daily)
   - Ensures availability data stays current
   - Updates copy counts and hold queues
   - No manual staff action required

3. **Patrons and Staff**: Can search for OverDrive items using the same search tools as physical materials

### Patron Holds and Notifications on OverDrive Items

When patrons place holds on OverDrive items:

1. **Holds System**: Works similarly to physical item holds
   - Patrons can view hold queue position
   - Automatic notification when item becomes available

2. **Automatic Notifications**: Patrons will receive automatic notifications when items become available
   - Sent to their email if notifications are enabled in preferences
   - Notification includes checkout instructions and link to item
   - Staff do not need to send these manually

3. **Hold Expiration**: If patrons don't act on available holds, they may expire according to system settings
   - Patrons receive reminders before holds expire
   - Automatic system notifications keep patrons informed

### Due Date Reminders for OverDrive Checkouts

**Automatic reminder system**:

1. **Before Due Date**: Patrons receive reminder emails automatically before checkouts expire
   - Reminder timing follows system settings (typically 1-3 days before expiration)
   - Includes due date and renewal instructions
   - Applies to all OverDrive items (eBooks, audiobooks, etc.)

2. **No Staff Involvement**: These reminders are automatic system-generated messages
   - Staff don't need to send manual reminders
   - Patrons see them as coming from the library system

3. **Easy Renewal**: Reminders include instructions for renewing items if available

### What Catalog Staff Should Know

- OverDrive items sync automatically with the catalog
- Hold notifications happen automatically without staff action
- Patrons can access items immediately when holds are ready
- The system handles all notification communication
- Regular catalog maintenance (weeding, editing) doesn't affect OverDrive integration

---

## Inventory Management

### Physical Inventory Count

Regular inventory to verify all items still in collection:

1. **Navigation**: Click **Catalog** > **Inventory Management** > **Start Count**
2. **Select location** (e.g., "Adult Fiction Section")
3. **Choose method**:
   - **Barcode Scanning**: Scan each item as you encounter it
   - **Manual Entry**: Type barcode numbers
4. **Go through shelf**:
   - Scan/enter each barcode in order
   - System records items found
5. **After completing location**:
   - Click **"End Count"**
   - System compares items found vs. items in system
   - Shows discrepancies:
     - Items in system but not found (possibly missing)
     - Items found but not in system (possibly mis-shelved or new acquisitions)
6. **Resolve discrepancies**:
   - Missing items: Mark as "Missing" in system
   - Mis-shelved items: Update location
   - New items: Add to system
7. **Save inventory count report**

### Item Location Adjustment

Move items between locations:

1. Open item record
2. Click **"Change Location"**
3. Select new location:
   - Section (Adult Fiction, Young Adult, Reference)
   - Shelf (A1, A2, B1, etc if specific)
   - Branch (if multiple branch system)
4. Click **"Update Location"**
5. System logs the move

**Bulk location change**:
1. Select multiple items
2. Click **"Change Location"** button
3. All selected items moved at once

### Item Condition Tracking

Monitor condition over time:

1. Each time item returned in condition:
   - Staff notes condition
   - System records date and staff member

2. View condition history:
   - Click item
   - Click **"Condition History"** tab
   - Shows all condition assessments with dates
   - Track deterioration over time

3. Triggers for action:
   - If marked "Poor"  Send to repair
   - If deteriorates rapidly  Evaluate if worth keeping
   - If consistently "Good"  High-quality item, consider adding more copies

---

## Troubleshooting

### Common Catalog Issues

**Problem: ISBN search returns no results**

**Solutions**:
1. Verify ISBN is correct (check item or barcode)
2. ISBN may be for different edition
3. Try searching by title instead
4. Item may be too new (not in databases yet)
5. Item may be rare or self-published
6. Use manual entry if available

---

**Problem: Duplicate catalog records exist**

**Solutions**:
1. Search for title (you'll see both)
2. Compare records side-by-side
3. Keep most complete record
4. Move inventory items from duplicate to main record:
   - Open incomplete record
   - Click **"Merge With"**
   - Select correct record
   - Select which inventory items to move
   - Click **"Merge"**
5. Delete incomplete record

---

**Problem: Item barcode scans incorrectly**

**Solutions**:
1. Check barcode for damage/smudges (clean)
2. Try scanning at different angle
3. Verify barcode matches item (may have wrong sticker)
4. Try manual entry of barcode number
5. Check if barcode is for different item type (DVD vs Book)

---

**Problem: Call number seems wrong**

**Solutions**:
1. Compare with other items in category (should be close)
2. Check if category selected correctly
3. Library may use custom system (ask supervisor)
4. Can manually override auto-generated call number
5. Verify against library's classification policy

---

**Problem: Bulk import failed with errors**

**Solutions**:
1. Download error report
2. Review which rows failed
3. Common issues:
   - Duplicate barcodes in spreadsheet
   - Missing required fields (title, publication date)
   - Invalid ISBN format
   - Unknown item type
4. Fix errors in spreadsheet
5. Re-upload or manually add failed items

---

**Problem: Item shows as "Available" but not on shelf**

**Solutions**:
1. Item may be in processing (recently returned)
2. Check if item marked "Missing"
3. Item may be in repair room
4. Item may have been checked out again
5. Check with supervisor/search shelf physically
6. Update item status if item is truly missing

---

## Best Practices

### Data Quality
- **Verify ISBN before importing** - Prevents bad data
- **Use consistent call numbers** - Matches library's system
- **Complete all required fields** - Ensures searchability
- **Spell-check author names** - Prevents confusion
- **Use standard terminology** - Subjects and categories

### Inventory Management
- **Barcode each physical item** - Enables circulation
- **Verify condition at acquisition** - Establish baseline
- **Regular physical counts** - Catch missing items early
- **Update locations accurately** - Patrons can find items
- **Remove damaged items promptly** - Maintain collection quality

### Collection Development
- **Monitor checkout statistics** - Identify popular items
- **Review weeding candidates** - Remove outdated items
- **Add related items** - If one book popular, add similar
- **Balance collection** - Different types, genres, audiences
- **Track acquisition sources** - Vendors, donations, etc

---

## Quick Reference: Common Item Types

```
BOOKS:
- Adult Fiction: "FIC" + author's last name
- Adult Non-Fiction: Dewey number (e.g., "641.5" for cooking)
- Young Adult: "YA" + author's last name
- Children: "J" for Juvenile + author's last name

MEDIA:
- DVD: "DVD" + title
- CD/Music: "CD" + artist name
- Audiobook: "AB" + author's last name

SPECIAL:
- eBook: Listed in digital catalog
- Reference: "REF" (non-circulating)
- Periodical: "PERIO" + publication name
- Equipment: "EQ" + item type (e.g., "EQ-LAPTOP")
```

---

**Version**: 1.0.0
**Last Updated**: January 21, 2026
**Status**: Ready for Staff

For related guides, see:
- CIRCULATION_GUIDE.md (checking items in/out)
- PATRON_MANAGEMENT_GUIDE.md (patron accounts)
- ADMIN_GUIDE.md (advanced catalog operations)
