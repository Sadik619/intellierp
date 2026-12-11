from rest_framework import serializers

from .models import FinanceCategory, Expense, Income


class FinanceCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = FinanceCategory

        fields = [
            "id",
            "company",
            "name",
            "category_type",
            "created_at",
        ]

        read_only_fields = ["id", "created_at"]


class ExpenseSerializer(serializers.ModelSerializer):

    class Meta:
        model = Expense

        fields = [
            "id",
            "company",
            "category",
            "description",
            "amount",
            "expense_date",
            "created_at",
        ]

        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):
        company = attrs.get(
            "company",
            getattr(self.instance, "company", None)
        )

        category = attrs.get(
            "category",
            getattr(self.instance, "category", None)
        )

        amount = attrs.get(
            "amount",
            getattr(self.instance, "amount", None)
        )

        if amount is not None and amount <= 0:
            raise serializers.ValidationError({
                "amount": "Expense amount must be greater than zero."
            })

        if company and category:
            if category.company_id != company.id:
                raise serializers.ValidationError(
                    "Category must belong to the selected company."
                )

            if category.category_type != "EXPENSE":
                raise serializers.ValidationError(
                    "Please select an expense category."
                )

        return attrs


class IncomeSerializer(serializers.ModelSerializer):

    class Meta:
        model = Income

        fields = [
            "id",
            "company",
            "category",
            "description",
            "amount",
            "income_date",
            "created_at",
        ]

        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):
        company = attrs.get(
            "company",
            getattr(self.instance, "company", None)
        )

        category = attrs.get(
            "category",
            getattr(self.instance, "category", None)
        )

        amount = attrs.get(
            "amount",
            getattr(self.instance, "amount", None)
        )

        if amount is not None and amount <= 0:
            raise serializers.ValidationError({
                "amount": "Income amount must be greater than zero."
            })

        if company and category:
            if category.company_id != company.id:
                raise serializers.ValidationError(
                    "Category must belong to the selected company."
                )

            if category.category_type != "INCOME":
                raise serializers.ValidationError(
                    "Please select an income category."
                )

        return attrs