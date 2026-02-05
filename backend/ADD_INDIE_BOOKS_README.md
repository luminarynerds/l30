# Add Indie Books Script

A comprehensive CLI tool for managing indie author books in the LSC (Little Schitt Creek Library System) database.

## Features

- **Interactive Single Book Entry**: Add books one at a time with guided prompts
- **Batch Import**: Load multiple books from a JSON file
- **Author Management**: Automatically create new authors or link to existing ones
- **Input Validation**: Ensures data integrity with validation checks
- **User Account Creation**: Automatically creates user accounts for new authors

## Installation

The script uses existing project dependencies (FastAPI, SQLAlchemy, asyncio). No additional packages need to be installed.

## Usage

### Basic Command

```bash
cd backend
python add_indie_books.py
```

### Main Menu Options

```
Options:
  1. Add a single book interactively
  2. Batch add books from JSON file
  3. List authors in the system
  4. Exit
```

## Method 1: Interactive Single Book Entry

Select option `1` from the main menu to add books interactively.

### Author Information

- **Email**: Author's email address (required, must be valid email format)
- **Pen Name**: Author's publishing name (required)
- **Full Name**: Author's legal name (optional, defaults to pen name)
- **Bio**: Short biography (optional)

If an author with the same email already exists, the script will reuse their profile.

### Book Information

- **Title**: Book title (required)
- **Description**: Book description/synopsis
- **Genre**: Choose from 15 available genres:
  - Fiction, Mystery, Romance, Science Fiction, Fantasy
  - Non-Fiction, Poetry, Biography, Local History, Self-Help
  - Children's, Young Adult, Horror, Thriller, Historical Fiction, Other
- **Content Rating**: Select from:
  - G, PG, PG13, R, NC17 (MPAA-style)
  - E, E10, T, M, AO (Gaming/Comic-style)
  - Explicit, Clean, Unrated, Not_Rated
- **Total Copies**: Number of available copies (default: 1)
- **Borrow Duration**: Days users can borrow the book (default: 14)
- **Content Warnings**: Comma-separated list of warnings (optional)
  - Examples: "Violence", "Strong language", "Adult themes"
- **ISBN**: International Standard Book Number (optional)
- **Subjects/Tags**: Comma-separated descriptive tags (optional)

### Example Interactive Session

```
--- Add Single Book ---

Author Information:
  Author email: jane.doe@example.com
  Author pen name (or nickname): Jane Doe
  Author full name: Jane Marie Doe
  Author bio: Writer and storyteller from the city
    ✓ Created user account: jane.doe@example.com
    ✓ Created author profile: Jane Doe

Book Information:
  Book title: Midnight at the Marina
  Description: A suspenseful tale of mystery and romance...

  Available genres:
    1. Fiction
    ...
    6. Non-Fiction
    ...
  Select genre (1-15): 1

  Available ratings: G, PG, PG13, R, NC17, E, E10, T, M, AO, Explicit, Clean, Unrated, Not_Rated
  Content rating (default: G): pg13
  Total copies available (default: 1): 3
  Borrow duration in days (default: 14): 21
  Content warnings (comma-separated, optional): Mystery, Suspense
  ISBN (optional): 978-1-23456-789-0
  Subjects/tags (comma-separated, optional): mystery, romance, thriller

  ✓ Created book: Midnight at the Marina
  ✓ Book saved to database
```

## Method 2: Batch Import from JSON

Select option `2` from the main menu to load books from a JSON file.

### JSON File Format

Create a JSON file with an array of book objects:

```json
[
  {
    "title": "Book Title",
    "author_email": "author@example.com",
    "author_pen_name": "Author Name",
    "author_full_name": "Author Full Legal Name",
    "author_bio": "Short biography",
    "description": "Book description",
    "genre": "Science Fiction",
    "content_rating": "pg13",
    "total_copies": 3,
    "borrow_duration_days": 21,
    "content_warnings": ["Violence", "Existential themes"],
    "subjects": ["science fiction", "aliens", "first contact"],
    "isbn": "978-1-23456-789-0",
    "total_borrows": 0
  }
]
```

### Required Fields

- `title`: Book title
- `author_email`: Author's email
- `author_pen_name`: Author's pen name
- `description`: Book description
- `genre`: Book genre

### Optional Fields

- `author_full_name`: Author's full legal name (defaults to pen_name)
- `author_bio`: Author biography
- `content_rating`: Content rating (default: "g")
- `total_copies`: Available copies (default: 1)
- `borrow_duration_days`: Borrow duration (default: 14)
- `content_warnings`: Array of warning strings (default: [])
- `subjects`: Array of subject tags (default: [])
- `isbn`: ISBN number (default: null)
- `total_borrows`: Initial borrow count (default: 0)

### Sample File

See `sample_indie_books.json` for a complete example with 5 sample books ready to import.

### Usage

```
Select option (1-4): 2
JSON file path: sample_indie_books.json

Loading books from sample_indie_books.json...

  ✓ Book 1: The Last Signal
    ✓ Created user account: alex.turner@example.com
    ✓ Created author profile: Alex Turner
  ✓ Book 2: Autumn in the Valley
    ...
  ✓ Successfully added 5 book(s) to database
```

## Method 3: List Authors

Select option `3` from the main menu to view all authors and their books.

```
--- Authors in System (5 total) ---

  • Alex Turner
    Bio: Indie author specializing in science fiction and speculative futures.
    Books: 2
      - The Last Signal
      - First Contact Protocol

  • Maria Santos
    Bio: Romance writer inspired by small-town love stories and family traditions.
    Books: 1
      - Autumn in the Valley

  ...
```

## Content Ratings Reference

### MPAA-Style Ratings
- **G**: General Audiences - All ages
- **PG**: Parental Guidance - Some material may not be suitable for children
- **PG13**: PG-13 - Parents Strongly Cautioned - Some material may be inappropriate for children under 13
- **R**: Restricted - Under 17 requires parent/guardian
- **NC17**: No one 17 and under admitted

### Gaming/Comic-Style Ratings
- **E**: Everyone
- **E10**: Everyone 10+
- **T**: Teen
- **M**: Mature
- **AO**: Adults Only

### Custom Ratings
- **Explicit**: Explicit content
- **Clean**: Clean/edited version
- **Unrated**: No rating assigned
- **Not_Rated**: Explicitly not rated

## Available Genres

1. Fiction
2. Mystery
3. Romance
4. Science Fiction
5. Fantasy
6. Non-Fiction
7. Poetry
8. Biography
9. Local History
10. Self-Help
11. Children's
12. Young Adult
13. Horror
14. Thriller
15. Historical Fiction
16. Other

## Error Handling

The script includes error handling for:

- Invalid email addresses
- Missing required fields
- Duplicate books (same title for same author)
- Invalid JSON formatting
- Invalid genre/rating selections
- Database connection errors

When an error occurs, you can:
- Correct the input and try again
- Skip to the next book (in batch mode)
- Exit and try again later

## Default Values

When adding books interactively, defaults are available for:

| Field | Default |
|-------|---------|
| Genre | Other |
| Content Rating | G |
| Total Copies | 1 |
| Borrow Duration | 14 days |
| Content Warnings | None |
| ISBN | None |
| Author Full Name | Uses Pen Name |
| Author Bio | Empty |

## Database Considerations

- **Automatic User Creation**: New author accounts are created with email verification enabled and default password "demo123"
- **Author Status**: All created authors are automatically marked as VERIFIED
- **Book Status**: All books are created in APPROVED status and ready for lending
- **Timestamps**: Creation and approval timestamps are set to current time

## Troubleshooting

### Connection Error
```
Error: Connection to database failed
```
**Solution**: Ensure PostgreSQL is running and database URL in `.env` is correct.

### Module Import Error
```
ModuleNotFoundError: No module named 'app'
```
**Solution**: Run the script from the `backend` directory: `cd backend && python add_indie_books.py`

### Invalid JSON File
```
Error: Invalid JSON in file
```
**Solution**: Validate JSON syntax using a JSON validator or linter.

### Missing Required Fields
```
Book 1: Missing required fields: title, genre
```
**Solution**: Check the JSON file and ensure all required fields are present.

## Advanced Usage

### Import Books in Bulk

Create a JSON file with all books and import them at once:

```bash
python add_indie_books.py
# Select option 2
# Enter: books_to_import.json
```

### Create Multiple Authors at Once

Use the batch import feature with different author emails in the same JSON file. The script will automatically create separate user accounts and author profiles.

### Update Book Counts

The `total_borrows` field in JSON allows you to set initial borrow statistics for imported books.

## Database Schema

Books are stored in the `indie_ebooks` table with relationships to:
- `indie_authors` - Author information
- `users` - User accounts
- `indie_author_borrows` - Borrowing history
- `indie_ebook_reviews` - User reviews and ratings

## Related Scripts

- `seed_indie_content.py` - Seeds sample indie content (run once during setup)
- `seed_indie_ebook_files.py` - Generates sample PDF files for ebooks
- `seed_indie_reading_lists.py` - Creates reading lists featuring indie books

## Support

For issues or questions about the script:
1. Check the troubleshooting section above
2. Review the `sample_indie_books.json` file for reference
3. Ensure your JSON follows the schema exactly
4. Check database connection and credentials

## Examples

### Example 1: Import a single mystery novel

```
Select option (1-4): 1
--- Add Single Book ---
Author email: mystery.writer@example.com
Author pen name: Sarah Mystery
Author full name: Sarah Elizabeth Mystery
Author bio: Mystery enthusiast and professional author
Book title: The Silent Witness
Description: A gripping mystery about a silent witness who must testify
Genre selection: 2 (Mystery)
Content rating: pg13
Total copies: 4
Borrow duration: 21
Content warnings: Violence
ISBN: 978-0-123456-78-9
```

### Example 2: Import multiple books from JSON

Create `my_books.json`:
```json
[
  {"title": "Book One", "author_email": "author1@example.com", ...},
  {"title": "Book Two", "author_email": "author2@example.com", ...}
]
```

Then:
```
Select option (1-4): 2
JSON file path: my_books.json
✓ Successfully added 2 book(s) to database
```

## License

Part of the LSC (Little Schitt Creek Library System) project.
