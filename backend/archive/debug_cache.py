#!/usr/bin/env python3
"""
LSC Cache Debugging Utility

This script provides comprehensive cache inspection and management:
- Check Redis connection and memory status
- View cached API responses
- Flush specific cache patterns or all caches
- Verify cache invalidation after mutations
- Check cache key generation
"""

import asyncio
import json
import sys
from pathlib import Path
from typing import Optional, Dict, Any, List
from datetime import datetime

# Add backend to path
backend_path = Path(__file__).parent
sys.path.insert(0, str(backend_path))

from app.core.cache import (
    get_redis,
    get_memory_status,
    check_memory_pressure,
    verify_eviction_policy,
    get_cache_stats,
    invalidate_cache,
    invalidate_catalog_cache,
    make_cache_key,
)


async def print_separator(title: str = ""):
    """Print a formatted separator."""
    if title:
        print(f"\n{'=' * 80}")
        print(f"  {title}")
        print(f"{'=' * 80}\n")
    else:
        print(f"\n{'-' * 80}\n")


async def check_redis_connection() -> bool:
    """Check if Redis is accessible."""
    try:
        client = await get_redis()
        pong = await client.ping()
        print(f"✓ Redis Connection: {pong}")
        return True
    except Exception as e:
        print(f"✗ Redis Connection Failed: {str(e)}")
        return False


async def show_cache_stats():
    """Display comprehensive cache statistics."""
    await print_separator("CACHE STATISTICS")

    stats = await get_cache_stats()

    if not stats.get("connected"):
        print(f"✗ Cannot connect to Redis: {stats.get('error')}")
        return

    print("📊 Connection Info:")
    print(f"  - Version: {stats['version']}")
    print(f"  - Uptime: {stats['uptime_days']} days")
    print(f"  - Connected Clients: {stats['connected_clients']}")

    print("\n💾 Memory Usage:")
    memory = stats["memory"]
    print(f"  - Used: {memory['used']}")
    print(f"  - Used (bytes): {memory['used_bytes']:,}")
    print(f"  - Max (bytes): {memory['max_bytes']:,}")
    print(
        f"  - Fragmentation Ratio: {memory['fragmentation_ratio']:.2f}"
    )

    print("\n🎯 Cache Performance:")
    keyspace = stats["keyspace"]
    print(f"  - Hits: {keyspace['hits']:,}")
    print(f"  - Misses: {keyspace['misses']:,}")
    print(f"  - Hit Rate: {keyspace['hit_rate_percent']}%")

    print("\n🗑️  Eviction Policy:")
    eviction = stats["eviction"]
    print(f"  - Policy: {eviction['policy']}")
    print(f"  - Evicted Keys: {eviction['evicted_keys']:,}")
    print(f"  - Expired Keys: {eviction['expired_keys']:,}")


async def show_memory_status():
    """Display Redis memory status and warnings."""
    await print_separator("MEMORY STATUS")

    status = await get_memory_status()
    if not status:
        print("✗ Unable to retrieve memory status")
        return

    print(f"Used Memory: {status.used_memory_human} ({status.used_memory:,} bytes)")
    print(f"Max Memory: {status.max_memory:,} bytes")
    print(f"Usage: {status.usage_percent:.1f}%")
    print(f"Available: {status.available_memory:,} bytes")

    # Status indicator
    if status.is_critical:
        print("\n🔴 CRITICAL: Memory usage is at 95%+ - eviction may be aggressive!")
    elif status.is_warning:
        print("\n🟡 WARNING: Memory usage is at 85%+ - monitor for evictions")
    else:
        print("\n🟢 OK: Memory usage is healthy")

    print(f"\nEvicted Keys: {status.evicted_keys:,}")
    print(f"Memory Fragmentation: {status.memory_fragmentation_ratio:.2f}")


async def show_memory_pressure():
    """Display memory pressure check."""
    await print_separator("MEMORY PRESSURE CHECK")

    pressure = await check_memory_pressure()
    print(f"Status: {pressure['status'].upper()}")
    print(f"Message: {pressure['message']}")
    if pressure["usage_percent"] is not None:
        print(f"Usage: {pressure['usage_percent']:.1f}%")
    if pressure["evicted_keys"] is not None:
        print(f"Evicted Keys: {pressure['evicted_keys']:,}")


async def show_eviction_policy():
    """Verify Redis eviction policy."""
    await print_separator("EVICTION POLICY")

    policy = await verify_eviction_policy()
    print(f"Policy Correct: {policy['configured']}")
    print(f"Current Policy: {policy['policy']}")
    print(f"Expected Policy: {policy['expected']}")
    print(f"Message: {policy['message']}")


async def list_cache_keys(pattern: str = "*"):
    """List cache keys matching a pattern."""
    await print_separator(f"CACHE KEYS: {pattern}")

    try:
        client = await get_redis()
        keys = []

        async for key in client.scan_iter(match=pattern, count=100):
            keys.append(key)

        if not keys:
            print(f"No keys found matching pattern: {pattern}")
            return

        print(f"Found {len(keys)} key(s):\n")

        # Group by prefix
        prefixes: Dict[str, List[str]] = {}
        for key in sorted(keys):
            prefix = key.split(":")[0]
            if prefix not in prefixes:
                prefixes[prefix] = []
            prefixes[prefix].append(key)

        for prefix in sorted(prefixes.keys()):
            print(f"📁 {prefix}/ ({len(prefixes[prefix])} keys)")
            for key in sorted(prefixes[prefix])[:10]:  # Show first 10
                try:
                    ttl = await client.ttl(key)
                    size = await client.strlen(key)
                    print(f"   - {key} (TTL: {ttl}s, Size: {size} bytes)")
                except Exception as e:
                    print(f"   - {key} (Error: {str(e)})")

            if len(prefixes[prefix]) > 10:
                print(f"   ... and {len(prefixes[prefix]) - 10} more")

    except Exception as e:
        print(f"✗ Error listing keys: {str(e)}")


async def inspect_key(key: str):
    """Inspect a specific cache key."""
    await print_separator(f"KEY INSPECTION: {key}")

    try:
        client = await get_redis()

        # Check if key exists
        exists = await client.exists(key)
        if not exists:
            print(f"✗ Key does not exist: {key}")
            return

        # Get key metadata
        key_type = await client.type(key)
        ttl = await client.ttl(key)
        pttl = await client.pttl(key)

        print(f"Type: {key_type}")
        print(f"TTL: {ttl} seconds")
        print(f"TTL: {pttl} milliseconds")

        # Get value
        value = await client.get(key)
        if value:
            print(f"\nValue (first 500 chars):")
            print(value[:500])
            if len(value) > 500:
                print(f"... ({len(value) - 500} more characters)")

            # Try to parse as JSON
            try:
                parsed = json.loads(value)
                print(f"\nParsed JSON (keys): {list(parsed.keys()) if isinstance(parsed, dict) else 'Not a dict'}")
            except json.JSONDecodeError:
                pass

    except Exception as e:
        print(f"✗ Error inspecting key: {str(e)}")


async def clear_cache(pattern: str = "*", confirm: bool = True):
    """Clear cache keys matching pattern."""
    await print_separator(f"CLEAR CACHE: {pattern}")

    try:
        client = await get_redis()

        # Count keys
        count = 0
        keys_to_delete = []

        async for key in client.scan_iter(match=pattern, count=100):
            keys_to_delete.append(key)
            count += 1

        if count == 0:
            print(f"No keys found matching: {pattern}")
            return

        print(f"Found {count} key(s) matching '{pattern}':")
        for key in keys_to_delete[:10]:
            print(f"  - {key}")
        if len(keys_to_delete) > 10:
            print(f"  ... and {len(keys_to_delete) - 10} more")

        if confirm:
            response = input(
                f"\n⚠️  Delete {count} key(s)? (type 'yes' to confirm): "
            )
            if response.lower() != "yes":
                print("Cancelled.")
                return

        # Delete keys
        deleted = await invalidate_cache(pattern)
        print(f"\n✓ Deleted {deleted} key(s)")

    except Exception as e:
        print(f"✗ Error clearing cache: {str(e)}")


async def clear_catalog_cache():
    """Clear all catalog-related cache."""
    await print_separator("CLEAR CATALOG CACHE")

    try:
        deleted = await invalidate_catalog_cache()
        print(f"✓ Cleared {deleted} catalog cache key(s)")
    except Exception as e:
        print(f"✗ Error clearing catalog cache: {str(e)}")


async def test_cache_keys():
    """Test cache key generation."""
    await print_separator("CACHE KEY GENERATION TEST")

    test_cases = [
        ("catalog:search", {"q": "science fiction", "page": 1, "limit": 20}),
        ("catalog:item", {"item_id": 123}),
        (
            "catalog:search",
            {
                "q": "science fiction",
                "page": 1,
                "limit": 20,
                "sort": "relevance",
            },
        ),
        ("catalog:search", {"q": "fiction", "page": 1, "filters": None}),  # None filtered out
        ("featured", {"category": "fiction"}),
    ]

    for prefix, params in test_cases:
        key = make_cache_key(prefix, **params)
        print(f"\nPrefix: {prefix}")
        print(f"Params: {params}")
        print(f"Generated Key: {key}")


def print_usage():
    """Print usage information."""
    usage = """
LSC Cache Debugging Utility

Usage: python debug_cache.py [command] [options]

Commands:
  status              Show cache statistics
  memory              Show memory status
  pressure            Show memory pressure
  policy              Verify eviction policy
  keys [pattern]      List cache keys (default: all)
  inspect [key]       Inspect a specific key
  clear [pattern]     Clear cache matching pattern
  clear-catalog       Clear all catalog cache
  test-keys           Test cache key generation
  full-report         Run all diagnostics
  help                Show this help

Examples:
  python debug_cache.py status
  python debug_cache.py keys catalog:*
  python debug_cache.py inspect catalog:search:abcd1234
  python debug_cache.py clear catalog:* --yes
  python debug_cache.py full-report
"""
    print(usage)


async def run_full_diagnostics():
    """Run all diagnostics."""
    # Check connection
    if not await check_redis_connection():
        return

    await show_cache_stats()
    await show_memory_status()
    await show_memory_pressure()
    await show_eviction_policy()
    await list_cache_keys()


async def main():
    """Main CLI handler."""
    if len(sys.argv) < 2:
        print_usage()
        return

    command = sys.argv[1].lower()

    try:
        if command == "status":
            await show_cache_stats()
        elif command == "memory":
            await show_memory_status()
        elif command == "pressure":
            await show_memory_pressure()
        elif command == "policy":
            await show_eviction_policy()
        elif command == "keys":
            pattern = sys.argv[2] if len(sys.argv) > 2 else "*"
            await list_cache_keys(pattern)
        elif command == "inspect":
            if len(sys.argv) < 3:
                print("Usage: debug_cache.py inspect [key]")
                return
            key = sys.argv[2]
            await inspect_key(key)
        elif command == "clear":
            if len(sys.argv) < 3:
                print("Usage: debug_cache.py clear [pattern] [--yes]")
                return
            pattern = sys.argv[2]
            confirm = "--yes" not in sys.argv
            await clear_cache(pattern, confirm)
        elif command == "clear-catalog":
            await clear_catalog_cache()
        elif command == "test-keys":
            await test_cache_keys()
        elif command == "full-report":
            await run_full_diagnostics()
        elif command == "help":
            print_usage()
        else:
            print(f"Unknown command: {command}")
            print_usage()

    except KeyboardInterrupt:
        print("\n\nCancelled.")
    except Exception as e:
        print(f"\n✗ Error: {str(e)}")
        import traceback

        traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(main())
