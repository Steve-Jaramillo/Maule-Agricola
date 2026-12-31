import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

from app.core.database import engine, AsyncSessionLocal
from app.models.precio import PrecioMercado
from sqlalchemy import select

async def test():
    async with AsyncSessionLocal() as session:
        print("Probando conexión a BD...")
        result = await session.execute(select(PrecioMercado).limit(1))
        print("Conexión OK")
        
        from datetime import date
        print("Probando insert simple...")
        new_precio = PrecioMercado(
            fecha=date(2026, 1, 1),
            producto="Test Producto",
            variedad="Test Variedad",
            calidad="Primera",
            unidad="$/kilo",
            origen="Test Origen",
            volumen=100.0,
            precio_promedio=1000.0
        )
        session.add(new_precio)
        await session.commit()
        print("Insert OK")
        
        # Limpiar
        await session.delete(new_precio)
        await session.commit()
        print("Limpieza OK")
    
    await engine.dispose()

asyncio.run(test())