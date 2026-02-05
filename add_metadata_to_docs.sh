#!/bin/bash

# Script to add metadata comments to operational markdown files
# This adds lifecycle metadata to the top of each document

# Function to add metadata to a file
add_metadata() {
    local file="$1"
    local title="$2"
    local purpose="$3"
    local owner="$4"
    local category="$5"

    # Check if metadata already exists
    if head -n 1 "$file" | grep -q "^<!--"; then
        echo "Metadata already exists in $file, skipping..."
        return
    fi

    # Create metadata block
    local metadata="<!--
Title: $title
Purpose: $purpose
Owner: $owner
Last-Reviewed: 2026-02-05
Status: current
Category: $category
-->

"

    # Prepend metadata to file
    echo "$metadata$(cat "$file")" > "$file"
    echo "Added metadata to $file"
}

# Roadmap documents
add_metadata "ROADMAP_README.md" "Roadmap Documentation Overview" "Roadmap documentation navigation and overview" "Product Team" "roadmap"
add_metadata "ROADMAP_TO_FULL_ILS.md" "Complete Path to Integrated Library System" "Complete transformation roadmap to full ILS" "Product Team" "roadmap"
add_metadata "REVISED_PHASE_1_STRATEGY.md" "Revised Phase 1 Strategy" "Updated Phase 1 strategic approach and planning" "Product Team" "roadmap"

# Production & Deployment
add_metadata "PRODUCTION_READINESS.md" "Production Readiness Assessment" "Detailed production readiness checklist and verification" "Operations Team" "production"
add_metadata "PRODUCTION_READINESS_REPORT.md" "Production Readiness Report" "Comprehensive production readiness assessment report" "Operations Team" "production"
add_metadata "DEPLOYMENT_STATUS.md" "Deployment Status" "Current deployment status and metrics" "Operations Team" "deployment"
add_metadata "DEPLOYMENT_SUMMARY.md" "Deployment Summary" "Deployment summary and outcomes" "Operations Team" "deployment"
add_metadata "DEPLOYMENT_READY.md" "Deployment Ready Confirmation" "Deployment readiness confirmation and sign-off" "Operations Team" "deployment"
add_metadata "PRE_LAUNCH_CHECKLIST.md" "Pre-Launch Checklist" "Pre-launch verification and validation checklist" "Operations Team" "deployment"
add_metadata "ROLLBACK_AND_GIT_PROCEDURES.md" "Rollback and Git Procedures" "Emergency rollback and git procedures" "Operations Team" "deployment"

# Implementation
add_metadata "IMPLEMENTATION_READY.md" "Implementation Readiness" "Implementation readiness checklist and verification" "Engineering Team" "implementation"
add_metadata "IMPLEMENTATION_COMPLETE.md" "Implementation Complete" "Implementation completion report and summary" "Engineering Team" "implementation"
add_metadata "IMPLEMENTATION_CHECKLIST.md" "Implementation Checklist" "Implementation verification checklist" "Engineering Team" "implementation"

# Accessibility
add_metadata "ACCESSIBILITY_AUDIT_INDEX.md" "Accessibility Audit Index" "Navigation guide for accessibility documentation" "QA Team" "accessibility"
add_metadata "ACCESSIBILITY_COMPLETION_ROADMAP.md" "Accessibility Completion Roadmap" "Roadmap to full accessibility compliance (WCAG 2.1 AA)" "QA Team" "accessibility"
add_metadata "WCAG_ACCESSIBILITY_AUDIT_REPORT.md" "WCAG Accessibility Audit Report" "Comprehensive WCAG 2.1 audit findings and recommendations" "QA Team" "accessibility"
add_metadata "WCAG_ACCESSIBILITY_IMPLEMENTATION_GUIDE.md" "WCAG Accessibility Implementation Guide" "Implementation guide with code examples for WCAG compliance" "Engineering Team" "accessibility"

# Testing
add_metadata "E2E_TEST_EXECUTION_SUMMARY.md" "E2E Test Execution Summary" "E2E test execution details with evidence and findings" "QA Team" "testing"
add_metadata "TEST_COMPLETION_SUMMARY.md" "Test Completion Summary" "Test completion status across all test suites" "QA Team" "testing"
add_metadata "TEST_ACCOUNTS_QUICK_REFERENCE.md" "Test Accounts Quick Reference" "Test account credentials and usage guide" "QA Team" "testing"
add_metadata "VALIDATION_INDEX.md" "Validation Index" "Validation documentation index and navigation" "QA Team" "testing"

# Operations & Monitoring
add_metadata "MONITORING_SYSTEM_DOCUMENTATION.md" "Monitoring System Documentation" "Complete monitoring system technical reference" "Operations Team" "operations"
add_metadata "MONITORING_DOCUMENTATION_INDEX.md" "Monitoring Documentation Index" "Monitoring documentation navigation and overview" "Operations Team" "operations"
add_metadata "MONITORING_AND_ALERTING_COMPLETE.md" "Monitoring and Alerting Complete" "Monitoring and alerting implementation completion summary" "Operations Team" "operations"
add_metadata "SYSTEM_STATUS_REPORT.md" "System Status Report" "Current system status and health metrics" "Operations Team" "operations"
add_metadata "SITE_HEALTH_CHECK.md" "Site Health Check" "Site health check procedures and guidelines" "Operations Team" "operations"

# Training & Staff
add_metadata "STAFF_TRAINING_EVENT_MODERATION.md" "Staff Training: Event Moderation" "Event moderation training guide for staff" "Training Team" "training"
add_metadata "STAFF_TRAINING_REVIEW_MANAGEMENT.md" "Staff Training: Review Management" "Review management training guide for staff" "Training Team" "training"
add_metadata "STAFF_TRAINING_PRIVACY_AUDIT.md" "Staff Training: Privacy Audit" "Privacy audit training and procedures for staff" "Training Team" "training"

echo "Metadata addition complete!"
