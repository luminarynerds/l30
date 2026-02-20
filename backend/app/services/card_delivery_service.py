"""Service for handling library card delivery via printing or SMS."""

import logging
from enum import Enum
from typing import Optional

from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from io import BytesIO

logger = logging.getLogger(__name__)


class CardDeliveryMethod(str, Enum):
    """Library card delivery methods"""
    PRINT = "print"  # Print physical card at checkout
    TEXT = "text"    # Send digital card via SMS


async def generate_library_card_pdf(
    library_card_number: str,
    first_name: str,
    last_name: str,
    email: str,
) -> bytes:
    """Generate a printable library card as PDF.

    Creates a high-quality PDF card suitable for printing on cardstock.

    Args:
        library_card_number: The library card number (e.g., LSC123456)
        first_name: Patron's first name
        last_name: Patron's last name
        email: Patron's email address

    Returns:
        PDF file as bytes
    """
    buffer = BytesIO()

    # Create PDF (business card size: 3.5" x 2")
    c = canvas.Canvas(buffer, pagesize=(3.5*inch, 2*inch))

    # Card background
    c.setFillColor(0.98, 0.62, 0.31)  # LSC Orange
    c.rect(0, 0, 3.5*inch, 2*inch, fill=1, stroke=0)

    # Border
    c.setStrokeColor(0.2, 0.2, 0.2)
    c.setLineWidth(2)
    c.rect(0.1*inch, 0.1*inch, 3.3*inch, 1.8*inch, fill=0, stroke=1)

    # Library name (top)
    c.setFont("Helvetica-Bold", 16)
    c.setFillColor(1, 1, 1)  # White
    c.drawString(0.15*inch, 1.7*inch, "Little Schitt Creek")
    c.setFont("Helvetica", 10)
    c.drawString(0.15*inch, 1.5*inch, "Library System")

    # Card number (center-left)
    c.setFont("Courier-Bold", 14)
    c.setFillColor(0.2, 0.2, 0.2)  # Dark
    c.drawString(0.15*inch, 1.1*inch, library_card_number)

    # Patron name (below card number)
    c.setFont("Helvetica", 10)
    c.drawString(0.15*inch, 0.8*inch, f"{first_name} {last_name}")

    # Bottom info (email and valid message)
    c.setFont("Helvetica", 7)
    c.drawString(0.15*inch, 0.4*inch, email)
    c.drawString(0.15*inch, 0.2*inch, "Valid immediately")

    c.save()
    buffer.seek(0)
    return buffer.getvalue()


async def send_card_via_sms(
    phone_number: Optional[str],
    library_card_number: str,
    patron_name: str,
) -> bool:
    """Send library card number via SMS.

    Sends a text message with the library card number and instructions.

    Args:
        phone_number: Patron's phone number
        library_card_number: The library card number
        patron_name: Patron's full name for personalization

    Returns:
        True if SMS was sent successfully, False otherwise
    """
    if not phone_number:
        logger.warning("No phone number provided for SMS delivery")
        return False

    try:
        # TODO: Integrate with actual SMS service (Twilio, AWS SNS, etc.)
        # For now, just log the action
        message = (
            f"Welcome to Little Schitt Creek Library! Your card number is {library_card_number}. "
            f"You can start borrowing immediately. Visit our website to download the app."
        )

        logger.info(
            f"SMS delivery requested for patron: {patron_name}, phone: {phone_number}, "
            f"card: {library_card_number}"
        )

        # Placeholder for actual SMS service
        # await send_sms_service.send(phone_number, message)

        return True
    except Exception as e:
        logger.error(f"Failed to send SMS to {phone_number}: {e}")
        return False


async def process_card_delivery(
    delivery_method: CardDeliveryMethod,
    library_card_number: str,
    first_name: str,
    last_name: str,
    email: str,
    phone_number: Optional[str] = None,
) -> dict:
    """Process library card delivery based on patron preference.

    Args:
        delivery_method: How to deliver the card (print or text)
        library_card_number: The library card number
        first_name: Patron's first name
        last_name: Patron's last name
        email: Patron's email
        phone_number: Patron's phone (required for SMS)

    Returns:
        Dictionary with delivery status
    """
    result = {
        "success": False,
        "method": delivery_method.value,
        "card_number": library_card_number,
    }

    try:
        if delivery_method == CardDeliveryMethod.PRINT:
            # Generate printable PDF
            pdf_data = await generate_library_card_pdf(
                library_card_number,
                first_name,
                last_name,
                email,
            )
            result["success"] = True
            result["message"] = "Card PDF generated. Ready to print at checkout."
            result["pdf_available"] = True

            logger.info(f"Generated card PDF for {first_name} {last_name}")

        elif delivery_method == CardDeliveryMethod.TEXT:
            # Send SMS
            sms_success = await send_card_via_sms(
                phone_number,
                library_card_number,
                f"{first_name} {last_name}",
            )
            result["success"] = sms_success
            if sms_success:
                result["message"] = f"Card sent via SMS to {phone_number}"
            else:
                result["message"] = "Failed to send SMS. Card available in account."

    except Exception as e:
        logger.error(f"Card delivery failed: {e}")
        result["success"] = False
        result["message"] = "Card delivery failed. Please try again or visit the library."

    return result
