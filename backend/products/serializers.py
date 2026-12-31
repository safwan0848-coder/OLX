from rest_framework import serializers

from .models import Product, Category
import re
import unicodedata
class ProductSerializer(serializers.ModelSerializer):

    seller = serializers.ReadOnlyField(
        source="seller.id"
    )

    category_name = serializers.ReadOnlyField(
        source="category.name"
    )

    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product

        fields = [
            "id",
            "seller",
            "category",
            "category_name",
            "title",
            "description",
            "price",
            "image",
            "image_url",
            "is_sold",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "seller",
            "image_url",
            "is_sold",
            "created_at",
            "updated_at",
        ]

    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get("request")

            if request:
                return request.build_absolute_uri(
                    obj.image.url
                )

            return obj.image.url

        return None

    def validate_title(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Title cannot be empty."
            )

        if len(value) < 5:
            raise serializers.ValidationError(
                "Title should contain at least 5 characters."
            )

        # Allow letters, numbers and spaces
        if not re.fullmatch(r'[a-zA-Z0-9 ]+', value):
            raise serializers.ValidationError(
                "Title should contain only letters and numbers."
            )

        # Reject numbers only
        if not re.search(r'[a-zA-Z]', value):
            raise serializers.ValidationError(
                "Title must contain at least one letter."
            )

        return value

    
    import unicodedata

    def validate_description(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError("Description cannot be empty.")

        if len(value) < 10:
            raise serializers.ValidationError(
                "Description must contain at least 10 characters."
            )

        if not all(
            unicodedata.category(char)[0] in "LNPS" or char.isspace()
            for char in value
        ):
            raise serializers.ValidationError(
                "Description contains invalid characters."
            )

        if not any(char.isalpha() for char in value):
            raise serializers.ValidationError(
                "Description must contain at least one letter."
            )

        return value


    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Price must be greater than zero."
            )

        return value


class CategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = Category

        fields = [
            "id",
            "name",
        ]