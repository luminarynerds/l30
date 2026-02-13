#!/usr/bin/env python
"""
Manual test script for Japanese name handling without pytest.
This tests all the key functionality.
"""

from app.utils.japanese_name_handler import (
    JapaneseName,
    JapaneseNameHandler,
    NameOrder,
    RomanizationSystem,
    PenNameRecord,
)


def test_basic_name_creation():
    """Test creating a Japanese name with kanji."""
    print("\n=== Testing Basic Name Creation ===")
    name = JapaneseName(
        family_name_kanji="手塚",
        given_name_kanji="治虫",
        family_name_romaji="Tezuka",
        given_name_romaji="Osamu",
    )

    assert name.family_name_kanji == "手塚"
    assert name.given_name_kanji == "治虫"
    print("✓ Name creation with kanji works")


def test_name_order_flexibility():
    """Test name order flexibility."""
    print("\n=== Testing Name Order Flexibility ===")

    name = JapaneseName(
        family_name_romaji="Tezuka",
        given_name_romaji="Osamu",
        preferred_order=NameOrder.FAMILY_GIVEN,
    )

    # Test family-given order (Japanese)
    display_family_given = name.get_display_name(order=NameOrder.FAMILY_GIVEN)
    assert display_family_given == "Tezuka Osamu", f"Got: {display_family_given}"
    print(f"✓ Family-given order: {display_family_given}")

    # Test given-family order (Western)
    display_given_family = name.get_display_name(order=NameOrder.GIVEN_FAMILY)
    assert display_given_family == "Osamu Tezuka", f"Got: {display_given_family}"
    print(f"✓ Given-family order: {display_given_family}")

    # Test inverted format
    inverted = name.get_inverted_name()
    assert inverted == "Tezuka, Osamu", f"Got: {inverted}"
    print(f"✓ Inverted format: {inverted}")


def test_kanji_display():
    """Test kanji/hiragana display options."""
    print("\n=== Testing Kanji Display ===")

    name = JapaneseName(
        family_name_kanji="手塚",
        given_name_kanji="治虫",
        family_name_romaji="Tezuka",
        given_name_romaji="Osamu",
    )

    display_with_kanji = name.get_display_name(include_kanji=True)
    assert "Tezuka Osamu" in display_with_kanji
    assert "手塚治虫" in display_with_kanji
    print(f"✓ Display with kanji: {display_with_kanji}")


def test_name_variations():
    """Test getting all name variations for search."""
    print("\n=== Testing Name Variations ===")

    name = JapaneseName(
        family_name_kanji="手塚",
        given_name_kanji="治虫",
        family_name_romaji="Tezuka",
        given_name_romaji="Osamu",
    )

    variations = name.get_all_variations()

    # Check both name orders are included
    assert "Tezuka Osamu" in variations
    assert "Osamu Tezuka" in variations
    assert "Tezuka, Osamu" in variations
    assert "手塚治虫" in variations
    assert "Tezuka" in variations
    assert "Osamu" in variations

    print(f"✓ Generated {len(variations)} variations")
    print(f"  Examples: {variations[:5]}")


def test_name_detection():
    """Test Japanese character detection."""
    print("\n=== Testing Character Detection ===")

    assert JapaneseNameHandler.is_likely_kanji("手塚")
    print("✓ Kanji detection works: 手塚")

    assert JapaneseNameHandler.is_hiragana("てづか")
    print("✓ Hiragana detection works: てづか")

    assert JapaneseNameHandler.is_katakana("テヅカ")
    print("✓ Katakana detection works: テヅカ")


def test_script_conversion():
    """Test hiragana/katakana conversion."""
    print("\n=== Testing Script Conversion ===")

    hiragana_to_kata = JapaneseNameHandler.hiragana_to_katakana("てづか")
    assert hiragana_to_kata == "テヅカ"
    print(f"✓ Hiragana to Katakana: てづか → {hiragana_to_kata}")

    kata_to_hiragana = JapaneseNameHandler.katakana_to_hiragana("テヅカ")
    assert kata_to_hiragana == "てづか"
    print(f"✓ Katakana to Hiragana: テヅカ → {kata_to_hiragana}")


def test_name_parsing():
    """Test parsing display names."""
    print("\n=== Testing Name Parsing ===")

    # Test romaji family-given
    name1 = JapaneseNameHandler.parse_japanese_name("Tezuka Osamu")
    assert name1.family_name_romaji == "Tezuka"
    assert name1.given_name_romaji == "Osamu"
    print("✓ Parsed romaji (family-given): Tezuka Osamu")

    # Test kanji
    name2 = JapaneseNameHandler.parse_japanese_name("手塚 治虫")
    assert name2.family_name_kanji == "手塚"
    assert name2.given_name_kanji == "治虫"
    print("✓ Parsed kanji: 手塚 治虫")

    # Test inverted format
    name3 = JapaneseNameHandler.parse_japanese_name("Tezuka, Osamu")
    assert name3.family_name_romaji == "Tezuka"
    assert name3.given_name_romaji == "Osamu"
    print("✓ Parsed inverted format: Tezuka, Osamu")


def test_search_functionality():
    """Test searching across name variations."""
    print("\n=== Testing Search Functionality ===")

    name = JapaneseName(
        family_name_kanji="手塚",
        given_name_kanji="治虫",
        family_name_romaji="Tezuka",
        given_name_romaji="Osamu",
    )

    # Test exact match - family-given
    results = JapaneseNameHandler.find_matching_names(
        "Tezuka Osamu",
        [name],
    )
    assert len(results) == 1
    assert results[0][1] == 1.0  # Perfect score
    print("✓ Exact match (family-given): Tezuka Osamu")

    # Test exact match - given-family
    results = JapaneseNameHandler.find_matching_names(
        "Osamu Tezuka",
        [name],
    )
    assert len(results) == 1
    assert results[0][1] == 1.0  # Should match variation
    print("✓ Exact match (given-family): Osamu Tezuka")

    # Test inverted match
    results = JapaneseNameHandler.find_matching_names(
        "Tezuka, Osamu",
        [name],
    )
    assert len(results) == 1
    assert results[0][1] == 1.0
    print("✓ Exact match (inverted): Tezuka, Osamu")

    # Test kanji match
    results = JapaneseNameHandler.find_matching_names(
        "手塚治虫",
        [name],
    )
    assert len(results) == 1
    print("✓ Exact match (kanji): 手塚治虫")

    # Test substring match
    results = JapaneseNameHandler.find_matching_names(
        "Tezuka",
        [name],
    )
    assert len(results) == 1
    assert results[0][1] > 0.5
    print("✓ Substring match: Tezuka")


def test_popular_mangaka():
    """Test with popular mangaka names."""
    print("\n=== Testing Popular Mangaka ===")

    # Tezuka Osamu (手塚 治虫) - God of Manga, created Astro Boy
    tezuka = JapaneseName(
        family_name_kanji="手塚",
        given_name_kanji="治虫",
        family_name_romaji="Tezuka",
        given_name_romaji="Osamu",
    )

    # Toriyama Akira (鳥山 明) - Created Dragon Ball
    toriyama = JapaneseName(
        family_name_kanji="鳥山",
        given_name_kanji="明",
        family_name_romaji="Toriyama",
        given_name_romaji="Akira",
    )

    # Oda Eiichiro (尾田 栄一郎) - Created One Piece
    oda = JapaneseName(
        family_name_kanji="尾田",
        given_name_kanji="栄一郎",
        family_name_romaji="Oda",
        given_name_romaji="Eiichiro",
    )

    mangaka = [tezuka, toriyama, oda]

    # Test searching for each author in both name orders
    test_cases = [
        ("Tezuka Osamu", tezuka),
        ("Osamu Tezuka", tezuka),
        ("手塚治虫", tezuka),
        ("Toriyama Akira", toriyama),
        ("Akira Toriyama", toriyama),
        ("鳥山明", toriyama),
        ("Oda Eiichiro", oda),
        ("Eiichiro Oda", oda),
        ("尾田栄一郎", oda),
    ]

    for search_term, expected_author in test_cases:
        results = JapaneseNameHandler.find_matching_names(
            search_term,
            mangaka,
        )
        assert len(results) > 0, f"Failed to find author with search term: {search_term}"
        assert results[0][0] == expected_author, f"Found wrong author for: {search_term}"
        print(f"  ✓ Search '{search_term}' → Found author")

    print("✓ All mangaka searches successful")


def test_pen_names():
    """Test pseudonym and pen name handling."""
    print("\n=== Testing Pen Names ===")

    primary = JapaneseName(
        family_name_romaji="Tezuka",
        given_name_romaji="Osamu",
    )

    pen_name = JapaneseName(
        family_name_romaji="Anonymous",
        given_name_romaji="",
    )

    record = PenNameRecord(
        primary_name=primary,
        pen_names=[pen_name],
        viaf_id="59879802",
    )

    assert record.primary_name.family_name_romaji == "Tezuka"
    assert len(record.pen_names) == 1
    assert record.viaf_id == "59879802"
    print("✓ Pen name record created")

    all_names = record.get_all_names()
    assert len(all_names) == 2
    print("✓ Retrieved all names from pen name record")

    # Test serialization
    serialized = record.to_dict()
    deserialized = PenNameRecord.from_dict(serialized)
    assert deserialized.primary_name.family_name_romaji == "Tezuka"
    assert deserialized.viaf_id == "59879802"
    print("✓ Pen name record serialization works")


def test_normalization():
    """Test search normalization."""
    print("\n=== Testing Search Normalization ===")

    normalized = JapaneseNameHandler.normalize_for_search("Tezuka Osamu")
    assert " " not in normalized
    assert normalized == "tezukaosamu"
    print(f"✓ Removes spaces: 'Tezuka Osamu' → '{normalized}'")

    normalized = JapaneseNameHandler.normalize_for_search("José García")
    assert "é" not in normalized
    assert "í" not in normalized
    print(f"✓ Removes diacritics: 'José García' → '{normalized}'")


def main():
    """Run all tests."""
    print("=" * 70)
    print("LSC Japanese Name Handling Tests")
    print("=" * 70)

    try:
        test_basic_name_creation()
        test_name_order_flexibility()
        test_kanji_display()
        test_name_variations()
        test_name_detection()
        test_script_conversion()
        test_name_parsing()
        test_search_functionality()
        test_popular_mangaka()
        test_pen_names()
        test_normalization()

        print("\n" + "=" * 70)
        print("✓ All tests passed!")
        print("=" * 70)
        return 0

    except AssertionError as e:
        print(f"\n✗ Test failed: {e}")
        return 1
    except Exception as e:
        print(f"\n✗ Unexpected error: {e}")
        import traceback
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    exit(main())
