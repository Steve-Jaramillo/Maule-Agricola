import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

async def check():
    async with AsyncSessionLocal() as session:
        result = await session.execute(text("""
            SELECT conname FROM pg_constraint 
            WHERE conname = 'uq_precios_fecha_producto'
        """))
        print("Constraints encontrados:", result.fetchall())

asyncio.run(check())