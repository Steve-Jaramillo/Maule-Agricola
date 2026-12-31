import asyncio
import httpx
from dotenv import load_dotenv

load_dotenv()

async def test():
    async with httpx.AsyncClient(timeout=30) as client:
        params = {
            'resource_id': '580beca0-e87e-4dd4-9e8a-0bd92773f4a6',
            'limit': 32000,
            'filters': '{"Region":"Región del Maule", "Mercado":"Macroferia Regional de Talca"}'
        }
        print('Haciendo request...')
        resp = await client.get('https://datos.odepa.gob.cl/api/action/datastore_search', params=params)
        print(f'Status: {resp.status_code}')
        print(f'Registros: {len(resp.json()["result"]["records"])}')

asyncio.run(test())