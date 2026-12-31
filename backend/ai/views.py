
import logging
from decimal import Decimal, InvalidOperation

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from products.models import Category
from .services import generate_product_description


logger = logging.getLogger(__name__)


class GenerateDescriptionView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        title = request.data.get("title")
        price = request.data.get("price")
        category_input = request.data.get("category")

        logger.info(
            "Generate description request: title=%r price=%r category=%r",
            title,
            price,
            category_input,
        )

        if not title or not price or not category_input:
            return Response(
                {"error": "Title, price and category are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        title = str(title).strip()

        if not title or len(title) > 200:
            return Response(
                {"error": "Title must contain 1 to 200 characters."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            price = Decimal(str(price))

            if not price.is_finite() or price <= 0:
                raise ValueError()

        except (InvalidOperation, ValueError):
            return Response(
                {"error": "Please provide a valid positive price."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            category_value = str(category_input).strip()

            if category_value.isdigit():
                category = Category.objects.filter(
                    id=int(category_value)
                ).first()
            else:
                category = Category.objects.filter(
                    name=category_value
                ).first()

        except (ValueError, TypeError):
            category = None

        if category is None:
            return Response(
                {"error": "Invalid product category."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            logger.info("Starting AI description workflow.")

            result = generate_product_description(
                title=title,
                price=price,
                category=category
            )

            logger.info("AI description workflow completed.")

            return Response(
                {
                    "message": "AI description generated successfully.",

                    "description": result["description"],

                    "analysis": result["analysis"],

                    "market_data": result["market_data"]
                },
                status=status.HTTP_200_OK
            )

        except Exception:

            # Never let the error handler itself crash: log the traceback
            # through logging (safe for Unicode) and always return JSON.
            logger.exception("Generate description failed.")

            return Response(
                {
                    "error": (
                        "Unable to generate product description. "
                        "Please try again in a moment."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
