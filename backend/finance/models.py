from django.db import models
from users.models import Company


class FinanceCategory(models.Model):

    CATEGORY_TYPES = [
        ("INCOME", "Income"),
        ("EXPENSE", "Expense"),
    ]

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="finance_categories"
    )

    name = models.CharField(max_length=100)

    category_type = models.CharField(
        max_length=20,
        choices=CATEGORY_TYPES
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["company", "name", "category_type"],
                name="unique_finance_category_per_company"
            )
        ]

    def __str__(self):
        return f"{self.name} ({self.category_type})"


class Expense(models.Model):

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="expenses"
    )

    category = models.ForeignKey(
        FinanceCategory,
        on_delete=models.PROTECT,
        related_name="expenses"
    )

    description = models.CharField(max_length=250)

    amount = models.DecimalField(
        max_digits=14,
        decimal_places=2
    )

    expense_date = models.DateField()

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.description


class Income(models.Model):

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="incomes"
    )

    category = models.ForeignKey(
        FinanceCategory,
        on_delete=models.PROTECT,
        related_name="incomes"
    )

    description = models.CharField(max_length=250)

    amount = models.DecimalField(
        max_digits=14,
        decimal_places=2
    )

    income_date = models.DateField()

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.description