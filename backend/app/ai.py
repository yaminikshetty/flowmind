import os
import re
import datetime
from typing import Optional, Dict, Any
from openai import OpenAI
from sqlalchemy.orm import Session
from app.config import settings
from app.models import AIRequest

# Initialize OpenAI client if key is set
client = None
if settings.OPENAI_API_KEY:
    client = OpenAI(api_key=settings.OPENAI_API_KEY)

def evaluate_ai_call(
    user_id: int,
    module_type: str,
    prompt: str,
    db: Session,
    config: Optional[Dict[str, Any]] = None
) -> str:
    """
    Executes an AI operation using OpenAI if a key is provided, 
    otherwise falls back to a smart, keyword-based context simulator.
    """
    response_text = ""
    tokens_used = 0
    config = config or {}

    if client:
        try:
            # Prepare standard message
            system_instruction = config.get("system_instruction", "You are an intelligent workflow agent assisting a small business.")
            messages = [
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": prompt}
            ]
            
            completion = client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=messages,
                temperature=config.get("temperature", 0.7),
                max_tokens=config.get("max_tokens", 500)
            )
            response_text = completion.choices[0].message.content or ""
            tokens_used = completion.usage.total_tokens if completion.usage else 150
        except Exception as e:
            # On API error, fallback to simulator but log error message
            response_text = f"[OpenAI Error: {str(e)} - Falling back to Simulator] "
            sim_res, sim_tokens = run_smart_simulator(module_type, prompt)
            response_text += sim_res
            tokens_used = sim_tokens
    else:
        # Run local simulator
        response_text, tokens_used = run_smart_simulator(module_type, prompt)

    # Save details to database for audit logs and real-time dashboard analytics
    ai_log = AIRequest(
        user_id=user_id,
        module_type=module_type,
        prompt=prompt,
        response=response_text,
        tokens_used=tokens_used,
        timestamp=datetime.datetime.utcnow()
    )
    db.add(ai_log)
    db.commit()
    db.refresh(ai_log)
    
    return response_text

def run_smart_simulator(module_type: str, prompt: str) -> (str, int):
    """
    Returns realistic responses and estimated token usages based on prompts 
    to make the app completely functional out-of-the-box.
    """
    text_lower = prompt.lower()
    
    if module_type == "lead_scorer":
        # Identify high value leads
        high_signals = ["budget", "enterprise", "pricing", "pricing plan", "$", "dollars", "ceo", "director", "purchase", "urgent", "immediately", "immediate"]
        med_signals = ["interested", "question", "demo", "setup", "configure"]
        
        has_high = any(sig in text_lower for sig in high_signals) or len(re.findall(r'\b\d{4,}\b', text_lower)) > 0
        has_med = any(sig in text_lower for sig in med_signals)
        
        if has_high:
            priority = "High Priority"
            reason = "Detected commercial signals (high budget, urgent timeline, or high executive title)."
        elif has_med:
            priority = "Medium Priority"
            reason = "Detected curiosity signals (requested product demo, onboarding, or configuration assistance)."
        else:
            priority = "Low Priority"
            reason = "Standard user inquiry with minimal transaction intent."
            
        return f"{priority} - Reason: {reason}", 45
        
    elif module_type == "sentiment_analysis":
        pos_words = ["love", "great", "excellent", "happy", "perfect", "good", "amazing", "smooth", "awesome", "recommend"]
        neg_words = ["broken", "bad", "hate", "terrible", "issue", "crash", "bug", "fail", "slow", "error", "worst", "refund"]
        
        pos_count = sum(1 for w in pos_words if w in text_lower)
        neg_count = sum(1 for w in neg_words if w in text_lower)
        
        if neg_count > pos_count:
            return "Negative", 30
        elif pos_count > neg_count:
            return "Positive", 30
        else:
            return "Neutral", 30
            
    elif module_type == "email_summarization":
        # Simulate text extraction
        sentences = [s.strip() for s in prompt.split(".") if len(s.strip()) > 8]
        if not sentences:
            return "Inquiry is empty or too short to summarize.", 15
            
        summary_points = []
        summary_points.append(f"Primary focus: User sent an message inquiring about '{sentences[0][:80]}...'.")
        if len(sentences) > 1:
            summary_points.append(f"Secondary points: User commented that '{sentences[1][:80]}...'.")
        summary_points.append("Action recommended: Automated lead scoring or quick support response.")
        
        summary = "AI Summarized Highlights:\n- " + "\n- ".join(summary_points)
        return summary, 90
        
    elif module_type == "content_generation":
        # Custom templates
        if "reply" in text_lower or "email" in text_lower or "response" in text_lower:
            # Check context
            sentiment = "Positive"
            if "negative" in text_lower or "unhappy" in text_lower:
                sentiment = "Negative"
            
            if sentiment == "Negative":
                reply = (
                    "Dear Customer,\n\n"
                    "We are incredibly sorry to hear that you had an issue with our platform. "
                    "Our engineering team has been notified, and we are working to resolve this immediately.\n\n"
                    "Thank you for your patience.\nBest Regards,\nCustomer Support Team"
                )
            else:
                reply = (
                    "Dear Partner,\n\n"
                    "Thank you so much for reaching out to us! We are thrilled to assist you. "
                    "One of our onboarding specialists will follow up with you within the next hour to outline the next steps.\n\n"
                    "Have a fantastic day!\nBest Regards,\nCustomer Support Team"
                )
            return reply, 120
        else:
            # General product/description generator
            generated = (
                "FlowMind Automated Generation Output:\n"
                "We appreciate your business. FlowMind automates workflow pathways in real time. "
                "The target content query has been evaluated against current knowledge systems."
            )
            return generated, 80
            
    else:
        return "Generic AI Agent Evaluation: Success. The prompt input has been processed successfully.", 50
