import asyncio
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import select
from app.core.database import engine, AsyncSessionLocal
from app.core.security import get_password_hash
from app.models.usuario import Usuario, RolUsuario


async def create_demo_user():
    demo_email = "demo@mauleagricola.cl"
    demo_password = "Demo1234!"
    demo_nombre = "Usuario Demo"

    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(Usuario).where(Usuario.email == demo_email)
        )
        existing_user = result.scalar_one_or_none()

        if existing_user:
            if existing_user.rol != RolUsuario.premium or not existing_user.is_active:
                existing_user.rol = RolUsuario.premium
                existing_user.is_active = True
                await session.commit()
                print(f"Usuario demo actualizado: {demo_email} (rol=premium, activo=True)")
            else:
                print(f"Usuario demo ya existe sin cambios: {demo_email}")
        else:
            hashed_password = get_password_hash(demo_password)
            new_user = Usuario(
                email=demo_email,
                hashed_password=hashed_password,
                nombre=demo_nombre,
                rol=RolUsuario.premium,
                is_active=True,
            )
            session.add(new_user)
            await session.commit()
            print(f"Usuario demo creado: {demo_email} (rol=premium, activo=True)")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(create_demo_user())