"""
Makerspaces Bounded Context

Aggregate Roots:
- EquipmentBooking: Manages the lifecycle of a single equipment reservation
  (created -> confirmed -> in_progress -> completed/cancelled/no_show)
- Equipment: Tracks inventory of makerspace equipment and its operational status

Domain Events:
- BookingCreated, BookingConfirmed, BookingCancelled, BookingCompleted
- EquipmentRegistered, EquipmentMaintenanceScheduled
- CertificationGranted

Integration Events (published to other contexts):
- BookingCreated -> Notification (confirm with patron)
- BookingCancelled -> Notification (inform patron)
- EquipmentMaintenanceScheduled -> Notification (alert affected patrons)
- CertificationGranted -> Patron (update patron profile)
"""
