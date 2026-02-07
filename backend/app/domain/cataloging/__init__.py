"""
Cataloging Bounded Context

Responsible for managing the library's catalog of materials and their physical copies.

Aggregate Roots:
- BibliographicRecord: Represents a catalog item's bibliographic data (title, author,
  ISBN, publisher, subjects, etc.) and manages the collection of physical copies
  associated with it. This is the primary aggregate for all cataloging operations.
- ItemCopy: Represents a single physical (or digital) copy of a catalog item, tracked
  within the BibliographicRecord aggregate. Each copy has its own barcode, location,
  condition, and availability status.

Domain Events:
- ItemCatalogued: A new bibliographic record has been added to the catalog
- ItemCopyAdded: A physical copy has been added to a bibliographic record
- ItemCopyStatusChanged: A copy's status has transitioned (e.g., available -> checked_out)
- ItemCopyWithdrawn: A copy has been permanently removed from circulation
- CatalogRecordUpdated: Bibliographic data on a record has been modified

Integration Events (published to other contexts):
- ItemCopyStatusChanged -> Circulation (availability for holds/checkouts)
- ItemCopyWithdrawn -> Circulation (cancel pending holds), Finance (write-off)
- ItemCatalogued -> Search/Discovery (index new item)
"""
