import re

from app.jobs.schemas import SkillCoverage


def normalize(text: str) -> str:
    """Lowercase and turn punctuation into spaces, keeping + and # for names like C++ and C#."""
    return " ".join(re.sub(r"[^a-z0-9+#]+", " ", text.lower()).split())


def skill_coverage(skills: list[str], resume_text: str) -> SkillCoverage:
    """A skill counts as covered if it appears as whole words anywhere in the resume."""
    haystack = f" {normalize(resume_text)} "
    covered, missing = [], []
    for skill in skills:
        found = f" {normalize(skill)} " in haystack
        (covered if found else missing).append(skill)
    return SkillCoverage(covered=covered, missing=missing)
