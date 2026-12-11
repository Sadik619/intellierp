from django.db import models
from django.db.models import Sum

from users.models import Company
from vendors.models import Vendor
from inventory.models import Product


class PurchaseOrder(models.Model):

    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("CONFIRMED", "Confirmed"),
        ("RECEIVED", "Received"),
        ("CANCELLED", "Cancelled"),
    ]

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="purchase_orders"
    )

    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.PROTECT,
        related_name="purchase_orders"
    )

    order_date = models.DateField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="PENDING"
    )

    total_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=0
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def recalculate_total(self):
        total = self.items.aggregate(
            total=Sum("subtotal")
        )["total"] or 0

        PurchaseOrder.objects.filter(
            pk=self.pk
        ).update(total_amount=total)

    def __str__(self):
        return f"Purchase Order {self.id}"


class PurchaseOrderItem(models.Model):

    purchase_order = models.ForeignKey(
        PurchaseOrder,
        on_delete=models.CASCADE,
        related_name="items"
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name="purchase_order_items"
    )

    quantity = models.PositiveIntegerField()

    unit_price = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    subtotal = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=0
    )

    def save(self, *args, **kwargs):
        self.subtotal = self.quantity * self.unit_price
        super().save(*args, **kwargs)
        self.purchase_order.recalculate_total()

    def delete(self, *args, **kwargs):
        order = self.purchase_order
        result = super().delete(*args, **kwargs)
        order.recalculate_total()
        return result

    def __str__(self):
        return f"{self.product.name} - PO {self.purchase_order_id}"