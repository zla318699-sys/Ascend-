from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select

from ..ai.gateway import get_gateway
from ..core.deps import Db, Learner, Me
from ..core.ratelimit import rate_limit
from ..library.router import subject_or_404
from . import schemas as s
from . import service
from .models import Conversation

router = APIRouter(tags=["tutor"])


@router.get("/ai/status")
def read_ai_status(me: Me) -> s.AiStatus:
    providers = [s.ProviderOut(name=p.name, local=p.local) for p in get_gateway().providers]
    return s.AiStatus(available=bool(providers), providers=providers)


@router.get("/tutor/conversations")
def list_conversations(me: Learner, db: Db) -> list[s.ConversationOut]:
    query = (
        select(Conversation)
        .where(Conversation.user_id == me.user_id)
        .order_by(Conversation.updated_at.desc())
        .limit(50)
    )
    return [s.ConversationOut.model_validate(c) for c in db.scalars(query)]


@router.post("/tutor/conversations", status_code=201)
def start_conversation(data: s.ConversationIn, me: Learner, db: Db) -> s.ConversationOut:
    if data.subject_id:
        subject_or_404(db, data.subject_id)
    talk = Conversation(tenant_id=me.tenant_id, user_id=me.user_id, subject_id=data.subject_id)
    db.add(talk)
    db.flush()
    return s.ConversationOut.model_validate(talk)


@router.get("/tutor/conversations/{conversation_id}")
def read_conversation(conversation_id: uuid.UUID, me: Learner, db: Db) -> s.ConversationDetail:
    talk = service.conversation_or_404(db, me, conversation_id)
    found = [s.MessageOut.model_validate(m) for m in service.messages(db, talk.id)]
    return s.ConversationDetail(**s.ConversationOut.model_validate(talk).model_dump(), messages=found)


@router.delete("/tutor/conversations/{conversation_id}", status_code=204)
def delete_conversation(conversation_id: uuid.UUID, me: Learner, db: Db) -> None:
    db.delete(service.conversation_or_404(db, me, conversation_id))


@router.post(
    "/tutor/conversations/{conversation_id}/messages",
    status_code=201,
    dependencies=[Depends(rate_limit("tutor", 60, 3600))],
)
def ask_tutor(conversation_id: uuid.UUID, data: s.MessageIn, me: Learner, db: Db) -> s.MessageOut:
    talk = service.conversation_or_404(db, me, conversation_id)
    return s.MessageOut.model_validate(service.reply(db, me, talk, data.body))
