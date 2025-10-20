# utils.py
import jwt
from rest_framework.exceptions import AuthenticationFailed

def get_clerk_id_from_token(request):
    """
    Extract Clerk user ID ('sub') from the Authorization Bearer token.
    """
    auth_header = request.headers.get('Authorization')

    if not auth_header or not auth_header.startswith('Bearer '):
        raise AuthenticationFailed("Missing or invalid Authorization header")

    token = auth_header.split(' ')[1]

    try:
        decoded = jwt.decode(token, options={"verify_signature": False})
        clerk_id = decoded.get('sub')
        if not clerk_id:
            raise AuthenticationFailed("Invalid token: no user ID found")
        return clerk_id
    except jwt.DecodeError:
        raise AuthenticationFailed("Failed to decode JWT token")
