from rest_framework import serializers
from .models import User
import re

class SignupSerializer(serializers.ModelSerializer):
        password = serializers.CharField(write_only=True)
        confirm_password = serializers.CharField(write_only=True)

        class Meta:
            model = User
            fields = ['name','email','password','confirm_password']

        def validate_email(self, value):
            # Store emails in one consistent form (trimmed + lowercase).
            email = value.strip().lower()
    
            if User.objects.filter(email__iexact=email).exists():
                raise serializers.ValidationError(
                    "This email is already registered."
                )
    
            return email

        def validate_password(self,value):
             password = value

             if len(password) < 6:
                  raise serializers.ValidationError(
                       'password should be 6 characters'
                  )
             elif not re.search(r'[a-z]',password):
                  raise serializers.ValidationError(
                       "Password must contain at least one lowercase letter."
                  )
             
             elif not re.search(r'[A-Z]',password):
                  raise serializers.ValidationError(
                       "Password must contain at least one uppercase letter."
                  )
             
             elif not re.search(r'[0-9]',password):
                  raise serializers.ValidationError(
                       "Password must contain at least one number."
                  )
             
             elif not re.search(r'[^a-zA-Z0-9]',password):
                  raise serializers.ValidationError(
                       "Password must contain at least one special character."
                  )
             

             return value

        def validate(self, data):
              if data['password'] != data['confirm_password']:
                    raise serializers.ValidationError({
                          'confirm_password' : 'password do not match'
                    })
              return data


        def create(self, validated_data):
              validated_data.pop('confirm_password')

              return User.objects.create_user(**validated_data)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        email = data['email'].strip().lower()
        password = data['password']

        # Look the email up case-insensitively so "Safwan123@gmail.com"
        # and " safwan123@gmail.com " both log in to the same account.
        user = User.objects.filter(email__iexact=email).first()

        if user is None or not user.check_password(password):
            raise serializers.ValidationError(
                "Invalid email or password."
            )

        if not user.is_active:
            raise serializers.ValidationError(
                "This account has been disabled."
            )

        data['email'] = email
        data['user'] = user
        return data


class ProfileSerializer(serializers.ModelSerializer):

     class Meta:
          model = User
          fields = ['name','email']