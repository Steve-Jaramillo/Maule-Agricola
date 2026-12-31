import asyncio
import sys
import os
from datetime import date

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

import httpx
from app.core.database import engine, AsyncSessionLocal
from app.models.precio import PrecioMercado
from sqlalchemy.dialects.postgresql import insert as pg_insert

def parse_price(price_str):
    if price_str is None:
        return None
    try:
        return float(price_str.replace(",", "."))
    except (ValueError, AttributeError):
        return None

def parse_volume(volume_str):
    if volume_str is None:
        return None
    try:
        return float(volume_str.replace(",", "."))
    except (ValueError, AttributeError):
        return None

async def fetch_odepa_data():
    params = {
        "resource_id": "580beca0-e87e-4dd4-9e8a-0bd92773f4a6",
        "limit": 32000,
        "filters": '{"Region":"Región del Maule", "Mercado":"Macroferia Regional de Talca"}'
    }
    
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.get("https://datos.odepa.gob.cl/api/action/datastore_search", params=params)
        response.raise_for_status()
        data = response.json()
        return data["result"]["records"]

async def test():
    print("Obteniendo datos de ODEPA...")
    records = await fetch_odepa_data()
    print(f"Registros: {len(records)}")
    
    print("Procesando datos...")
    batch_data = []
    for i, record in enumerate(records):
        try:
            fecha_str = record.get("Fecha")
            if not fecha_str:
                continue
            
            fecha = date.fromisoformat(fecha_str)
            
            precio_promedio = parse_price(record.get("Precio promedio"))
            if precio_promedio is None:
                continue
            
            batch_data.append({
                "fecha": fecha,
                "producto": record.get("Producto", ""),
                "variedad": record.get("Variedad / Tipo"),
                "calidad": record.get("Calidad"),
                "unidad": record.get("Unidad de comercializacion", ""),
                "origen": record.get("Origen"),
                "volumen": parse_volume(record.get("Volumen")),
                "precio_promedio": precio_promedio
            })
        except Exception as e:
            pass
    
    print(f"Registros válidos: {len(batch_data)}")
    
    # Procesar en lotes
    BATCH_SIZE = 500
    async with AsyncSessionLocal() as session:
        for i in range(0, len(batch_data), BATCH_SIZE):
            batch = batch_data[i:i+BATCH_SIZE]
            print(f"  Procesando lote {i//BATCH_SIZE + 1} ({len(batch)} registros)...")
            stmt = pg_insert(PrecioMercado).values(batch)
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
    
    print("¡Completado!")
    await engine.dispose()

asyncio.run(test())