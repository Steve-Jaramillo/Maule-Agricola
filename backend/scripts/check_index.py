import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

async def check():
    async with AsyncSessionLocal() as session:
        # Ver índices únicos de la tabla
        result = await session.execute(text("""
            SELECT indexname, indexdef 
            FROM pg_indexes 
            WHERE tablename = 'precios_mercado'
        """))
        for row in result.fetchall():
            print(f"Índice: {row[0]}")
            print(f"  Def: {row[1]}")
            print()

asyncio.run(check())