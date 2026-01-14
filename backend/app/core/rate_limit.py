from slowapi import Limiter
from slowapi.util import get_remote_address

# Create limiter instance
limiter = Limiter(key_func=get_remote_address)

# Rate limit decorators for auth endpoints
# Usage: @limiter.limit("5/minute")

# Default limits by endpoint type:
# - Login: 5 requests per minute (brute force protection)
# - Register: 10 requests per minute (spam protection)
# - Password reset: 3 requests per minute (abuse protection)
# - Email verification: 5 requests per minute
