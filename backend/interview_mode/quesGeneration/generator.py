from langchain_groq import ChatGroq
from langchain_core.prompts import PromptTemplate
import json, os
from dotenv import load_dotenv

load_dotenv()

llm = ChatGroq(
    model="llama-3.1-8b-instant",
    temperature=0.5,
    api_key=os.getenv("GROQ_API_KEY")
)

system_instruction = (
    "You are an experienced technical interviewer. Based on the candidate's resume, "
    "job description, and target role, generate interview questions that assess key "
    "skills, concepts, and problem-solving ability specific to THIS candidate. "
    "The tone should be professional."
)

prompt = PromptTemplate(
    input_variables=["role", "company", "experience", "skills", "jd", "resume"],
    template="""
""" + system_instruction + """

CANDIDATE PROFILE:
- Target Role: {role}
- Company: {company}
- Experience Level: {experience}
- Key Skills: {skills}

JOB DESCRIPTION:
{jd}

CANDIDATE'S ACTUAL RESUME:
{resume}

CRITICAL INSTRUCTIONS:
- You MUST reference specific projects, tools, or experiences mentioned in the resume above in at least 3 of the 5 questions
- Example pattern: "I see you built X using Y — can you walk me through how Z worked?"
- Do NOT ask generic textbook questions that ignore the resume content
- The remaining 1-2 questions can test general {role} fundamentals relevant to {company}
- Mix technical and behavioral questions
- Tailor difficulty to experience level: {experience}
- Return ONLY valid JSON, no extra text, no markdown formatting

Return strictly in this JSON format:
{{
  "questions": [
    {{
      "id": 1,
      "question": "...",
      "type": "technical" or "behavioral",
      "topic": "specific topic",
      "difficulty": "easy" or "medium" or "hard"
    }}
  ]
}}
"""
)

chain = prompt | llm

def generate_questions(context: dict) -> list:
    try:
        raw = chain.invoke(context).content

        start = raw.find('{')
        end = raw.rfind('}') + 1
        json_str = raw[start:end]
        result = json.loads(json_str)
        return result.get("questions", [])

    except json.JSONDecodeError as e:
        print(f"Invalid JSON from model: {e}\nRaw: {raw}")
        return []
    except Exception as e:
        print(f"Generation error: {e}")
        return []