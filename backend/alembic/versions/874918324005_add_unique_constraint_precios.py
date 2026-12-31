"""add unique constraint precios

Revision ID: 874918324005
Revises: 7db841935e0e
Create Date: 2026-12-11 22:59:44.315970

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '874918324005'
down_revision: Union[str, Sequence[str], None] = '7db841935e0e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_unique_constraint(
        "uq_precios_fecha_producto",
        "precios_mercado",
        ["fecha", "producto", "variedad", "calidad", "unidad"]
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint(
        "uq_precios_fecha_producto",
        "precios_mercado",
        type_="unique"
    )