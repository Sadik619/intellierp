
import logging
import uuid
import requests
import jwt
from jwt.algorithms import RSAAlgorithm
from django.conf import settings
from rest_framework.exceptions import AuthenticationFailed

logger = logging.getLogger(__name__)


class MicrosoftAuthService:

    TIMEOUT = 15

    @classmethod
    def validate_access_token(cls, access_token):

        if not settings.MICROSOFT_CLIENT_ID:
            raise RuntimeError(
                "MICROSOFT_CLIENT_ID is not configured."
            )

        try:
            # 1. Retrieve Microsoft's OpenID configuration.
            metadata_response = requests.get(
                settings.MICROSOFT_OPENID_CONFIG_URL,
                timeout=cls.TIMEOUT
            )
            metadata_response.raise_for_status()
            metadata = metadata_response.json()

            # 2. Retrieve Microsoft's published signing keys.
            jwks_response = requests.get(
                metadata["jwks_uri"],
                timeout=cls.TIMEOUT
            )
            jwks_response.raise_for_status()
            jwks = jwks_response.json()

            # 3. Identify the key used to sign this token.
            unverified_header = jwt.get_unverified_header(
                access_token
            )

            kid = unverified_header.get("kid")

            signing_jwk = next(
                (
                    key for key in jwks["keys"]
                    if key.get("kid") == kid
                ),
                None
            )

            if not signing_jwk:
                raise AuthenticationFailed(
                    "Microsoft signing key was not found."
                )

            # 4. Validate the signing key's issuer.
            unverified_claims = jwt.decode(
                
                access_token,
                options={
                    "verify_signature": False,
                    "verify_exp": False,
                    "verify_aud": False,
                    "verify_iss": False,
                },
                algorithms=["RS256"]
            )

            tenant_id = unverified_claims.get("tid")
            token_issuer = unverified_claims.get("iss")

            # Validate tenant ID format.
            tenant_id = str(uuid.UUID(tenant_id))

            expected_issuer = (
                f"https://login.microsoftonline.com/"
                f"{tenant_id}/v2.0"
            )

            if token_issuer != expected_issuer:
                raise AuthenticationFailed(
                    "Invalid Microsoft token issuer."
                )

            key_issuer = signing_jwk.get("issuer", "")

            allowed_key_issuer = (
                "https://login.microsoftonline.com/"
                "{tenantid}/v2.0"
            )

            fixed_key_issuer = (
                f"https://login.microsoftonline.com/"
                f"{tenant_id}/v2.0"
            )

            if key_issuer not in (
                allowed_key_issuer,
                fixed_key_issuer
            ):
                raise AuthenticationFailed(
                    "Microsoft signing key issuer is invalid."
                )

            # 5. Convert the JWK into a public verification key.
            # public_key = jwt.algorithms.RSAAlgorithm.from_jwk(
            #     __import__("json").dumps(signing_jwk)
            # )
            public_key = RSAAlgorithm.from_jwk(
    __import__("json").dumps(signing_jwk)
)

            # 6. Validate signature, audience, issuer and expiry.
            claims = jwt.decode(
                access_token,
                key=public_key,
                algorithms=["RS256"],
                audience=settings.MICROSOFT_API_AUDIENCE,
                issuer=expected_issuer,
                options={
                    "require": [
                        "exp",
                        "iat",
                        "aud",
                        "iss",
                        "tid",
                    ]
                }
            )

            # Ensure this is a delegated user access token
            # with the permission exposed by IntelliERP.
            scopes = claims.get("scp", "").split()

            if "access_as_user" not in scopes:
                raise AuthenticationFailed(
                    "Microsoft token does not contain access_as_user permission."
                )

            # 7. Require a stable Microsoft object ID.
            object_id = claims.get("oid")

            if not object_id:
                raise AuthenticationFailed(
                    "Microsoft token does not contain an object ID."
                )

            # Use tenant + object ID as the unique identity.
            claims["microsoft_user_id"] = (
                f"{tenant_id}:{object_id}"
            )

            return claims

        except AuthenticationFailed:
            raise

        except (
            requests.RequestException,
            jwt.PyJWTError,
            ValueError,
            KeyError,
            TypeError
        ) as exc:
            logger.warning(
                "Microsoft access token validation failed (%s): %s",
                type(exc).__name__,
                exc
            )
            raise AuthenticationFailed(
                "Microsoft access token validation failed."
            ) from exc