from datetime import date
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

Money = Annotated[Decimal, Field(max_digits=18, decimal_places=2, allow_inf_nan=False)]
PositiveMoney = Annotated[Decimal, Field(gt=0, max_digits=18, decimal_places=2, allow_inf_nan=False)]
Name = Annotated[str, Field(min_length=1, max_length=100)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Credentials(Input):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=False)
    username: str = Field(min_length=3, max_length=80, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=12, max_length=128)


class AccountIn(Input):
    name: Name
    type: str = Field(default="checking", min_length=1, max_length=50)
    opening_balance: Money = Decimal("0.00")


class CategoryIn(Input):
    name: Name
    kind: Literal["income", "expense"]


class TransactionIn(Input):
    account_id: int
    to_account_id: int | None = None
    category_id: int | None = None
    kind: Literal["income", "expense", "transfer"]
    amount: PositiveMoney
    date: date
    description: str = Field(min_length=1, max_length=250)
    notes: str = Field(default="", max_length=2000)

    @model_validator(mode="after")
    def valid_transfer(self):
        if self.kind == "transfer":
            if self.to_account_id is None or self.to_account_id == self.account_id or self.category_id:
                raise ValueError("Transfers need distinct accounts and no category")
        elif self.to_account_id is not None or self.category_id is None:
            raise ValueError("Income and expenses need a category and no destination account")
        return self


class BudgetIn(Input):
    month: date
    category_id: int | None = None
    amount: PositiveMoney

    @field_validator("month")
    @classmethod
    def month_start(cls, value):
        if value.day != 1:
            raise ValueError("Use the first day of the month")
        return value


class ImportIn(Input):
    csv_text: str = Field(max_length=1_000_000)
    mapping: dict[str, str]
    account_id: int
    category_id: int
    kind: Literal["income", "expense"]
    skip_duplicates: bool = True
