from datetime import datetime, date
from sqlalchemy import Column, Integer, String, Numeric, Date, DateTime, Index
from app.core.database import Base

class PrecioMercado(Base):
    __tablename__ = "precios_mercado"

    id = Column(Integer, primary_key=True, index=True)
    fecha = Column(Date, index=True, nullable=False)
    producto = Column(String, index=True, nullable=False)
    variedad = Column(String, nullable=True)
    calidad = Column(String, nullable=True)
    unidad = Column(String, nullable=False)
    origen = Column(String, nullable=True)
    volumen = Column(Numeric(12, 2), nullable=True)
    precio_promedio = Column(Numeric(12, 2), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index('ix_precios_fecha_producto', 'fecha', 'producto'),
    )