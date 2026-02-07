"""
Circulation Bounded Context

Aggregate Roots:
- Loan: Tracks the lifecycle of a single checkout (checkout → renew → return)
- HoldRequest: Manages a patron's hold on a catalog item through the queue

Domain Events:
- ItemCheckedOut, ItemReturned, ItemRenewed
- LoanBecameOverdue, LoanMarkedLost, LoanMarkedDamaged
- HoldPlaced, HoldReady, HoldFulfilled, HoldCancelled, HoldExpired

Integration Events (published to other contexts):
- ItemCheckedOut → Finance (start tracking for potential fines)
- LoanBecameOverdue → Finance (assess fine)
- ItemReturned → Finance (stop fine accrual), Cataloging (update availability)
- HoldReady → Notification (alert patron)
"""
