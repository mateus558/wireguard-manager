"""add client_allowed_ips to peers

Revision ID: a0b1c2d3e4f5
Revises: 5f6a9e1d2c3b
Create Date: 2026-02-09 10:10:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'a0b1c2d3e4f5'
down_revision: Union[str, None] = '5f6a9e1d2c3b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Add client_allowed_ips column to peers table
    with op.batch_alter_table('peers', schema=None) as batch_op:
        batch_op.add_column(sa.Column('client_allowed_ips', sa.String(), nullable=True))

def downgrade() -> None:
    with op.batch_alter_table('peers', schema=None) as batch_op:
        batch_op.drop_column('client_allowed_ips')
