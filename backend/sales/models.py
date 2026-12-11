from django.db import models
from users.models import Company
from django.db import models
from inventory.models import Product
# from sales.leads.models import Lead

class Customer(models.Model):
    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE
    )

    name = models.CharField(max_length=200)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class SalesOrder(models.Model):

    STATUS_CHOICES = [
    ("PENDING", "Pending"),
    ("CONFIRMED", "Confirmed"),
    ("PARTIALLY_FULFILLED", "Partially Fulfilled"),
    ("COMPLETED", "Completed"),
    ("CANCELLED", "Cancelled"),
]
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="orders"
    )

    order_date = models.DateField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="PENDING"
    )

    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )
    def recalculate_total(self):
        from django.db.models import Sum

        total = self.items.aggregate(
            total=Sum("subtotal")
        )["total"] or 0

        SalesOrder.objects.filter(
            pk=self.pk
        ).update(total_amount=total)

    def __str__(self):
        return f"Order {self.id}"





class SalesOrderItem(models.Model):

    sales_order = models.ForeignKey(
        SalesOrder,
        on_delete=models.CASCADE,
        related_name="items"
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name="sales_order_items"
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
        self.sales_order.recalculate_total()


    def delete(self, *args, **kwargs):
        order = self.sales_order
        result = super().delete(*args, **kwargs)
        order.recalculate_total()
        return result

    def __str__(self):
        return f"{self.product.name} - Order {self.sales_order_id}"


from django.db import models


class Shipment(models.Model):

    STATUS_CHOICES = [
        ("BOOKED", "Booked"),
        ("PICKED_UP", "Picked Up"),
        ("IN_TRANSIT", "In Transit"),
        ("OUT_FOR_DELIVERY", "Out for Delivery"),
        ("DELIVERED", "Delivered"),
        ("CANCELLED", "Cancelled"),
    ]

    sales_order = models.ForeignKey(
        SalesOrder,
        on_delete=models.PROTECT,
        related_name="shipments"
    )

    warehouse = models.ForeignKey(
        "inventory.Warehouse",
        on_delete=models.PROTECT,
        related_name="shipments"
    )

    tracking_number = models.CharField(
        max_length=100,
        unique=True
    )

    origin = models.CharField(max_length=250)

    destination = models.CharField(max_length=250)

    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default="BOOKED"
    )

    shipment_date = models.DateTimeField(auto_now_add=True)

    expected_delivery_date = models.DateField(
        null=True,
        blank=True
    )

    delivered_at = models.DateTimeField(
        null=True,
        blank=True
    )
    distance_km = models.DecimalField(
    max_digits=10,
    decimal_places=2,
    null=True,
    blank=True
)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.tracking_number

class ShipmentTracking(models.Model):

    shipment = models.ForeignKey(
        Shipment,
        on_delete=models.CASCADE,
        related_name="tracking_history"
    )

    status = models.CharField(
        max_length=30,
        choices=Shipment.STATUS_CHOICES
    )

    location = models.CharField(
        max_length=250,
        blank=True
    )

    remarks = models.TextField(
        blank=True
    )

    updated_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        ordering = ["updated_at"]

    def __str__(self):
        return f"{self.shipment.tracking_number} - {self.status}"
class ShipmentItem(models.Model):

    shipment = models.ForeignKey(
        Shipment,
        on_delete=models.CASCADE,
        related_name="items"
    )

    sales_order_item = models.ForeignKey(
        SalesOrderItem,
        on_delete=models.PROTECT,
        related_name="shipment_items"
    )

    quantity = models.PositiveIntegerField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["shipment", "sales_order_item"],
                name="unique_sales_order_item_per_shipment"
            )
        ]

    def __str__(self):
        return (
            f"{self.sales_order_item.product.name} "
            f"- Shipment {self.shipment_id}"
        )
    