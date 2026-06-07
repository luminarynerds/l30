from pymarc import Record, Field, Subfield
from app.services.marcforge_integration.marc_mapping import marc_to_catalog_fields


def _rec():
    r = Record()
    r.add_field(Field("020", [" ", " "], subfields=[Subfield("a", "9780261103344")]))
    r.add_field(Field("100", ["1", " "], subfields=[Subfield("a", "Tolkien, J. R. R.")]))
    r.add_field(Field("245", ["1", "4"], subfields=[Subfield("a", "The Hobbit /"),
                                                    Subfield("c", "by Tolkien.")]))
    r.add_field(Field("250", [" ", " "], subfields=[Subfield("a", "2nd ed.")]))
    r.add_field(Field("264", [" ", "1"], subfields=[Subfield("b", "Houghton"),
                                                    Subfield("c", "1937.")]))
    r.add_field(Field("082", ["0", "0"], subfields=[Subfield("a", "823.912")]))
    r.add_field(Field("050", ["0", "0"], subfields=[Subfield("a", "PR6039.O32")]))
    r.add_field(Field("520", [" ", " "], subfields=[Subfield("a", "A hobbit's tale.")]))
    r.add_field(Field("650", [" ", "0"], subfields=[Subfield("a", "Fantasy fiction.")]))
    r.add_field(Field("650", [" ", "0"], subfields=[Subfield("a", "Middle Earth.")]))
    return r


def test_maps_core_bib_fields():
    f = marc_to_catalog_fields(_rec())
    assert f["title"] == "The Hobbit"            # trailing " /" stripped
    assert f["author"] == "Tolkien, J. R. R."
    assert f["isbn"] == "9780261103344"
    assert f["edition"] == "2nd ed."
    assert f["publisher"] == "Houghton"
    assert f["publication_year"] == 1937
    assert f["dewey_decimal"] == "823.912"
    assert f["lc_classification"] == "PR6039.O32"
    assert f["description"] == "A hobbit's tale."
    assert f["subjects"] == "Fantasy fiction.; Middle Earth."
    assert f["call_number"] == "PR6039.O32"      # prefer LC, fall back to Dewey


def test_missing_fields_are_absent_not_crashing():
    f = marc_to_catalog_fields(Record())
    assert f.get("title") in (None, "")          # empty record -> no crash


def test_subjects_and_cover_url_capped_at_500():
    r = Record()
    r.add_field(Field("245", ["1", "0"], subfields=[Subfield("a", "T")]))
    for i in range(60):
        r.add_field(Field("650", [" ", "0"],
                          subfields=[Subfield("a", f"Subject heading number {i}")]))
    r.add_field(Field("856", ["4", "2"], subfields=[Subfield("u", "http://x/" + "a" * 800)]))
    f = marc_to_catalog_fields(r)
    assert len(f["subjects"]) <= 500    # would otherwise exceed String(500)
    assert len(f["cover_url"]) <= 500
