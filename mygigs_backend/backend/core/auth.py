# authentication.py
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
import jwt
from jwt import PyJWKClient
from django.contrib.auth.models import AnonymousUser



class ClerkUser:
    def __init__(self, payload):
        self.id = payload.get("sub")
        self.email = payload.get("email")
        self.role = payload.get("role", "client")
        self.name = payload.get("name")
        self.is_authenticated = True  # DRF needs this

    def __str__(self):
        return f"ClerkUser<{self.email or self.id}>"
    

class ClerkJWTAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get("Authorization")

        if not auth_header or not auth_header.startswith("Bearer "):
            return None

        token = auth_header.split("Bearer ")[1]

        try:
            # Fetch Clerk's public JWKs dynamically
            jwks_url = "https://wired-ferret-99.clerk.accounts.dev/.well-known/jwks.json"
            jwks_client = PyJWKClient(jwks_url)
            signing_key = jwks_client.get_signing_key_from_jwt(token).key

            # Decode and verify the token
            payload = jwt.decode(
                token,
                signing_key,
                algorithms=["RS256"],
                issuer="https://wired-ferret-99.clerk.accounts.dev",
                options={"verify_aud": False}  # disables 'aud' check
            )

            # ✅ Create a user-like object, not a dict
            class ClerkUser(AnonymousUser):
                def __init__(self, payload):
                    super().__init__()
                    self.id = payload.get("sub")
                    self.email = payload.get("email")
                    self.role = payload.get("role", "client")

                @property
                def is_authenticated(self):
                    return True

                def __str__(self):
                    return f"ClerkUser<{self.email or self.id}>"

            user = ClerkUser(payload)

            print(f"✅ Clerk token valid for: {user.email}")
            print(f"🧠 AUTH USER: {user}")
            print(f"🧠 USER ROLE: {user.role}")
            print(f"🧠 IS AUTHENTICATED: {user.is_authenticated}")

            return (user, None)

        except Exception as e:
            print("❌ Clerk token validation failed:", e)
            raise AuthenticationFailed("Invalid Clerk token") 

def verify_clerk_token(token):
    """
    Verify a Clerk JWT by calling Clerk API.
    Raises AuthenticationFailed if invalid.
    """
    if not token:
        raise AuthenticationFailed("Missing token")

    headers = {
        "Authorization": f"Bearer {CLERK_SECRET_KEY}",
    }

    response = requests.get(
        "https://api.clerk.dev/v1/me",
        headers={"Authorization": f"Bearer {token}"}
    )

    if response.status_code != 200:
        raise AuthenticationFailed("Invalid or expired Clerk token")

    return response.json()  # includes user_id, email, etc.


