# Minimal models init for v0.1 - only core library models
# Non-core, complex models disabled to prevent SQLAlchemy mapper initialization errors

from .user import User, UserRole, RefreshToken
from .catalog import CatalogItem, ItemType, ItemStatus, CatalogingStatus
from .event import Event
from .event_registration import EventRegistration, RegistrationStatus
from .circulation import Checkout, Hold, CheckoutStatus, HoldStatus
from .fine import Fine, FineStatus, FineType
from .equipment import (
    Equipment, EquipmentType, EquipmentStatus, EquipmentCondition, EquipmentCheckout,
    EquipmentAgreement, AgreementStatus, EquipmentMaintenance, MaintenanceType,
    MaintenanceStatus, EquipmentReservation, ReservationStatus, EquipmentConditionLog,
    EquipmentAlert
)
from .permission import Permission, RolePermission, RoleSettings
from .emergency_operations import OfflineMode, OfflineModeStatus

__all__ = [
    # User and Auth
    'User', 'UserRole', 'RefreshToken',
    # Catalog
    'CatalogItem', 'ItemType', 'ItemStatus', 'CatalogingStatus',
    # Events
    'Event', 'EventRegistration', 'RegistrationStatus',
    # Circulation
    'Checkout', 'Hold', 'CheckoutStatus', 'HoldStatus',
    # Fines
    'Fine', 'FineStatus', 'FineType',
    # Equipment
    'Equipment', 'EquipmentType', 'EquipmentStatus', 'EquipmentCondition',
    'EquipmentCheckout', 'EquipmentAgreement', 'AgreementStatus',
    'EquipmentMaintenance', 'MaintenanceType', 'MaintenanceStatus',
    'EquipmentReservation', 'ReservationStatus', 'EquipmentConditionLog',
    'EquipmentAlert',
    # Permissions
    'Permission', 'RolePermission', 'RoleSettings',
    # Emergency Operations
    'OfflineMode', 'OfflineModeStatus',
]
