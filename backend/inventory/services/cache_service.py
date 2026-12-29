from django.core.cache import cache


class InventoryCacheService:

    PRODUCT_CACHE_TIMEOUT = 300

    @staticmethod
    def get_product_cache_key(company_id):
        return f"products:list:company:{company_id}"

    @classmethod
    def get_products(cls, company_id):
        return cache.get(cls.get_product_cache_key(company_id))

    @classmethod
    def set_products(cls, company_id, data):
        cache.set(
            cls.get_product_cache_key(company_id),
            data,
            cls.PRODUCT_CACHE_TIMEOUT
        )

    @classmethod
    def invalidate_products(cls, company_id):
        cache.delete(cls.get_product_cache_key(company_id))