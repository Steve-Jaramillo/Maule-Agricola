import asyncio
import sys
import os
from datetime import date
from typing import Optional

import httpx
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

from app.core.database import engine, AsyncSessionLocal as async_session_maker
from app.models.precio import PrecioMercado

ODEPA_URL = "https://datos.odepa.gob.cl/api/action/datastore_search"
RESOURCE_ID = "580beca0-e87e-4dd4-9e8a-0bd92773f4a6"
LIMIT = 32000
FILTERS = '{"Region":"Región del Maule", "Mercado":"Macroferia Regional de Talca"}'
MAX_RETRIES = 3
TIMEOUT = 30.0

def parse_price(price_str: Optional[str]) -> Optional[float]:
    if price_str is None:
        return None
    try:
        return float(price_str.replace(",", "."))
    except (ValueError, AttributeError):
        return None

def parse_volume(volume_str: Optional[str]) -> Optional[float]:
    if volume_str is None:
        return None
    try:
        return float(volume_str.replace(",", "."))
    except (ValueError, AttributeError):
        return None

async def fetch_odepa_data() -> list[dict]:
    params = {
        "resource_id": RESOURCE_ID,
        "limit": LIMIT,
        "filters": FILTERS
    }
    
    print(f"Conectando a ODEPA API (timeout={TIMEOUT}s)...")
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        for attempt in range(MAX_RETRIES):
            try:
                print(f"  Intento {attempt + 1}/{MAX_RETRIES}...")
                response = await client.get(ODEPA_URL, params=params)
                response.raise_for_status()
                data = response.json()
                
                if data.get("success"):
                    records = data["result"]["records"]
                    print(f"  OK - {len(records)} registros recibidos")
                    return records
                else:
                    raise Exception(f"API returned success=false: {data}")
                    
            except httpx.TimeoutException:
                print(f"  Timeout en intento {attempt + 1}/{MAX_RETRIES}")
            except httpx.HTTPStatusError as e:
                print(f"  Error HTTP {e.response.status_code} en intento {attempt + 1}/{MAX_RETRIES}")
            except Exception as e:
                print(f"  Error en intento {attempt + 1}/{MAX_RETRIES}: {e}")
            
            if attempt < MAX_RETRIES - 1:
                await asyncio.sleep(2 ** attempt)
    
    raise Exception(f"Fallaron todos los {MAX_RETRIES} intentos de conexión a ODEPA")

BATCH_SIZE = 500  # Límite seguro de parámetros para PostgreSQL

async def upsert_precios(session: AsyncSession, records: list[dict]) -> tuple[int, int]:
    insertados = 0
    omitidos = 0
    batch_data = []
    seen_keys = set()
    
    for i, record in enumerate(records):
        try:
            fecha_str = record.get("Fecha")
            if not fecha_str:
                omitidos += 1
                continue
            
            try:
                fecha = date.fromisoformat(fecha_str)
            except ValueError:
                omitidos += 1
                continue
            
            # Mapeo correcto de claves API -> modelo
            precio_promedio = parse_price(record.get("Precio promedio"))
            if precio_promedio is None:
                omitidos += 1
                continue
            
            # Crear clave única para deduplicar
            key = (
                fecha,
                record.get("Producto", ""),
                record.get("Variedad / Tipo"),
                record.get("Calidad"),
                record.get("Unidad de comercializacion", "")
            )
            
            if key in seen_keys:
                omitidos += 1
                continue
            seen_keys.add(key)
            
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
            
            # Procesar lote cuando alcance el tamaño
            if len(batch_data) >= BATCH_SIZE:
                await execute_batch(session, batch_data)
                insertados += len(batch_data)
                batch_data.clear()
                print(f"  Procesados: {insertados} registros...")
            
        except Exception as e:
            omitidos += 1
    
    # Procesar lote final
    if batch_data:
        await execute_batch(session, batch_data)
        insertados += len(batch_data)
    
    return insertados, omitidos


async def execute_batch(session: AsyncSession, batch_data: list[dict]):
    stmt = pg_insert(PrecioMercado).values(batch_data)
    stmt = stmt.on_conflict_do_update(
        index_elements=["fecha", "producto", "variedad", "calidad", "unidad"],
        set_={
            "origen": stmt.excluded.origen,
            "volumen": stmt.excluded.volumen,
            "precio_promedio": stmt.excluded.precio_promedio
        }
    )
    await session.execute(stmt)
    await session.commit()

async def main():
    print("Iniciando ingesta de datos ODEPA...")
    
    try:
        records = await fetch_odepa_data()
        print(f"Registros obtenidos de ODEPA: {len(records)}")
        
        async with async_session_maker() as session:
            print("Iniciando upsert en base de datos...")
            insertados, omitidos = await upsert_precios(session, records)
            print("Commit final completado")
        
        print(f"Resumen: Insertados/Actualizados: {insertados}, Omitidos: {omitidos}")
        
    except Exception as e:
        print(f"Error fatal: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
    finally:
        await engine.dispose()

if __name__ == "__main__":
    asyncio.run(main())