from langchain_groq import ChatGroq
from langchain_core.prompts import PromptTemplate
import json, os
from dotenv import load_dotenv

load_dotenv()

llm = ChatGroq(
    model="llama-3.3-70b-versatile",
    temperature=0.3,
    api_key=os.getenv("GROQ_API_KEY")
)

eval_prompt = PromptTemplate(
    input_variables=["questions", "transcript", "emotion_summary", "role", "company"],
    template="""
You are an expert interview evaluator for a {role} position at {company}.

INTERVIEW QUESTIONS ASKED:
{questions}

FULL TRANSCRIPT OF CANDIDATE'S ANSWERS:
{transcript}

CANDIDATE'S EMOTIONAL STATE DURING INTERVIEW (frequency of detected emotions):
{emotion_summary}

TASK:
Evaluate the candidate's overall interview performance. Since this is one continuous
transcript, infer which parts of the answer correspond to which question based on content.

Score these dimensions (0-100 each):
- technical_accuracy: correctness and depth of technical answers
- communication: clarity, structure, articulation
- behavioral_alignment: how well behavioral answers reflect real experience and confidence
- overall: weighted composite of the above

Also provide:
- strengths: 3-4 specific bullet points referencing actual answer content
- weaknesses: 3-4 specific bullet points referencing actual answer content
- improvement_suggestions: 3-4 actionable, specific suggestions

Return ONLY valid JSON in this exact format, no extra text:
{{
  "technical_accuracy": 0,
  "communication": 0,
  "behavioral_alignment": 0,
  "overall": 0,
  "strengths": ["...", "..."],
  "weaknesses": ["...", "..."],
  "improvement_suggestions": ["...", "..."]
}}
"""
)

chain = eval_prompt | llm

def generate_report(questions: list, transcript: str, emotion_summary: dict, role: str, company: str) -> dict:
    questions_text = "\n".join(f"{i+1}. {q['question']}" for i, q in enumerate(questions))
    emotion_text = ", ".join(f"{k}: {v}" for k, v in emotion_summary.items()) if emotion_summary else "No emotion data available"

    try:
        raw = chain.invoke({
            "questions": questions_text,
            "transcript": transcript,
            "emotion_summary": emotion_text,
            "role": role,
            "company": company
        }).content

        start = raw.find('{')
        end = raw.rfind('}') + 1
        json_str = raw[start:end]
        return json.loads(json_str)

    except Exception as e:
        print(f"Evaluation error: {e}")
        return {"error": str(e)}