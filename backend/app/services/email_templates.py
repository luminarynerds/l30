# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Email template rendering for purchase order notifications"""

from pathlib import Path

from jinja2 import Template

from ..core.config import get_settings
from ..core.branding import branding
from ..core.frontend_routes import routes
from ..models.acquisition import PurchaseOrder

settings = get_settings()


def render_po_submitted_email(po: PurchaseOrder) -> str:
    """Render submission email for directors"""
    template_path = Path(__file__).parent.parent / "templates/email/po_submitted.html"
    with open(template_path) as f:
        template = Template(f.read())

    return template.render(
        po_number=po.po_number,
        submitted_by=f"{po.created_by.first_name} {po.created_by.last_name}",
        vendor_name=po.vendor.name if po.vendor else "N/A",
        total_amount=f"{po.total_amount:.2f}",
        fund_name=po.fund.name if po.fund else "N/A",
        item_count=len(po.items),
        view_url=routes.url(settings.frontend_url, routes.staff_acquisition),
        library_name=branding.library_name,
        primary_color=branding.primary_color,
    )


def render_po_approved_email(po: PurchaseOrder, approved_by_name: str) -> str:
    """Render approval email for staff creator"""
    template_path = Path(__file__).parent.parent / "templates/email/po_approved.html"
    with open(template_path) as f:
        template = Template(f.read())

    return template.render(
        po_number=po.po_number,
        approved_by=approved_by_name,
        vendor_name=po.vendor.name if po.vendor else "N/A",
        total_amount=f"{po.total_amount:.2f}",
        view_url=routes.url(settings.frontend_url, routes.staff_acquisition),
        library_name=branding.library_name,
        primary_color=branding.primary_color,
    )


def render_po_rejected_email(po: PurchaseOrder, rejected_by_name: str) -> str:
    """Render rejection email for staff creator"""
    template_path = Path(__file__).parent.parent / "templates/email/po_rejected.html"
    with open(template_path) as f:
        template = Template(f.read())

    return template.render(
        po_number=po.po_number,
        rejected_by=rejected_by_name,
        vendor_name=po.vendor.name if po.vendor else "N/A",
        total_amount=f"{po.total_amount:.2f}",
        rejection_notes=po.rejection_notes or "No notes provided",
        view_url=routes.url(settings.frontend_url, routes.staff_acquisition),
        library_name=branding.library_name,
        primary_color=branding.primary_color,
    )


def render_vendor_email(po: PurchaseOrder) -> str:
    """Render email body for sending PO to vendor"""
    return f"""
<html>
<body style="font-family: Arial, sans-serif; color: #2C1810;">
    <h2>Purchase Order from {settings.library_name}</h2>
    
    <p>Dear {po.vendor.name if po.vendor else 'Vendor'},</p>
    
    <p>Please find attached Purchase Order <strong>{po.po_number}</strong> for your review and processing.</p>
    
    <div style="background-color: #F0EDE8; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <table style="width: 100%;">
            <tr>
                <td style="padding: 8px 0; font-weight: bold;">PO Number:</td>
                <td style="padding: 8px 0;">{po.po_number}</td>
            </tr>
            <tr>
                <td style="padding: 8px 0; font-weight: bold;">Total Amount:</td>
                <td style="padding: 8px 0;">${po.total_amount:.2f}</td>
            </tr>
        </table>
    </div>
    
    <p>If you have any questions regarding this order, please contact:</p>
    <p style="margin-left: 20px;">
        <strong>{settings.library_name}</strong><br>
        Email: {branding.contact_email}<br>
        Phone: {branding.phone}
    </p>
    
    <p>Thank you for your service.</p>
    
    <p style="margin-top: 30px;">
        Sincerely,<br>
        <strong>{settings.library_name}</strong>
    </p>
    
    <p style="font-size: 12px; color: #8B7B6A; margin-top: 40px;">
        This is an official purchase order. Please retain for your records.
    </p>
</body>
</html>
    """
