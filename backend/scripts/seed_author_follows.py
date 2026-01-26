#!/usr/bin/env python3
"""
Seed Script: Author Follows

Creates sample follow relationships between patrons and indie authors.
Distributes follows realistically with some authors being more popular.
"""
import asyncio
import sys
import random
from pathlib import Path
from datetime import datetime, timedelta, timezone

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.user import User, UserRole
from app.models.indie_author import IndieAuthor, AuthorFollow, AuthorVerificationStatus


async def seed_author_follows():
    """Create sample author follows between patrons and indie authors."""
    async with AsyncSessionLocal() as db:
        print("=== Seeding Author Follows ===\n")

        # Get all verified indie authors
        authors_result = await db.execute(
            select(IndieAuthor).where(
                IndieAuthor.verification_status == AuthorVerificationStatus.verified
            )
        )
        authors = list(authors_result.scalars().all())

        if len(authors) < 3:
            print(f"❌ Only {len(authors)} verified authors found. Need at least 3 for meaningful follows.")
            print("   Run seed_comprehensive.py first to create authors.\n")
            return

        print(f"✅ Found {len(authors)} verified indie authors\n")

        # Get all patron users
        patrons_result = await db.execute(
            select(User).where(User.role == UserRole.PATRON)
        )
        patrons = list(patrons_result.scalars().all())

        if len(patrons) < 5:
            print(f"❌ Only {len(patrons)} patron users found. Need at least 5 for meaningful follows.")
            print("   Run seed_comprehensive.py first to create patrons.\n")
            return

        print(f"✅ Found {len(patrons)} patron users\n")

        # Check if follows already exist
        existing_follows_result = await db.execute(
            select(func.count(AuthorFollow.id))
        )
        existing_count = existing_follows_result.scalar_one()

        if existing_count > 0:
            print(f"⚠️  {existing_count} author follows already exist.")
            response = input("   Clear existing follows and reseed? (y/N): ")
            if response.lower() == 'y':
                await db.execute(
                    update(IndieAuthor).values(follower_count=0)
                )
                await db.execute(
                    select(AuthorFollow).delete()
                )
                await db.commit()
                print("   ✅ Cleared existing follows\n")
            else:
                print("   Skipping...\n")
                return

        # Create popularity tiers (some authors more popular than others)
        # Top tier: 40-60% of patrons follow
        top_tier_count = max(1, len(authors) // 5)
        # Mid tier: 20-40% of patrons follow
        mid_tier_count = max(1, len(authors) // 3)
        # Regular: 5-20% of patrons follow

        top_tier_authors = random.sample(authors, min(top_tier_count, len(authors)))
        remaining_authors = [a for a in authors if a not in top_tier_authors]
        mid_tier_authors = random.sample(remaining_authors, min(mid_tier_count, len(remaining_authors)))
        regular_authors = [a for a in authors if a not in top_tier_authors and a not in mid_tier_authors]

        follows_created = 0
        author_follower_counts = {}

        print("Creating follows with realistic distribution...\n")

        # Top tier authors (popular)
        for author in top_tier_authors:
            follower_count = random.randint(int(len(patrons) * 0.4), int(len(patrons) * 0.6))
            selected_patrons = random.sample(patrons, min(follower_count, len(patrons)))

            for patron in selected_patrons:
                # Random follow time in the past 90 days
                days_ago = random.randint(1, 90)
                followed_at = datetime.now(timezone.utc) - timedelta(days=days_ago)

                follow = AuthorFollow(
                    user_id=patron.id,
                    author_id=author.id,
                    followed_at=followed_at,
                    notification_enabled=random.choice([True, True, True, False])  # 75% enable notifications
                )
                db.add(follow)
                follows_created += 1

            author_follower_counts[author.id] = len(selected_patrons)
            print(f"   ⭐ {author.pen_name}: {len(selected_patrons)} followers (top tier)")

        # Mid tier authors
        for author in mid_tier_authors:
            follower_count = random.randint(int(len(patrons) * 0.2), int(len(patrons) * 0.4))
            selected_patrons = random.sample(patrons, min(follower_count, len(patrons)))

            for patron in selected_patrons:
                days_ago = random.randint(1, 90)
                followed_at = datetime.now(timezone.utc) - timedelta(days=days_ago)

                follow = AuthorFollow(
                    user_id=patron.id,
                    author_id=author.id,
                    followed_at=followed_at,
                    notification_enabled=random.choice([True, True, False])  # 66% enable notifications
                )
                db.add(follow)
                follows_created += 1

            author_follower_counts[author.id] = len(selected_patrons)
            print(f"   ✨ {author.pen_name}: {len(selected_patrons)} followers (mid tier)")

        # Regular authors
        for author in regular_authors:
            follower_count = random.randint(int(len(patrons) * 0.05), int(len(patrons) * 0.2))
            selected_patrons = random.sample(patrons, min(follower_count, len(patrons)))

            for patron in selected_patrons:
                days_ago = random.randint(1, 120)
                followed_at = datetime.now(timezone.utc) - timedelta(days=days_ago)

                follow = AuthorFollow(
                    user_id=patron.id,
                    author_id=author.id,
                    followed_at=followed_at,
                    notification_enabled=random.choice([True, False])  # 50% enable notifications
                )
                db.add(follow)
                follows_created += 1

            author_follower_counts[author.id] = len(selected_patrons)
            print(f"   📚 {author.pen_name}: {len(selected_patrons)} followers")

        # Commit all follows
        await db.commit()
        print(f"\n✅ Created {follows_created} author follows\n")

        # Update follower_count on each author
        print("Updating follower counts on author profiles...\n")
        for author_id, count in author_follower_counts.items():
            await db.execute(
                update(IndieAuthor)
                .where(IndieAuthor.id == author_id)
                .values(follower_count=count)
            )

        await db.commit()
        print("✅ Updated all author follower counts\n")

        # Show summary statistics
        total_follows = sum(author_follower_counts.values())
        avg_follows = total_follows / len(authors) if authors else 0
        max_follows = max(author_follower_counts.values()) if author_follower_counts else 0
        min_follows = min(author_follower_counts.values()) if author_follower_counts else 0

        print("=== Summary ===")
        print(f"Total follows created: {total_follows}")
        print(f"Authors: {len(authors)}")
        print(f"Patrons: {len(patrons)}")
        print(f"Average follows per author: {avg_follows:.1f}")
        print(f"Most followed author: {max_follows} followers")
        print(f"Least followed author: {min_follows} followers")
        print()

        # Show top 5 most followed authors
        sorted_authors = sorted(author_follower_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        print("Top 5 Most Followed Authors:")
        for author_id, count in sorted_authors:
            author = next(a for a in authors if a.id == author_id)
            print(f"   {count:3d} followers - {author.pen_name}")

        print("\n✅ Author follows seeding complete!\n")


def main():
    """Run the seeding script."""
    try:
        asyncio.run(seed_author_follows())
    except KeyboardInterrupt:
        print("\n\n⚠️  Seeding interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n❌ Error during seeding: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
