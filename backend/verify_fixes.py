#!/usr/bin/env python
"""Verification script to confirm all import and syntax fixes"""
import sys

def verify_imports():
    """Verify all critical imports work"""
    print("=" * 70)
    print("VERIFYING IMPORTS...")
    print("=" * 70)

    errors = []

    # Test 1: Verify correct exceptions can be imported
    try:
        import jwt
        from jwt.exceptions import PyJWTError as JWTError
        print("✓ jwt imports (PyJWTError as JWTError) - PASS")
    except ImportError as e:
        errors.append(f"✗ jwt imports failed: {e}")
        print(f"✗ jwt imports failed: {e}")

    # Test 2: Verify security functions exist and are correct
    try:
        from app.core.security import (
            PasswordValidationError,
            blacklist_token,
            create_access_token,
            create_refresh_token,
            decode_token,
            hash_password,
            is_token_blacklisted,
            validate_password,  # NOT validate_password_strength
            verify_password,
            verify_token
        )
        print("✓ All security functions imported correctly - PASS")
    except ImportError as e:
        errors.append(f"✗ Security imports failed: {e}")
        print(f"✗ Security imports failed: {e}")

    # Test 3: Verify test files can be imported
    try:
        import tests.unit.test_auth
        print("✓ test_auth.py imports successfully - PASS")
    except Exception as e:
        errors.append(f"✗ test_auth.py import failed: {e}")
        print(f"✗ test_auth.py import failed: {e}")

    try:
        import tests.unit.test_auth_aggressive
        print("✓ test_auth_aggressive.py imports successfully - PASS")
    except Exception as e:
        errors.append(f"✗ test_auth_aggressive.py import failed: {e}")
        print(f"✗ test_auth_aggressive.py import failed: {e}")

    try:
        import tests.unit.test_validation
        print("✓ test_validation.py imports successfully - PASS")
    except Exception as e:
        errors.append(f"✗ test_validation.py import failed: {e}")
        print(f"✗ test_validation.py import failed: {e}")

    try:
        import tests.unit.test_models
        print("✓ test_models.py imports successfully - PASS")
    except Exception as e:
        errors.append(f"✗ test_models.py import failed: {e}")
        print(f"✗ test_models.py import failed: {e}")

    return errors

def verify_functionality():
    """Verify basic functionality"""
    print("\n" + "=" * 70)
    print("VERIFYING FUNCTIONALITY...")
    print("=" * 70)

    errors = []

    # Test password hashing
    try:
        from app.core.security import hash_password, verify_password, validate_password
        password = "TestPassword123!"
        hashed = hash_password(password)
        assert verify_password(password, hashed), "Password verification failed"
        print("✓ Password hashing and verification - PASS")
    except Exception as e:
        errors.append(f"✗ Password hashing test failed: {e}")
        print(f"✗ Password hashing test failed: {e}")

    # Test password validation
    try:
        from app.core.security import validate_password, PasswordValidationError

        # Valid password
        validate_password("ValidPassword123!")
        print("✓ Password validation accepts strong passwords - PASS")

        # Invalid password (too short)
        try:
            validate_password("Short1!")
            errors.append("✗ Password validation should reject short passwords")
            print("✗ Password validation should reject short passwords - FAIL")
        except PasswordValidationError:
            print("✓ Password validation rejects short passwords - PASS")
    except Exception as e:
        errors.append(f"✗ Password validation test failed: {e}")
        print(f"✗ Password validation test failed: {e}")

    # Test token creation
    try:
        from app.core.security import create_access_token, verify_token
        import jwt

        token = create_access_token("test@example.com")
        payload = verify_token(token)
        assert payload["sub"] == "test@example.com", "Token subject mismatch"
        assert payload["type"] == "access", "Token type mismatch"
        print("✓ Token creation and verification - PASS")
    except Exception as e:
        errors.append(f"✗ Token test failed: {e}")
        print(f"✗ Token test failed: {e}")

    # Test expired token raises correct exception
    try:
        from datetime import timedelta
        from app.core.security import create_access_token, verify_token
        import jwt

        expired_token = create_access_token("test@example.com", expires_delta=timedelta(seconds=-1))
        try:
            verify_token(expired_token)
            errors.append("✗ Expired token should raise ExpiredSignatureError")
            print("✗ Expired token should raise ExpiredSignatureError - FAIL")
        except jwt.ExpiredSignatureError:
            print("✓ Expired token raises ExpiredSignatureError - PASS")
    except Exception as e:
        errors.append(f"✗ Expired token test failed: {e}")
        print(f"✗ Expired token test failed: {e}")

    # Test invalid token raises JWTError
    try:
        from app.core.security import verify_token
        from jwt.exceptions import PyJWTError as JWTError

        try:
            verify_token("invalid.token.here")
            errors.append("✗ Invalid token should raise JWTError")
            print("✗ Invalid token should raise JWTError - FAIL")
        except JWTError:
            print("✓ Invalid token raises JWTError - PASS")
    except Exception as e:
        errors.append(f"✗ Invalid token test failed: {e}")
        print(f"✗ Invalid token test failed: {e}")

    return errors

def main():
    """Main verification"""
    import_errors = verify_imports()
    func_errors = verify_functionality()

    all_errors = import_errors + func_errors

    print("\n" + "=" * 70)
    print("SUMMARY")
    print("=" * 70)

    if all_errors:
        print(f"\nFound {len(all_errors)} error(s):\n")
        for error in all_errors:
            print(f"  {error}")
        return 1
    else:
        print("\n✓ All verifications passed!")
        return 0

if __name__ == "__main__":
    sys.exit(main())
