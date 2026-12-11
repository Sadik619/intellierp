from django.contrib import admin
from .models import (
    Product,
    Warehouse,
    WarehouseStock,
    StockMovement
)

admin.site.register(Product)
admin.site.register(Warehouse)
admin.site.register(WarehouseStock)
admin.site.register(StockMovement)