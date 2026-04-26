from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.services.chatbot_service import process_message

router = APIRouter()


class ChatRequest(BaseModel):
    # H-10: Limit input length to prevent abuse
    message: str = Field(..., max_length=500)


class ChatBotResponse(BaseModel):
    message: str
    suggestions: list[str]


@router.post("", response_model=ChatBotResponse)
async def chat(request: ChatRequest):
    """Send a message to the Royal Steakhouse chatbot."""
    result = process_message(request.message)
    return ChatBotResponse(
        message=result.message,
        suggestions=result.suggestions,
    )


@router.get("/suggestions", response_model=list[str])
async def get_suggestions():
    """Get initial chatbot suggestions / quick actions."""
    return [
        "What are your hours?",
        "Where are you located?",
        "How do I make a reservation?",
        "What do you recommend?",
        "What payment methods do you accept?",
        "Do you have parking?",
        "What's the dress code?",
        "Tell me about allergy options",
    ]
