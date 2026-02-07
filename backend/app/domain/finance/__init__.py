"""
Finance Bounded Context

Aggregate Roots:
- PatronAccount: Tracks a patron's financial obligations and payment history
- FineAssessment: Individual fine with its payment lifecycle

Domain Events:
- FineAssessed, FineWaived, FinePartiallyPaid, FinePaidInFull
- PaymentPlanCreated, PaymentPlanInstallmentDue, PaymentPlanCompleted
- PatronAccountBlocked, PatronAccountUnblocked
- ReplacementCostCharged, DamageChargeAssessed

Listens to (from Circulation):
- LoanBecameOverdue → Assess overdue fine
- LoanMarkedLost → Charge replacement cost
- LoanMarkedDamaged → Assess damage charge
- ItemReturned → Stop fine accrual
"""
