from django.db import transaction
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from products.models import Product


class CheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):

        product_ids = request.data.get("product_ids", [])

        if not isinstance(product_ids,list):
            return Response(
                {"message": "product_ids must be a list"},
                status=400
            )

        product_ids = list(set(product_ids))


        if not product_ids:
            return Response(
                {"message": "No products selected"},
                status=400
            )

        products = list(Product.objects.select_for_update().filter(
            id__in=product_ids,
            is_sold=False
        ))


        if len(products) != len(product_ids):
            return Response(
                {"message": "One or more products are already sold or unavailable"},
                status=400
            )
        for product in products:
            if product.seller == request.user:
                return Response({
                    'message' : 'owner cant buy own product'

                },status=400
                )
        for product in products:
            product.is_sold = True

        Product.objects.bulk_update(products, ["is_sold"])

        return Response(
            {
                "message": "Checkout successful",
                "product_ids": product_ids
            },
            status=200
        )