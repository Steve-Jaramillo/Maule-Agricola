import re
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base
from app.core.config import settings

# 1. Limpiar la URL para que asyncpg no se queje
database_url = settings.DATABASE_URL
if database_url:
    database_url = re.sub(r'[?&]sslmode=[^&]*', '', database_url)
    database_url = re.sub(r'[?&]channel_binding=[^&]*', '', database_url)
    database_url = database_url.rstrip('?&')

# 2. Crear el motor forzando SSL (para Neon)
engine = create_async_engine(
    database_url,
    echo=False,
    connect_args={"ssl": True} 
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session