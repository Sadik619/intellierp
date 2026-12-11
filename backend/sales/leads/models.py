from django.db import models


class Lead(models.Model):

    STATUS_CHOICES = [
        ("NEW", "New"),
        ("CONTACTED", "Contacted"),
        ("QUALIFIED", "Qualified"),
        ("CONVERTED", "Converted"),
        ("LOST", "Lost"),
    ]

    SOURCE_CHOICES = [
        ("WEBSITE", "Website"),
        ("REFERRAL", "Referral"),
        ("SOCIAL_MEDIA", "Social Media"),
        ("EMAIL", "Email"),
        ("OTHER", "Other"),
    ]

    company = models.ForeignKey(
        "users.Company",
        on_delete=models.CASCADE,
        related_name="sales_leads"
    )

    name = models.CharField(max_length=150)
    email = models.EmailField(blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)

    company_name = models.CharField(max_length=200, blank=True, null=True)

    source = models.CharField(
        max_length=30,
        choices=SOURCE_CHOICES,
        default="OTHER"
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="NEW"
    )

    notes = models.TextField(blank=True, null=True)

    assigned_to = models.ForeignKey(
        "auth.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_sales_leads"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

    class Meta:
        ordering = ["-created_at"]