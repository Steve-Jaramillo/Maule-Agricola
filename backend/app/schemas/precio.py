from datetime import date
from pydantic import BaseModel
from typing import Optional

class PrecioResponse(BaseModel):
    id: int
    fecha: date
    producto: str
    variedad: Optional[str] = None
    calidad: Optional[str] = None
    unidad: str
    precio_promedio: float
    volumen: Optional[float] = None

    class Config:
        from_attributes = True

class HistoricoResponse(PrecioResponse):
    pass