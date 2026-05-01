import json
import os
import subprocess
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import hash_password
from app.models.multi_branch import Branch, BranchStatus, BranchType, LibrarySystem, SystemSettings
from app.models.user import User, UserRole
from app.services.setup_service import is_demo_mode, is_setup_required

from .schemas import (
    AdminAccountCreate,
    BrandingCreate,
    DemoWipeRequest,
    DomainUpdate,
    LibraryInfoCreate,
    PoliciesCreate,
    SetupResponse,
    SetupStatusResponse,
)

router = APIRouter(prefix="/setup", tags=["setup"])

_BRANDING_CANDIDATES = [
    Path("/opt/l30/branding.json"),
    Path("/app/branding.json"),
    Path(__file__).resolve().parents[5] / "branding.json",
]

_SEED_FILE_CANDIDATES = [
    Path("/opt/l30/demo/seed.sql"),
    Path("/app/demo/seed.sql"),
    Path(__file__).resolve().parents[5] / "demo" / "seed.sql",
]


def _branding_path() -> Path:
    for p in _BRANDING_CANDIDATES:
        if p.exists():
            return p
    return _BRANDING_CANDIDATES[1]  # default to /app/branding.json


def _seed_file_path() -> Path | None:
    for p in _SEED_FILE_CANDIDATES:
        if p.exists():
            return p
    return None


@router.get("/status", response_model=SetupStatusResponse)
async def get_setup_status(db: AsyncSession = Depends(get_db)) -> SetupStatusResponse:
    settings = get_settings()
    setup_required = await is_setup_required(db)
    demo_mode = await is_demo_mode(db)
    return SetupStatusResponse(
        setup_required=setup_required,
        demo_mode=demo_mode,
        demo_public=settings.demo_public,
    )


@router.post("/admin", response_model=SetupResponse, status_code=status.HTTP_201_CREATED)
async def create_admin_account(
    payload: AdminAccountCreate,
    db: AsyncSession = Depends(get_db),
) -> SetupResponse:
    if not await is_setup_required(db):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Admin account already exists",
        )

    user = User(
        first_name=payload.first_name,
        last_name=payload.last_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=UserRole.SUPER_ADMIN,
        is_active=True,
    )
    db.add(user)
    await db.commit()
    return SetupResponse(success=True, message="Admin account created")


@router.post("/library-info", response_model=SetupResponse)
async def save_library_info(
    payload: LibraryInfoCreate,
    db: AsyncSession = Depends(get_db),
) -> SetupResponse:
    result = await db.execute(select(LibrarySystem).limit(1))
    lib_sys = result.scalar_one_or_none()

    if lib_sys is None:
        lib_sys = LibrarySystem(
            code=payload.code.upper(),
            name=payload.name,
            email=payload.email,
            phone=payload.phone,
            address_line1=payload.address,
            city=payload.city,
            state=payload.state,
            zip_code=payload.zip_code,
            is_active=True,
        )
        db.add(lib_sys)
        await db.flush()

        branch = Branch(
            library_system_id=lib_sys.id,
            code="MAIN",
            name=payload.name,
            short_name=payload.code.upper(),
            branch_type=BranchType.MAIN,
            status=BranchStatus.ACTIVE,
            phone=payload.phone,
            email=payload.email,
            address_line1=payload.address,
            city=payload.city,
            state=payload.state,
            zip_code=payload.zip_code,
        )
        db.add(branch)

        settings_row = SystemSettings(
            library_system_id=lib_sys.id,
            setup_complete=False,
        )
        db.add(settings_row)
    else:
        lib_sys.name = payload.name
        lib_sys.code = payload.code.upper()
        lib_sys.email = payload.email
        lib_sys.phone = payload.phone
        lib_sys.address_line1 = payload.address
        lib_sys.city = payload.city
        lib_sys.state = payload.state
        lib_sys.zip_code = payload.zip_code

    await db.commit()
    return SetupResponse(success=True, message="Library info saved")


@router.post("/branding", response_model=SetupResponse)
async def save_branding(payload: BrandingCreate) -> SetupResponse:
    path = _branding_path()
    existing: dict = {}
    if path.exists():
        try:
            existing = json.loads(path.read_text())
        except (json.JSONDecodeError, OSError):
            pass

    existing.update({
        "primary_color": payload.primary_color,
        "accent_color": payload.accent_color,
    })
    if payload.hero_title is not None:
        existing["hero_title"] = payload.hero_title
    if payload.tagline is not None:
        existing["tagline"] = payload.tagline

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(existing, indent=2))
    return SetupResponse(success=True, message="Branding saved")


@router.post("/branding/logo", response_model=SetupResponse)
async def upload_logo(file: UploadFile = File(...)) -> SetupResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="File must be an image",
        )

    logo_dir = Path("/app/static/branding")
    logo_dir.mkdir(parents=True, exist_ok=True)

    suffix = Path(file.filename or "logo").suffix or ".png"
    logo_path = logo_dir / f"logo{suffix}"
    logo_path.write_bytes(await file.read())

    path = _branding_path()
    existing: dict = {}
    if path.exists():
        try:
            existing = json.loads(path.read_text())
        except (json.JSONDecodeError, OSError):
            pass
    existing["logo_path"] = str(logo_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(existing, indent=2))

    return SetupResponse(success=True, message="Logo uploaded")


@router.post("/policies", response_model=SetupResponse)
async def save_policies(
    payload: PoliciesCreate,
    db: AsyncSession = Depends(get_db),
) -> SetupResponse:
    result = await db.execute(select(SystemSettings).limit(1))
    settings_row = result.scalar_one_or_none()

    if settings_row is None:
        lib_result = await db.execute(select(LibrarySystem).limit(1))
        lib_sys = lib_result.scalar_one_or_none()
        if lib_sys is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Library info must be saved before setting policies",
            )
        settings_row = SystemSettings(library_system_id=lib_sys.id, setup_complete=False)
        db.add(settings_row)

    settings_row.default_loan_period_days = payload.default_loan_period_days
    settings_row.default_renewal_limit = payload.default_renewal_limit
    settings_row.default_hold_limit = payload.default_hold_limit
    settings_row.default_overdue_fine_per_day = payload.default_overdue_fine_per_day
    settings_row.default_max_fine = payload.default_max_fine
    settings_row.grace_period_days = payload.grace_period_days
    settings_row.fine_free_juvenile = payload.fine_free_juvenile
    settings_row.lost_item_threshold_days = payload.lost_item_threshold_days

    await db.commit()
    return SetupResponse(success=True, message="Policies saved")


@router.post("/domain", response_model=SetupResponse)
async def save_domain(payload: DomainUpdate) -> SetupResponse:
    path = _branding_path()
    existing: dict = {}
    if path.exists():
        try:
            existing = json.loads(path.read_text())
        except (json.JSONDecodeError, OSError):
            pass

    existing["domain"] = payload.domain
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(existing, indent=2))
    return SetupResponse(success=True, message="Domain saved")


@router.post("/demo/load", response_model=SetupResponse)
async def load_demo_data(db: AsyncSession = Depends(get_db)) -> SetupResponse:
    if not await is_setup_required(db):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot load demo data: admin account already exists",
        )

    seed_file = _seed_file_path()
    if seed_file is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Demo seed file not found",
        )

    database_url = os.environ.get("DATABASE_URL", "")
    if not database_url:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="DATABASE_URL not configured",
        )

    result = subprocess.run(
        ["psql", database_url, "-f", str(seed_file)],
        capture_output=True,
        text=True,
        timeout=120,
    )
    if result.returncode != 0:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Seed failed: {result.stderr[:500]}",
        )

    return SetupResponse(success=True, message="Demo data loaded")


@router.post("/demo/wipe", response_model=SetupResponse)
async def wipe_demo_data(
    payload: DemoWipeRequest,
    db: AsyncSession = Depends(get_db),
) -> SetupResponse:
    settings = get_settings()
    if settings.demo_public:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Wipe is disabled in public demo mode",
        )

    if payload.confirmation != "DELETE DEMO DATA":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail='confirmation must be exactly "DELETE DEMO DATA"',
        )

    database_url = os.environ.get("DATABASE_URL", "")
    if not database_url:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="DATABASE_URL not configured",
        )

    result = subprocess.run(
        [
            "psql",
            database_url,
            "-c",
            "DO $$ DECLARE r RECORD; BEGIN "
            "FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP "
            "EXECUTE 'TRUNCATE TABLE ' || quote_ident(r.tablename) || ' CASCADE'; "
            "END LOOP; END $$;",
        ],
        capture_output=True,
        text=True,
        timeout=60,
    )
    if result.returncode != 0:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Wipe failed: {result.stderr[:500]}",
        )

    return SetupResponse(success=True, message="All data wiped")


@router.post("/complete", response_model=SetupResponse)
async def complete_setup(db: AsyncSession = Depends(get_db)) -> SetupResponse:
    result = await db.execute(select(SystemSettings).limit(1))
    settings_row = result.scalar_one_or_none()

    if settings_row is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Library info must be saved before completing setup",
        )

    settings_row.setup_complete = True
    await db.commit()
    return SetupResponse(success=True, message="Setup complete")


@router.post("/policies/extract")
async def extract_policies(file: UploadFile = File(...)):
    """Upload a policy document and extract circulation values via AI."""
    from app.services.policy_extraction import extract_policies_from_document

    allowed_types = (
        "application/pdf",
        "text/plain",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )
    if file.content_type and file.content_type not in allowed_types:
        raise HTTPException(status_code=422, detail="File must be PDF, Word, or plain text")

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds 10MB limit")

    try:
        result = await extract_policies_from_document(content, file.filename or "doc.txt")
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"AI extraction failed: {str(e)}")


@router.get('/update-status')
async def get_update_status():
    from app.services.update_checker import get_cached_update_info
    info = get_cached_update_info()
    return {'update_available': info is not None, 'update_info': info}
