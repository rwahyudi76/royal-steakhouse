"""
Simple rule-based chatbot for Royal Steakhouse.
Answers common questions about menu, hours, reservations, and policies.
No external AI API required - pattern matching with curated responses.
"""

import re
from dataclasses import dataclass


@dataclass
class ChatResponse:
    message: str
    suggestions: list[str]


# Knowledge base
RESTAURANT_INFO = {
    "hours": (
        "We are open daily from 10:00 AM to 10:00 PM. "
        "Last order is at 9:30 PM. Kitchen closes at 9:45 PM."
    ),
    "location_downtown": (
        "Our Downtown location is at Jl. Sudirman No. 123, Jakarta Selatan. "
        "Phone: +62-21-5551234"
    ),
    "location_seaside": (
        "Our Seaside location is at Jl. Pantai Indah No. 45, Ancol, Jakarta Utara. "
        "Phone: +62-21-5555678"
    ),
    "reservation": (
        "You can make a reservation through our app or website. "
        "We recommend booking at least 2 hours in advance. "
        "For parties of 8 or more, please book 24 hours ahead. "
        "Areas available: Main Dining, Lounge, Terrace, and Chef's Counter."
    ),
    "payment": (
        "We accept all major credit/debit cards, GoPay, OVO, DANA, "
        "ShopeePay, and bank transfers via Midtrans. "
        "Cash payments are also welcome."
    ),
    "dress_code": (
        "Smart casual is our dress code. We ask that guests avoid "
        "beachwear, flip-flops, and sleeveless shirts for gentlemen."
    ),
    "allergy": (
        "Please inform your server about any allergies before ordering. "
        "Our kitchen handles nuts, dairy, gluten, and shellfish. "
        "We can accommodate most dietary restrictions with advance notice."
    ),
    "parking": (
        "Free valet parking is available at both locations. "
        "Self-parking is also available in the building basement."
    ),
    "wifi": "Free Wi-Fi is available. Ask your server for the password.",
    "private_dining": (
        "We offer private dining for up to 20 guests at our Chef's Counter area. "
        "A set menu is required for private events. "
        "Please contact us 48 hours in advance."
    ),
    "menu_highlight": (
        "Our signature dishes include the Wagyu Ribeye (dry-aged 45 days), "
        "the Tomahawk Steak (1.2kg for sharing), and our Truffle Mushroom Risotto. "
        "All steaks are grilled over imported Japanese binchotan charcoal."
    ),
    "steak_doneness": (
        "We offer the following doneness levels: Blue Rare, Rare, Medium Rare, "
        "Medium, Medium Well, and Well Done. Our chef recommends Medium Rare "
        "for the best flavor and tenderness."
    ),
}

# Intent patterns
INTENT_PATTERNS = [
    (r"\b(hour|open|close|time|when)\b", "hours"),
    (r"\b(downtown|sudirman)\b", "location_downtown"),
    (r"\b(seaside|ancol|pantai)\b", "location_seaside"),
    (r"\b(location|where|address|direction)\b", "locations"),
    (r"\b(reserv|book|table)\b", "reservation"),
    (r"\b(pay|payment|card|credit|debit|gopay|ovo|dana)\b", "payment"),
    (r"\b(dress|wear|attire|code)\b", "dress_code"),
    (r"\b(allerg|dietary|gluten|nut|vegan|vegetarian|halal)\b", "allergy"),
    (r"\b(park|valet)\b", "parking"),
    (r"\b(wifi|internet|wi-fi)\b", "wifi"),
    (r"\b(private|event|party|celebration)\b", "private_dining"),
    (r"\b(menu|dish|recommend|signature|special|popular|best)\b", "menu_highlight"),
    (r"\b(steak|doneness|rare|medium|well done|cook)\b", "steak_doneness"),
    (r"\b(hello|hi|hey|good morning|good evening)\b", "greeting"),
    (r"\b(thank|thanks|thx)\b", "thanks"),
    (r"\b(help|assist|support)\b", "help"),
]

GREETINGS = [
    "Welcome to Royal Steakhouse! How can I assist you today?",
    "Hello! Thank you for reaching out to Royal Steakhouse. What can I help you with?",
]

THANKS_RESPONSES = [
    "You're welcome! Enjoy your dining experience at Royal Steakhouse.",
    "My pleasure! Don't hesitate to ask if you need anything else.",
]

DEFAULT_SUGGESTIONS = [
    "What are your hours?",
    "Where are you located?",
    "How do I make a reservation?",
    "What do you recommend?",
    "What payment methods do you accept?",
]


def process_message(message: str) -> ChatResponse:
    """Process a user message and return a chatbot response."""
    msg_lower = message.lower().strip()

    if not msg_lower:
        return ChatResponse(
            message="I didn't catch that. Could you please rephrase your question?",
            suggestions=DEFAULT_SUGGESTIONS,
        )

    # Check intents by pattern
    matched_intents = []
    for pattern, intent in INTENT_PATTERNS:
        if re.search(pattern, msg_lower):
            matched_intents.append(intent)

    if not matched_intents:
        return ChatResponse(
            message=(
                "I'm not sure I understand. I can help you with information about "
                "our hours, locations, menu, reservations, payment methods, "
                "and dining policies. What would you like to know?"
            ),
            suggestions=DEFAULT_SUGGESTIONS,
        )

    # Handle special intents
    if "greeting" in matched_intents:
        return ChatResponse(
            message=GREETINGS[0],
            suggestions=DEFAULT_SUGGESTIONS,
        )

    if "thanks" in matched_intents:
        return ChatResponse(
            message=THANKS_RESPONSES[0],
            suggestions=["Make a reservation", "View our menu"],
        )

    if "help" in matched_intents:
        return ChatResponse(
            message=(
                "I can help you with:\n"
                "- Restaurant hours and locations\n"
                "- Menu recommendations\n"
                "- Reservations\n"
                "- Payment methods\n"
                "- Dress code and policies\n"
                "- Allergy information\n"
                "- Parking\n"
                "- Private dining\n\n"
                "Just ask your question!"
            ),
            suggestions=DEFAULT_SUGGESTIONS,
        )

    # Handle location query (general)
    if "locations" in matched_intents and "location_downtown" not in matched_intents and "location_seaside" not in matched_intents:
        return ChatResponse(
            message=(
                f"We have two locations:\n\n"
                f"1. **Downtown**: {RESTAURANT_INFO['location_downtown']}\n\n"
                f"2. **Seaside**: {RESTAURANT_INFO['location_seaside']}"
            ),
            suggestions=["How do I get to Downtown?", "Seaside parking info"],
        )

    # Build response from matched info intents
    responses = []
    for intent in matched_intents:
        if intent in RESTAURANT_INFO:
            responses.append(RESTAURANT_INFO[intent])

    if responses:
        combined = "\n\n".join(responses)
        # Generate contextual suggestions
        suggestions = _get_contextual_suggestions(matched_intents)
        return ChatResponse(message=combined, suggestions=suggestions)

    return ChatResponse(
        message="Let me look into that for you. Is there anything specific you'd like to know?",
        suggestions=DEFAULT_SUGGESTIONS,
    )


def _get_contextual_suggestions(intents: list[str]) -> list[str]:
    """Generate follow-up suggestions based on matched intents."""
    suggestion_map = {
        "hours": ["Where are you located?", "Make a reservation"],
        "location_downtown": ["What are your hours?", "Parking info"],
        "location_seaside": ["What are your hours?", "Parking info"],
        "reservation": ["What's the dress code?", "Private dining options"],
        "payment": ["Make a reservation", "View our menu"],
        "menu_highlight": ["How do you cook your steaks?", "Make a reservation"],
        "steak_doneness": ["What do you recommend?", "Allergy information"],
        "allergy": ["What do you recommend?", "Make a reservation"],
        "parking": ["What are your hours?", "Where are you located?"],
        "dress_code": ["Make a reservation", "What do you recommend?"],
        "private_dining": ["Make a reservation", "What do you recommend?"],
    }

    suggestions = []
    for intent in intents:
        if intent in suggestion_map:
            for s in suggestion_map[intent]:
                if s not in suggestions:
                    suggestions.append(s)

    return suggestions[:4] if suggestions else DEFAULT_SUGGESTIONS[:3]
