"""add external_interface to settings

Revision ID: 5f6a9e1d2c3b
Revises: 
Create Date: 2026-02-09 09:40:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '5f6a9e1d2c3b'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Add external_interface column to settings table
    # Using batch_alter_table for SQLite compatibility
    with op.batch_alter_table('settings', schema=None) as batch_op:
        batch_op.add_column(sa.Column('external_interface', sa.String(), nullable=True, server_default='eth0'))

def downgrade() -> None:
    with op.batch_alter_table('settings', schema=None) as batch_op:
        batch_op.drop_column('external_interface')
