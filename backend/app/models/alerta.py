import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Numeric, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from app.core.database import Base

class CondicionAlerta(str, enum.Enum):
    mayor_que = "mayor_que"
    menor_que = "menor_que"
    igual_a = "igual_a"

class Alerta(Base):
    __tablename__ = "alertas"

    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    producto = Column(String, nullable=False)
    precio_objetivo = Column(Numeric(12, 2), nullable=False)
    condicion = Column(Enum(CondicionAlerta), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    usuario = relationship("Usuario", backref="alertas")