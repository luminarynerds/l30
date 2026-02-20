# Device Lending Program

The LSC device lending program supports digital equity initiatives by lending internet-enabled and learning devices to patrons who need technology access outside library walls.

## Core Device Lending Coverage

- Hotspot checkout tracking with overdue escalation alerts
- Laptop lending workflows with agreement verification
- E-reader management for long-form reading access
- Tablet lending for coursework, telehealth, and job applications
- Charger and cable lending support via charger inventory + accessory tracking

## Operational Safeguards

- Required equipment agreement with signature, timestamp, and IP capture
- Condition inspection at checkout and return with condition logs
- Deposit and replacement cost tracking for accountability
- Damage assessment on return with deposit deduction reason support
- Optional usage monitoring through utilization, circulation, and patron activity reports

## Expansion & Demand Analytics

- Demand analytics endpoint to estimate pressure by device type
- Reservation pressure and active checkout pressure combined into demand score
- Suggested additional unit recommendations for expansion planning
- Overdue device alerts and dashboard metrics for staff intervention

## API Surface (Device Lending)

- Inventory and lending operations: `/api/v1/equipment/*`
- Agreements and signature capture: `/api/v1/equipment/agreements/*`
- Overdue and lifecycle alerting: `/api/v1/equipment/alerts/*`
- Demand analytics for expansion: `/api/v1/equipment/reports/demand-analytics`

## Mission Alignment

By combining lending operations, patron agreements, condition controls, and demand analytics, LSC can actively bridge the digital divide while managing risk and scaling the right devices in the right neighborhoods.
