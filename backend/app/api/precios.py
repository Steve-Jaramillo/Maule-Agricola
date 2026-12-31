from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, distinct
from app.core.database import get_db
from app.api.dependencies import get_current_user
from app.models.usuario import Usuario, RolUsuario
from app.models.precio import PrecioMercado
from app.schemas.precio import PrecioResponse, HistoricoResponse

router = APIRouter(prefix="/precios", tags=["Precios"])

@router.get("/hoy", response_model=list[PrecioResponse])
async def get_precios_hoy(db: AsyncSession = Depends(get_db)):
    max_date_result = await db.execute(select(func.max(PrecioMercado.fecha)))
    max_date = max_date_result.scalar_one_or_none()
    
    if not max_date:
        return []
    
    result = await db.execute(
        select(PrecioMercado).where(PrecioMercado.fecha == max_date)
    )
    precios = result.scalars().all()
    
    return precios

@router.get("/buscar", response_model=list[PrecioResponse])
async def buscar_precios(
    q: str = Query(..., min_length=1, description="Término de búsqueda para el producto"),
    db: AsyncSession = Depends(get_db)
):
    max_date_result = await db.execute(select(func.max(PrecioMercado.fecha)))
    max_date = max_date_result.scalar_one_or_none()
    
    if not max_date:
        return []
    
    fecha_limite = max_date - timedelta(days=7)
    
    result = await db.execute(
        select(PrecioMercado)
        .where(
            PrecioMercado.producto.ilike(f"%{q}%"),
            PrecioMercado.fecha >= fecha_limite,
            PrecioMercado.fecha <= max_date
        )
        .order_by(PrecioMercado.fecha.desc())
    )
    precios = result.scalars().all()
    
    return precios

@router.get("/sugerencias")
async def get_sugerencias(
    q: str = Query(..., min_length=1, description="Término para autocompletar"),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(distinct(PrecioMercado.producto))
        .where(PrecioMercado.producto.ilike(f"%{q}%"))
        .order_by(PrecioMercado.producto)
        .limit(10)
    )
    sugerencias = result.scalars().all()
    
    return sugerencias

@router.get("/historico/{producto}", response_model=list[HistoricoResponse])
async def get_historico_producto(
    producto: str,
    current_user: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.rol != RolUsuario.premium and current_user.rol != RolUsuario.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acceso denegado. Se requiere suscripción Premium."
        )
    
    result = await db.execute(
        select(PrecioMercado)
        .where(PrecioMercado.producto.ilike(f"%{producto}%"))
        .order_by(PrecioMercado.fecha.desc())
    )
    precios = result.scalars().all()
    
    return precios