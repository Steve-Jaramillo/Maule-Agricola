import asyncio
import sys
import os
from datetime import date

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

from app.core.database import engine, AsyncSessionLocal
from app.models.precio import PrecioMercado
from sqlalchemy.dialects.postgresql import insert as pg_insert

async def test():
    async with AsyncSessionLocal() as session:
        print("Generando 1000 registros de prueba...")
        batch_data = []
        for i in range(1000):
            batch_data.append({
                "fecha": date(2026, 1, 2),
                "producto": f"Producto {i}",
                "variedad": "Test",
                "calidad": "Primera",
                "unidad": "$/kilo",
                "origen": "Chile",
                "volumen": 100.0,
                "precio_promedio": 1000.0 + i
            })
        
        print("Ejecutando bulk upsert...")
        stmt = pg_insert(PrecioMercado).values(batch_data)
        stmt = stmt.on_conflict_do_update(
            constraint="uq_precios_fecha_producto",
            set_={
                "origen": stmt.excluded.origen,
                "volumen": stmt.excluded.volumen,
                "precio_promedio": stmt.excluded.precio_promedio
            }
        )
        await session.execute(stmt)
        await session.commit()
        print("Commit OK")
    
    await engine.dispose()

asyncio.run(test())