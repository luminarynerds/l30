from pymarc import Record, Field, Subfield
from app.services.marcforge_integration.runner import (
    record_to_marcxml, marcxml_to_record, build_preview_payload,
)


def _rec():
    r = Record()
    r.add_field(Field("245", ["1", "4"], subfields=[Subfield("a", "The Hobbit")]))
    r.add_field(Field("050", ["0", "0"], subfields=[Subfield("a", "PR6039.O32")]))
    return r


def test_marcxml_roundtrip():
    xml = record_to_marcxml(_rec())
    back = marcxml_to_record(xml)
    assert back.title == "The Hobbit"


def test_preview_payload_shape():
    payload = build_preview_payload(_rec(), decision="auto_accept", confidence=1.0,
                                    flags=[], subjects=[{"heading": "X", "status": "validated"}])
    assert payload["bib"]["title"] == "The Hobbit"
    assert payload["bib"]["call_number"] == "PR6039.O32"
    assert payload["decision"] == "auto_accept"
    assert payload["subjects"][0]["status"] == "validated"
