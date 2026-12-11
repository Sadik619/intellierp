from rest_framework import serializers
from .models import Vendor
from rest_framework import serializers

from vendors.models import VendorProduct
from inventory.models import Product
class VendorSerializer(serializers.ModelSerializer):

    class Meta:
        model = Vendor
        fields = [
            "id",
            "company",
            "name",
            "email",
            "phone",
            "address",
        ]
        read_only_fields = ["id", "company"]





class VendorProductSerializer(serializers.ModelSerializer):

    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    product_sku = serializers.CharField(
        source="product.sku",
        read_only=True
    )

    vendor_name = serializers.CharField(
        source="vendor.name",
        read_only=True
    )

    class Meta:
        model = VendorProduct

        fields = [
            "id",
            "vendor",
            "vendor_name",
            "product",
            "product_name",
            "product_sku",
            "vendor_product_code",
            "purchase_price",
            "lead_time_days",
            "created_at",
        ]

        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):

        vendor = attrs.get(
            "vendor",
            self.instance.vendor if self.instance else None
        )

        product = attrs.get(
            "product",
            self.instance.product if self.instance else None
        )

        if vendor and product:
            if vendor.company_id != product.company_id:
                raise serializers.ValidationError(
                    "Vendor and product must belong to the same company."
                )

        return attrs
