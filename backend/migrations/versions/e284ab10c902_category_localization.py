"""Stable localization identity for built-in categories; custom names remain literal."""

from alembic import op
import sqlalchemy as sa

revision = "e284ab10c902"
down_revision = "da853609d57f"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("categories", sa.Column("system_key", sa.String(100), nullable=True))
    categories = sa.table(
        "categories",
        sa.column("name", sa.String),
        sa.column("kind", sa.String),
        sa.column("system_key", sa.String),
    )
    # Existing default names were the only identity available before this migration.
    defaults = {
        "income": ["Salary", "Other income"],
        "expense": [
            "Groceries",
            "Restaurants",
            "Housing",
            "Utilities",
            "Transportation",
            "Shopping",
            "Healthcare",
            "Entertainment",
            "Subscriptions",
            "Education",
            "Other",
        ],
    }
    for kind, names in defaults.items():
        for name in names:
            op.execute(
                categories.update()
                .where(categories.c.name == name, categories.c.kind == kind)
                .values(system_key=name)
            )


def downgrade():
    op.drop_column("categories", "system_key")
