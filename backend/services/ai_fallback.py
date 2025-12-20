import os
from openai import OpenAI

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

def ai_evaluate_cv(text: str) -> dict:
    prompt = f"""
You are an HR AI assistant.

Analyze the following CV text and:
1. Guess the most suitable role
2. Give strengths
3. Give weaknesses
4. Rate candidate as Rookie / Pro / Expert

CV:
{text}
"""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.3,
    )

    return {
        "ai_feedback": response.choices[0].message.content
    }
