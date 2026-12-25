from __future__ import annotations

import uuid
from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Query
from sqlalchemy import select

from ..core.deps import Db, Learner
from ..core.errors import invalid, not_found
from ..library.router import subject_or_404
from . import recovery, service
from . import schemas as s
from .models import Milestone

router = APIRouter(tags=["planner"])


@router.get("/availability")
def read_availability(me: Learner, db: Db) -> s.AvailabilityOut:
    return service.read_hours(db, me.user_id)


@router.put("/availability")
def write_availability(data: s.AvailabilityIn, me: Learner, db: Db) -> s.AvailabilityOut:
    return service.write_hours(db, me, data.windows)


@router.get("/milestones")
def list_milestones(me: Learner, db: Db) -> list[s.MilestoneOut]:
    desk = service.Desk(db, me)
    return [service.describe_milestone(desk, m) for m in desk.milestones]


@router.post("/milestones", status_code=201)
def create_milestone(data: s.MilestoneIn, me: Learner, db: Db) -> s.MilestoneOut:
    """An exam or a deadline. The plan and the reviews work back from it."""
    subject_or_404(db, data.subject_id)
    desk = service.Desk(db, me)
    if data.day < desk.today:
        raise invalid("in_the_past", "Choose a day that has not passed")
    milestone = Milestone(tenant_id=me.tenant_id, user_id=me.user_id, **data.model_dump())
    db.add(milestone)
    db.flush()
    return service.describe_milestone(desk, milestone)


@router.delete("/milestones/{milestone_id}", status_code=204)
def delete_milestone(milestone_id: uuid.UUID, me: Learner, db: Db) -> None:
    found = db.scalar(select(Milestone).where(Milestone.id == milestone_id, Milestone.user_id == me.user_id))
    if found is None:
        raise not_found("date")
    db.delete(found)


@router.get("/plan")
def read_plan(
    me: Learner, db: Db, start: date | None = None, days: Annotated[int, Query(ge=1, le=31)] = 7
) -> s.PlanOut:
    return service.view(db, me, start, days)


@router.post("/plan/rebuild")
def rebuild_plan(me: Learner, db: Db) -> s.PlanOut:
    service.rebuild(db, me)
    return service.view(db, me, None, 7)


@router.get("/plan/recovery")
def offer_recovery(me: Learner, db: Db) -> s.RecoveryOut:
    """Where the missed blocks would go. Nothing changes until the learner says so."""
    return recovery.offer(db, me)


@router.post("/plan/recovery")
def accept_recovery(data: s.RecoveryIn, me: Learner, db: Db) -> s.RecoveredOut:
    return recovery.accept(db, me, data.moves)


@router.post("/plan/recovery/undo")
def undo_recovery(data: s.RecoveredOut, me: Learner, db: Db) -> s.PlanOut:
    recovery.undo(db, me, data)
    return service.view(db, me, None, 7)


@router.post("/plan/blocks", status_code=201)
def create_block(data: s.BlockIn, me: Learner, db: Db) -> s.BlockOut:
    return service.show_block(db, me, service.add_block(db, me, data))


@router.patch("/plan/blocks/{block_id}")
def update_block(block_id: uuid.UUID, data: s.BlockPatch, me: Learner, db: Db) -> s.BlockOut:
    block = service.block_or_404(db, me, block_id)
    service.change_block(db, me, block, data)
    return service.show_block(db, me, block)


@router.delete("/plan/blocks/{block_id}", status_code=204)
def delete_block(block_id: uuid.UUID, me: Learner, db: Db) -> None:
    db.delete(service.block_or_404(db, me, block_id))


@router.get("/focus/current")
def read_focus(me: Learner, db: Db) -> s.FocusOut | None:
    session = service.current_focus(db, me.user_id)
    return service.show_focus(session) if session else None


@router.post("/focus", status_code=201)
def start_focus(data: s.FocusIn, me: Learner, db: Db) -> s.FocusOut:
    return service.show_focus(service.start_focus(db, me, data))


@router.post("/focus/{focus_id}/{step}")
def move_focus(
    focus_id: uuid.UUID, step: Literal["pause", "resume", "finish", "cancel"], me: Learner, db: Db
) -> s.FocusOut:
    return service.show_focus(service.move_focus(db, me, focus_id, step))
