from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated
)

from rest_framework.parsers import (
    MultiPartParser,
    FormParser,
)

from .models import Product, Category
from .serializers import (
    ProductSerializer,
    CategorySerializer,
)


class CategoryListView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        categories = Category.objects.all().order_by("name")

        serializer = CategorySerializer(
            categories,
            many=True
        )

        return Response(serializer.data)


class ProductListCreateView(APIView):

    permission_classes = [AllowAny]

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def get(self, request):

        products = Product.objects.filter(
            is_sold=False
        )
        search = request.query_params.get("search")

        if search:
            products = products.filter(
                title__icontains=search
            ) | products.filter(
                description__icontains=search
            )

        

        category = request.query_params.get("category")

        if category is not None:
            try:
                category = int(category)
            except ValueError:
                return Response(
                    {"message": "category must be a valid number"},
                status=status.HTTP_400_BAD_REQUEST
                )


            if not Category.objects.filter(id=category).exists():
                return Response(
                    {"message": "this category id not in a database"},
                status=status.HTTP_400_BAD_REQUEST
                )
            
            products = products.filter(category_id = category)


        min_price = request.query_params.get(
            "min_price"
        )
        if min_price:
            try:
                min_price = float(min_price)
            except ValueError:
                return Response(
            {"message": "min_price must be a valid number"},
            status=status.HTTP_400_BAD_REQUEST
        )
            if min_price < 0:
                return Response(
                        {"message": "min_price must be a +ve number"},
                status=status.HTTP_400_BAD_REQUEST
                    )
        
            if min_price:
                products = products.filter(
                    price__gte=min_price
                )


        max_price = request.query_params.get(
            "max_price"
        )

        if max_price:
            try:
                max_price = float(max_price)

            except ValueError:
                return Response(
            {"message": "max_price must be a valid number"},
            status=status.HTTP_400_BAD_REQUEST
        )

            if max_price < 0:
                return Response(
                        {"message": "max_price must be a +ve number"},
            status=status.HTTP_400_BAD_REQUEST
                    )


            if max_price:
                products = products.filter(
                    price__lte=max_price
                )

        if min_price is not None and max_price is not None:
            if not min_price <= max_price:
                return Response(
                    {"message": "max_price must be greater than min_price"},
                        status=status.HTTP_400_BAD_REQUEST
                )

        ordering = request.query_params.get(
            "ordering","newest"
        )

        if ordering not in ["price_asc", "price_desc", "oldest", "newest"]:
            return Response(
                {"message": "Invalid ordering value"},
                status=status.HTTP_400_BAD_REQUEST
    )

        if ordering == "price_asc":
            products = products.order_by("price")

        elif ordering == "price_desc":
            products = products.order_by("-price")

        elif ordering == "oldest":
            products = products.order_by("created_at")

        else:
            products = products.order_by("-created_at")

        serializer = ProductSerializer(
            products,
            many=True,
            context={"request": request}
        )

        return Response(serializer.data)

    def post(self, request):

        if not request.user.is_authenticated:
            return Response(
                {
                    "message": "Authentication required."
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        serializer = ProductSerializer(
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():

            serializer.save(
                seller=request.user
            )

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class ProductDetailView(APIView):

    permission_classes = [AllowAny]

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def get(self, request, pk):

        try:
            product = Product.objects.get(
                pk=pk
            )
        except Product.DoesNotExist:
            return Response(
                {
                    "message": "Product not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ProductSerializer(
            product,
            context={"request": request}
        )

        return Response(serializer.data)

    def put(self, request, pk):

        if not request.user.is_authenticated:
            return Response(
                {
                    "message": "Authentication required."
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        try:
            product = Product.objects.get(
                pk=pk
            )
        except Product.DoesNotExist:
            return Response(
                {
                    "message": "Product not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )
        if product.is_sold:
            return Response({
                'message': 'sold product cant edit'},
                status=400
                )
        if product.seller != request.user  :
            return Response(
                {
                    "message":
                        "You do not have permission to edit this product."
                },
                status=status.HTTP_403_FORBIDDEN
            )

        

        serializer = ProductSerializer(
            product,
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():

            serializer.save()

            return Response(
                serializer.data
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def delete(self, request, pk):

        if not request.user.is_authenticated:
            return Response(
                {
                    "message": "Authentication required."
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        try:
            product = Product.objects.get(
                pk=pk
            )
        except Product.DoesNotExist:
            return Response(
                {
                    "message": "Product not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )

        if product.is_sold:
            return Response(
                {'message': 'sold product cant edit'},
                status=400
            )

        if product.seller != request.user:
            return Response(
                {
                    "message":
                        "You do not have permission to delete this product."
                },
                status=status.HTTP_403_FORBIDDEN
            )

        product.delete()

        return Response(
            {
                "message": "Product deleted successfully."
            },
            status=status.HTTP_204_NO_CONTENT
        )