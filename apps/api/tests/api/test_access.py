"""Who may call what, asked of every address at once, so that a new one cannot be left open by mistake."""

import re
import uuid

from helpers import joined

from ascend.main import create_app

STANDS_FOR = {"number": "1", "step": "pause", "slug": "switching"}
# Google sends the browser back to this one. It is not in the published description.
HIDDEN = "GET /integrations/google-drive/callback"

WITHOUT_SIGNING_IN = {
    "GET /health", "GET /auth/options", "POST /auth/register", "POST /auth/login", "POST /auth/recover",
    "POST /auth/code",
    # A knock for a server that sleeps. It takes nothing and tells nothing.
    "POST /system/work",
    # These ask for a signature instead of a session.
    "POST /automation/hooks/intake", "POST /automation/hooks/plan", "POST /automation/hooks/diagnosis",
}  # fmt: skip

# Whoever runs the app. No role in a space opens these.
FOR_THE_OWNER = {
    "GET /students", "POST /students", "POST /students/{student_id}/code", "POST /students/{student_id}/stop",
    "POST /phones/{phone_id}/allow", "POST /phones/{phone_id}/refuse",
}  # fmt: skip

FOR_THE_INSTITUTE = {
    "GET /institute", "GET /institute/members", "GET /institute/audit", "POST /institute/codes",
    "PATCH /institute/members/{user_id}", "DELETE /institute/members/{user_id}",
}  # fmt: skip

FOR_TEACHERS = {
    # The library
    "POST /subjects", "PATCH /subjects/{subject_id}", "DELETE /subjects/{subject_id}", "GET /starters", "POST /starters/{slug}",
    "POST /subjects/{subject_id}/uploads", "PUT /uploads/{upload_id}/parts/{number}", "POST /uploads/{upload_id}/finish",
    "POST /subjects/{subject_id}/documents", "DELETE /documents/{document_id}", "POST /documents/{document_id}/reprocess",
    "PATCH /concepts/{concept_id}", "DELETE /concepts/{concept_id}", "POST /concepts/links", "GET /lessons/{lesson_id}",
    "PATCH /lessons/{lesson_id}", "DELETE /lessons/{lesson_id}", "PATCH /segments/{segment_id}",
    "POST /segments/{segment_id}/restore",
    "GET /integrations/google-drive", "DELETE /integrations/google-drive", "POST /integrations/google-drive/connect",
    "GET /integrations/google-drive/folders", HIDDEN, "POST /subjects/{subject_id}/drive-sync",
    # The question bank: its answers are in it
    "GET /subjects/{subject_id}/questions", "POST /subjects/{subject_id}/questions", "PUT /questions/{question_id}/status",
    # Classes, work and grades
    "POST /classes", "PATCH /classes/{class_id}", "POST /classes/{class_id}/codes", "DELETE /classes/{class_id}/codes",
    "GET /classes/{class_id}/report", "GET /classes/{class_id}/report.csv", "GET /classes/{class_id}/students/{student_id}", "POST /classes/{class_id}/assignments",
    "PATCH /assignments/{assignment_id}", "DELETE /assignments/{assignment_id}", "POST /assignments/{assignment_id}/publish",
    "GET /assignments/{assignment_id}/submissions", "PUT /submissions/{submission_id}/grade",
}  # fmt: skip


def answers(person):
    """What this person gets from every address, with identifiers that belong to nobody."""
    described = create_app().openapi()["paths"]
    every = [f"{method.upper()} {path}" for path, methods in described.items() for method in methods]
    found = {}
    # Signing out goes last: nothing after it would tell anything.
    for address in sorted((*every, HIDDEN), key=lambda a: a.endswith("/auth/logout")):
        method, path = address.replace("/api/v1", "").split(" ")
        real = re.sub(r"{(\w+)}", lambda name: STANDS_FOR.get(name[1], str(uuid.uuid4())), path)
        found[f"{method} {path}"] = person.call(method, real, follow_redirects=False).status_code
    assert len(found) > 120 and max(found.values()) < 500
    return found


def test_every_address_is_closed_to_someone_who_is_not_signed_in(browser):
    assert {a for a, status in answers(browser()).items() if status != 401} == WITHOUT_SIGNING_IN


def test_what_a_teacher_and_a_pupil_are_refused(browser):
    boss = browser().register("institute", name="مدير المعهد")
    for role, refused in (("teacher", FOR_THE_INSTITUTE), ("student", FOR_THE_INSTITUTE | FOR_TEACHERS)):
        person = joined(browser, boss.post("/institute/codes", {"role": role}).json()["code"])
        assert person.me["role"] == role
        assert {a for a, status in answers(person).items() if status == 403} == refused | FOR_THE_OWNER
