# Core library models — all models referenced via SQLAlchemy relationships
# must be imported here so the mapper can resolve string-based references.

from .user import User, UserRole, RefreshToken
from .catalog import CatalogItem, ItemType, ItemStatus, CatalogingStatus
from .event import Event
from .event_registration import EventRegistration, RegistrationStatus
from .event_review import EventReview, ReviewModerationStatus
from .review_response import EventReviewResponse, StrainReviewResponse, IndieEbookReviewResponse
from .cannabis_strain import StrainReview, ReviewHelpfulVote, StrainReviewEditHistory, CannabisStrain
from .indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionReview,
    IndieEbookBorrow, IndieEbookWaitlist, IndieEbookVersion,
    PublicDomainHash, RoyaltyTransaction, AuthorBalance,
    AuthorPayoutHistory, AuthorPayoutSettings,
    # Enums
    AuthorVerificationStatus, EbookSubmissionStatus, EbookFormat,
    ContentRating, ReviewDecision, ReviewType, BorrowStatus,
    FieldOrigin, RoyaltyTransactionStatus, PayoutFrequency
)
from .circulation import Checkout, Hold, CheckoutStatus, HoldStatus
from .fine import Fine, FineStatus, FineType
from .favorite import Favorite
from .reading_list import ReadingList, ListItem
from .inventory import ItemCopy, ConditionChange, InventoryAudit
from .acquisition import Vendor, Fund, PurchaseOrder, PurchaseOrderItem
from .edi import VendorEDIProfile
from .equipment import (
    Equipment, EquipmentType, EquipmentStatus, EquipmentCondition, EquipmentCheckout,
    EquipmentAgreement, AgreementStatus, EquipmentMaintenance, MaintenanceType,
    MaintenanceStatus, EquipmentReservation, ReservationStatus, EquipmentConditionLog,
    EquipmentAlert
)
from .permission import Permission, RolePermission, RoleSettings
from .emergency_operations import OfflineMode, OfflineModeStatus, PaperBackupForm
from .weeding import WeedingCandidate
from .lifecycle import ItemLifecycleEvent
from .program import Program, ProgramRegistration, ProgramType, ProgramAudience, ProgramStatus, RegistrationStatus
from .social_sharing import ShareEvent, ShareableResourceType, SharePlatform, ShareStatistics
from .indie_reading_list import IndieReadingList, IndieReadingListItem
from .genealogy_research import (
    GenealogyResearchProject, GenealogyPerson, FamilyRelationship,
    GenealogyDocument, ResearchNote, TimelineEvent,
    RelationshipType, DocumentType, DocumentStatus
)
from .acquisition import SelectionListItem, SelectionPriority
from .storytime import (
    StorytimeSeries, StorytimeSession, StorytimeAttendance,
    StorytimeTheme, StorytimeBook, StorytimeSong, StorytimeRhyme,
    StorytimeCraft, AgeGroup, StorytimeSessionStatus,
    StorytimeSeriesType, AttendeeType, CraftComplexity
)
from .manga_cataloging import MangaCatalogingTemplate, MangaVolumeRecord
from .ai_config import AIConfiguration

__all__ = [
    # User and Auth
    'User', 'UserRole', 'RefreshToken',
    # Catalog
    'CatalogItem', 'ItemType', 'ItemStatus', 'CatalogingStatus',
    # Events
    'Event', 'EventRegistration', 'RegistrationStatus', 'EventReview', 'ReviewModerationStatus', 'EventReviewResponse',
    # Cannabis Strain Reviews
    'StrainReview', 'StrainReviewResponse',
    # Indie Ebook Reviews
    'IndieEbookBorrow', 'IndieEbookReviewResponse',
    # Circulation
    'Checkout', 'Hold', 'CheckoutStatus', 'HoldStatus',
    # Fines
    'Fine', 'FineStatus', 'FineType',
    # Favorites and Reading Lists
    'Favorite', 'ReadingList', 'ListItem',
    # Inventory
    'ItemCopy', 'ConditionChange', 'InventoryAudit',
    # Acquisitions
    'Vendor', 'Fund', 'PurchaseOrder', 'PurchaseOrderItem', 'VendorEDIProfile',
    # Equipment
    'Equipment', 'EquipmentType', 'EquipmentStatus', 'EquipmentCondition',
    'EquipmentCheckout', 'EquipmentAgreement', 'AgreementStatus',
    'EquipmentMaintenance', 'MaintenanceType', 'MaintenanceStatus',
    'EquipmentReservation', 'ReservationStatus', 'EquipmentConditionLog',
    'EquipmentAlert',
    # Permissions
    'Permission', 'RolePermission', 'RoleSettings',
    # Emergency Operations
    'OfflineMode', 'OfflineModeStatus', 'PaperBackupForm',
    # Weeding
    'WeedingCandidate',
    # Lifecycle
    'ItemLifecycleEvent',
    # Programs
    'Program', 'ProgramRegistration', 'ProgramType', 'ProgramAudience', 'ProgramStatus', 'RegistrationStatus',
    # Indie Authors
    'IndieAuthor', 'IndieEbook', 'EbookSubmissionReview',
    'IndieEbookBorrow', 'IndieEbookWaitlist', 'IndieEbookVersion',
    'PublicDomainHash', 'RoyaltyTransaction', 'AuthorBalance',
    'AuthorPayoutHistory', 'AuthorPayoutSettings',
    'AuthorVerificationStatus', 'EbookSubmissionStatus', 'EbookFormat',
    'ContentRating', 'ReviewDecision', 'ReviewType', 'BorrowStatus',
    'FieldOrigin', 'RoyaltyTransactionStatus', 'PayoutFrequency',
    # Social Sharing
    'ShareEvent', 'ShareableResourceType', 'SharePlatform', 'ShareStatistics',
    # Indie Reading Lists
    'IndieReadingList', 'IndieReadingListItem',
    # Genealogy Research
    'GenealogyResearchProject', 'GenealogyPerson', 'FamilyRelationship',
    'GenealogyDocument', 'ResearchNote', 'TimelineEvent',
    'RelationshipType', 'DocumentType', 'DocumentStatus',
    # Acquisition Selection
    'SelectionListItem', 'SelectionPriority',
    # Storytime
    'StorytimeSeries', 'StorytimeSession', 'StorytimeAttendance',
    'StorytimeTheme', 'StorytimeBook', 'StorytimeSong', 'StorytimeRhyme',
    'StorytimeCraft', 'AgeGroup', 'StorytimeSessionStatus',
    'StorytimeSeriesType', 'AttendeeType', 'CraftComplexity',
    # Manga Cataloging
    'MangaCatalogingTemplate', 'MangaVolumeRecord',
    # AI Configuration
    'AIConfiguration',
]
