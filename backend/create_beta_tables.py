from app.models.beta_invite import BetaInvite
from app.models.beta_feedback import BetaFeedback
from app.core.database import engine
import asyncio

async def create():
    async with engine.begin() as conn:
        await conn.run_sync(BetaInvite.metadata.create_all)
        await conn.run_sync(BetaFeedback.metadata.create_all)
    print("Tables created")

asyncio.run(create())
