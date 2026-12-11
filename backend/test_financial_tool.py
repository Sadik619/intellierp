import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from finance.services.financial_tools import get_financial_summary

result = get_financial_summary.invoke({
    "company_id": 1,
    "year": 2026
})

print("\nFinancial Tool Result:")
print(result)