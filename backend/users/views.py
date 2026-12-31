from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from .serializers import SignupSerializer,LoginSerializer,ProfileSerializer

from rest_framework.permissions import IsAuthenticated
class SignupView(APIView):

    def post(self,request):

        serializer = SignupSerializer(data = request.data)

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message" : "User registered successfully"
                },
                status=status.HTTP_201_CREATED
            )
        return Response(
            serializer.errors,status=status.HTTP_400_BAD_REQUEST
        )


class LoginView(APIView):

    def post(self, request):
        serializer = LoginSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.validated_data['user']

            refresh = RefreshToken.for_user(user)

            return Response({
                "message": "Login successful",
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": {
                    "id": user.id,
                    "name": user.name,
                    "email": user.email,
                }
            })

        return Response(
            serializer.errors,
            status=(
                status.HTTP_401_UNAUTHORIZED
                if 'non_field_errors' in serializer.errors
                else status.HTTP_400_BAD_REQUEST
            )
        )


class ProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self,request):

        serializer = ProfileSerializer(request.user)

        return Response(
            {'profile' : serializer.data,
             'message' : ' user profile'
             
             },
             status=200
        )