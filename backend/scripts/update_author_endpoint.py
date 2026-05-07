#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Script to update get_author_public_profile endpoint to include follow status"""

def update_endpoint():
    file_path = "/opt/l30/backend/app/api/v1/indie_authors.py"

    with open(file_path, 'r') as f:
        content = f.read()

    old_function = '''@router.get("/authors/{author_id}", response_model=IndieAuthorPublicResponse)
async def get_author_public_profile(
    author_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get public profile of an author."""
    result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.id == author_id,
            IndieAuthor.verification_status == AuthorVerificationStatus.verified
        )
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    return author'''

    new_function = '''@router.get("/authors/{author_id}", response_model=IndieAuthorPublicResponse)
async def get_author_public_profile(
    author_id: int,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db)
):
    """Get public profile of an author with follow status."""
    result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.id == author_id,
            IndieAuthor.verification_status == AuthorVerificationStatus.verified
        )
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    # Check if user follows this author
    is_following = None
    if current_user:
        follow_result = await db.execute(
            select(AuthorFollow).where(
                AuthorFollow.user_id == current_user.id,
                AuthorFollow.author_id == author_id
            )
        )
        is_following = follow_result.scalar_one_or_none() is not None

    # Create response with additional fields
    author_dict = {
        "id": author.id,
        "pen_name": author.pen_name,
        "bio": author.bio,
        "profile_image_url": author.profile_image_url,
        "website_url": author.website_url,
        "goodreads_url": author.goodreads_url,
        "approved_books": author.approved_books,
        "total_borrows": author.total_borrows,
        "trust_level": author.trust_level,
        "follower_count": author.follower_count,
        "is_following": is_following
    }

    return IndieAuthorPublicResponse(**author_dict)'''

    if old_function in content:
        content = content.replace(old_function, new_function)
        with open(file_path, 'w') as f:
            f.write(content)
        print("Successfully updated get_author_public_profile endpoint")
    else:
        print("Could not find function to update - may already be updated or file structure changed")

if __name__ == "__main__":
    update_endpoint()
