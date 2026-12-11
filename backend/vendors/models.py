from django.db import models
from users.models import Company


class Vendor(models.Model):

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE
    )

    name = models.CharField(max_length=200)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)

    def __str__(self):
        return self.name

class VendorProduct(models.Model):

    vendor = models.ForeignKey(
        "vendors.Vendor",
        on_delete=models.CASCADE,
        related_name="vendor_products"
    )

    product = models.ForeignKey(
        "inventory.Product",
        on_delete=models.CASCADE,
        related_name="vendor_products"
    )

    vendor_product_code = models.CharField(
        max_length=100,
        blank=True
    )

    purchase_price = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    lead_time_days = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["vendor", "product"],
                name="unique_vendor_product"
            )
        ]