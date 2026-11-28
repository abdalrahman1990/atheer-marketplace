import base64
import hashlib
import hmac
import json
import re
import time
import uuid
from contextlib import asynccontextmanager
from typing import Annotated, Any

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from .config import settings
from .db import (
    AdServiceModel,
    BookingModel,
    CalendarSlotModel,
    ChatMessageModel,
    CountryModel,
    DisputeModel,
    InfluencerModel,
    InfluencerPhotoModel,
    LedgerEntryModel,
    NotificationModel,
    SessionLocal,
    SocialAccountModel,
    UserModel,
    init_mysql_schema_and_seed,
    now_utc_label,
    verify_password,
)
from .schemas import (
    AddPhotoRequest,
    AddServiceRequest,
    AddSlotRequest,
    CreateBookingRequest,
    CreateMessageRequest,
    DecideDisputeRequest,
    DeliverableRequest,
    LinkSocialRequest,
    LoginRequest,
    RespondBookingRequest,
    ReviewDraftRequest,
    SubmitLicenseRequest,
    UpdateCountryFeeRequest,
)


class ApiError(Exception):
    def __init__(self, status_code: int, error_ar: str, error_en: str):
        self.status_code = status_code
        self.error_ar = error_ar
        self.error_en = error_en


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def issue_token(user: UserModel) -> str:
    payload = {
        "uid": user.id,
        "role": user.role,
        "exp": int(time.time()) + settings.token_ttl_seconds,
    }
    encoded = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).decode("utf-8").rstrip("=")
    sig = hmac.new(settings.auth_secret.encode("utf-8"), encoded.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{encoded}.{sig}"


def decode_token(token: str) -> dict[str, Any]:
    if "." not in token:
        raise ApiError(401, "رمز الدخول غير صالح.", "Invalid authentication token.")
    encoded, sig = token.split(".", 1)
    expected = hmac.new(settings.auth_secret.encode("utf-8"), encoded.encode("utf-8"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        raise ApiError(401, "توقيع رمز الدخول غير صحيح.", "Invalid token signature.")
    padded = encoded + "=" * (-len(encoded) % 4)
    payload = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
    if payload.get("exp", 0) < int(time.time()):
        raise ApiError(401, "انتهت صلاحية الجلسة.", "Session expired.")
    return payload


def get_current_user(
    authorization: Annotated[str | None, Header()] = None,
    db: Session = Depends(get_db),
) -> UserModel:
    if not authorization or not authorization.startswith("Bearer "):
        raise ApiError(401, "يجب تسجيل الدخول أولاً.", "Authentication required.")
    payload = decode_token(authorization.split(" ", 1)[1].strip())
    user = db.get(UserModel, payload.get("uid"))
    if not user:
        raise ApiError(401, "المستخدم غير موجود.", "User account not found.")
    return user


def require_roles(user: UserModel, allowed: set[str]) -> None:
    if user.role not in allowed:
        raise ApiError(403, "غير مصرح لهذا الحساب بتنفيذ هذا الإجراء.", "Forbidden for this account role.")


EMAIL_RE = re.compile(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", re.I)
PHONE_RE = re.compile(r"(?:\+?\d[\d\s-]{6,}\d)")
URL_RE = re.compile(r"(https?://\S+|www\.\S+|@\w{3,})", re.I)


def mask_contact_if_unpaid(raw_body: str, is_paid: bool) -> str:
    if is_paid:
        return raw_body
    masked = EMAIL_RE.sub("[contact hidden until paid]", raw_body)
    masked = PHONE_RE.sub("[contact hidden until paid]", masked)
    masked = URL_RE.sub("[link hidden until paid]", masked)
    return masked


def create_notification(
    db: Session,
    target_role: str,
    notif_type: str,
    title_ar: str,
    title_en: str,
    body_ar: str,
    body_en: str,
    booking_number: str | None = None,
) -> None:
    db.add(
        NotificationModel(
            id=f"notif-{uuid.uuid4().hex[:10]}",
            target_role=target_role,
            type=notif_type,
            title_ar=title_ar,
            title_en=title_en,
            body_ar=body_ar,
            body_en=body_en,
            booking_number=booking_number,
            is_read=False,
            created_at_utc=now_utc_label(),
        )
    )


def serialize_user(u: UserModel) -> dict[str, Any]:
    return {
        "id": u.id,
        "email": u.email,
        "nameAr": u.name_ar,
        "nameEn": u.name_en,
        "role": u.role,
        "avatarUrl": u.avatar_url,
    }


def build_bootstrap(db: Session, user: UserModel) -> dict[str, Any]:
    countries = [
        {
            "code": c.code,
            "nameAr": c.name_ar,
            "nameEn": c.name_en,
            "currency": c.currency,
            "adLicenseRequired": bool(c.ad_license_required),
            "escrowHoldDays": c.escrow_hold_days,
            "commissionBps": c.commission_bps,
            "buyerFeeBps": c.buyer_fee_bps,
            "providerKey": c.provider_key,
            "isActive": bool(c.is_active),
        }
        for c in db.scalars(select(CountryModel)).all()
    ]

    infs = db.scalars(select(InfluencerModel)).all()
    photos = db.scalars(select(InfluencerPhotoModel)).all()
    socials = db.scalars(select(SocialAccountModel)).all()
    services = db.scalars(select(AdServiceModel)).all()
    slots = db.scalars(select(CalendarSlotModel)).all()

    influencers_payload = []
    for inf in infs:
        influencers_payload.append(
            {
                "id": inf.id,
                "nameAr": inf.name_ar,
                "nameEn": inf.name_en,
                "countryCode": inf.country_code,
                "cityAr": inf.city_ar,
                "cityEn": inf.city_en,
                "languages": inf.languages_json,
                "categoryAr": inf.category_ar,
                "categoryEn": inf.category_en,
                "followersTotal": inf.followers_total,
                "rating": inf.rating,
                "profileStatus": inf.profile_status,
                "kycVerified": bool(inf.kyc_verified),
                "hasValidLicenseForCountry": inf.licenses_json,
                "licenseNumber": inf.license_number,
                "portraitUrl": inf.portrait_url,
                "galleryPhotos": [
                    {"id": p.id, "url": p.url, "status": p.status}
                    for p in photos
                    if p.influencer_id == inf.id
                ],
                "socialAccounts": [
                    {
                        "id": s.id,
                        "platform": s.platform,
                        "handle": s.handle,
                        "followers": s.followers,
                        "verified": bool(s.verified),
                    }
                    for s in socials
                    if s.influencer_id == inf.id
                ],
                "services": [
                    {
                        "id": srv.id,
                        "titleAr": srv.title_ar,
                        "titleEn": srv.title_en,
                        "platform": srv.platform,
                        "adFormatAr": srv.ad_format_ar,
                        "adFormatEn": srv.ad_format_en,
                        "priceMinor": srv.price_minor,
                        "revisionsIncluded": srv.revisions_included,
                        "requiresDraft": bool(srv.requires_draft),
                        "retentionHours": srv.retention_hours,
                    }
                    for srv in services
                    if srv.influencer_id == inf.id
                ],
                "slots": [
                    {
                        "id": sl.id,
                        "dateUtc": sl.date_utc,
                        "windowUtc": sl.window_utc,
                        "capacity": sl.capacity,
                        "bookedCount": sl.booked_count,
                    }
                    for sl in slots
                    if sl.influencer_id == inf.id
                ],
            }
        )

    bookings = [
        {
            "id": b.id,
            "bookingNumber": b.booking_number,
            "influencerId": b.influencer_id,
            "influencerNameAr": b.influencer_name_ar,
            "influencerNameEn": b.influencer_name_en,
            "companyName": b.company_name,
            "serviceTitleAr": b.service_title_ar,
            "serviceTitleEn": b.service_title_en,
            "targetCountryCode": b.target_country_code,
            "slotDateUtc": b.slot_date_utc,
            "status": b.status,
            "servicePriceMinor": b.service_price_minor,
            "commissionBps": b.commission_bps,
            "buyerFeeBps": b.buyer_fee_bps,
            "requiresDraft": bool(b.requires_draft),
            "revisionsAllowed": b.revisions_allowed,
            "revisionsUsed": b.revisions_used,
            "briefText": b.brief_text,
            "draftCaption": b.draft_caption,
            "proofUrl": b.proof_url,
            "deadlineLabelAr": b.deadline_label_ar,
            "deadlineLabelEn": b.deadline_label_en,
        }
        for b in db.scalars(select(BookingModel)).all()
    ]

    messages = [
        {
            "id": m.id,
            "senderNameAr": m.sender_name_ar,
            "senderNameEn": m.sender_name_en,
            "senderType": m.sender_type,
            "rawBody": m.raw_body,
            "timestampUtc": m.timestamp_utc,
        }
        for m in db.scalars(select(ChatMessageModel)).all()
    ]

    paid_count = db.scalar(
        select(func.count(BookingModel.id)).where(
            BookingModel.booking_number == "AT-2026-1039",
            BookingModel.status.in_(["confirmed", "draft_submitted", "approved", "published", "completed"]),
        )
    ) or 0

    disputes = (
        [
            {
                "id": d.id,
                "bookingNumber": d.booking_number,
                "companyName": d.company_name,
                "influencerNameAr": d.influencer_name_ar,
                "influencerNameEn": d.influencer_name_en,
                "amountFrozenMinor": d.amount_frozen_minor,
                "reasonAr": d.reason_ar,
                "reasonEn": d.reason_en,
                "evidenceDeadlineUtc": d.evidence_deadline_utc,
                "resolutionDeadlineUtc": d.resolution_deadline_utc,
                "decidedBySupport": d.decided_by_support,
                "decisionOutcome": d.decision_outcome,
                "payoutExecutedByFinance": d.payout_executed_by_finance,
            }
            for d in db.scalars(select(DisputeModel)).all()
        ]
        if user.role == "admin_super"
        else []
    )

    ledger = (
        [
            {
                "id": l.id,
                "bookingNumber": l.booking_number,
                "accountCode": l.account_code,
                "direction": l.direction,
                "amountMinor": l.amount_minor,
                "descriptionAr": l.description_ar,
                "descriptionEn": l.description_en,
                "createdAtUtc": l.created_at_utc,
            }
            for l in db.scalars(select(LedgerEntryModel)).all()
        ]
        if user.role == "admin_super"
        else []
    )

    notifs = [
        {
            "id": n.id,
            "targetRole": n.target_role,
            "type": n.type,
            "titleAr": n.title_ar,
            "titleEn": n.title_en,
            "bodyAr": n.body_ar,
            "bodyEn": n.body_en,
            "bookingNumber": n.booking_number,
            "isRead": bool(n.is_read),
            "createdAtUtc": n.created_at_utc,
        }
        for n in db.scalars(select(NotificationModel).where(NotificationModel.target_role == user.role)).all()
    ]

    return {
        "countries": countries,
        "influencers": influencers_payload,
        "bookings": bookings,
        "messages": messages,
        "isThreadPaid": paid_count > 0,
        "disputes": disputes,
        "ledger": ledger,
        "notifications": notifs,
        "unreadCount": sum(1 for n in notifs if not n["isRead"]),
    }


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_mysql_schema_and_seed()
    yield


app = FastAPI(title="Atheer FastAPI + MySQL API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins) or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ApiError)
async def handle_api_error(_req, exc: ApiError):
    return JSONResponse(status_code=exc.status_code, content={"errorAr": exc.error_ar, "errorEn": exc.error_en})


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    users_count = db.scalar(select(func.count(UserModel.id))) or 0
    return {
        "ok": True,
        "service": "atheer-fastapi",
        "database": "mysql",
        "usersSeeded": int(users_count),
        "timestampUtc": now_utc_label(),
    }


@app.post("/api/auth/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user: UserModel | None = None
    if body.mode == "demo":
        if not body.role:
            raise ApiError(400, "يرجى اختيار نوع الحساب.", "Account role is required.")
        user = db.scalar(select(UserModel).where(UserModel.role == body.role))
    else:
        if not body.email or not body.password:
            raise ApiError(400, "البريد الإلكتروني وكلمة المرور مطلوبان.", "Email and password are required.")
        user = db.scalar(select(UserModel).where(UserModel.email == body.email.strip().lower()))
        if not user or not verify_password(body.password, user.password_hash):
            raise ApiError(401, "بيانات الدخول غير صحيحة.", "Invalid email or password.")

    if not user:
        raise ApiError(401, "الحساب غير موجود.", "Account not found.")

    return {
        "token": issue_token(user),
        "user": serialize_user(user),
        "bootstrap": build_bootstrap(db, user),
    }


@app.get("/api/bootstrap")
def bootstrap(user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    return build_bootstrap(db, user)


@app.get("/api/notifications")
def list_notifications(user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    b = build_bootstrap(db, user)
    return {"notifications": b["notifications"], "unreadCount": b["unreadCount"]}


@app.post("/api/notifications/{notif_id}/read")
def mark_notification_read(notif_id: str, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    db.execute(
        update(NotificationModel)
        .where(NotificationModel.id == notif_id, NotificationModel.target_role == user.role)
        .values(is_read=True)
    )
    db.commit()
    b = build_bootstrap(db, user)
    return {"notifications": b["notifications"], "unreadCount": b["unreadCount"]}


@app.post("/api/notifications/read-all")
def mark_all_read(user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    db.execute(update(NotificationModel).where(NotificationModel.target_role == user.role).values(is_read=True))
    db.commit()
    b = build_bootstrap(db, user)
    return {"notifications": b["notifications"], "unreadCount": b["unreadCount"]}


@app.post("/api/bookings", status_code=201)
def create_booking(body: CreateBookingRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"company_owner"})
    inf = db.get(InfluencerModel, body.influencerId)
    srv = db.get(AdServiceModel, body.serviceId)
    country = db.get(CountryModel, body.targetCountryCode.upper())
    if not inf or not srv or not country:
        raise ApiError(404, "المؤثر أو الخدمة أو الدولة غير موجودة.", "Creator, service, or country not found.")

    if country.ad_license_required and not bool(inf.licenses_json.get(country.code)):
        raise ApiError(400, f"رخصة الإعلان في {country.code} مطلوبة قبل الحجز.", f"Ad license for {country.code} is required before booking.")

    slot = db.scalar(select(CalendarSlotModel).where(CalendarSlotModel.id == body.slotId).with_for_update())
    if not slot or slot.influencer_id != inf.id:
        raise ApiError(404, "الموعد غير موجود.", "Calendar slot not found.")
    if slot.booked_count >= slot.capacity:
        raise ApiError(409, "هذا الموعد مكتمل السعة.", "Selected calendar slot is already at capacity.")

    slot.booked_count += 1
    booking_number = f"AT-2026-{1100 + (db.scalar(select(func.count(BookingModel.id))) or 0)}"
    booking = BookingModel(
        id=f"bk-{uuid.uuid4().hex[:8]}",
        booking_number=booking_number,
        influencer_id=inf.id,
        influencer_name_ar=inf.name_ar,
        influencer_name_en=inf.name_en,
        company_name="Maison Lumière",
        service_title_ar=srv.title_ar,
        service_title_en=srv.title_en,
        target_country_code=country.code,
        slot_id=slot.id,
        slot_date_utc=f"{slot.date_utc} · {slot.window_utc}",
        status="requested",
        service_price_minor=srv.price_minor,
        commission_bps=country.commission_bps,
        buyer_fee_bps=country.buyer_fee_bps,
        requires_draft=srv.requires_draft,
        revisions_allowed=srv.revisions_included,
        revisions_used=0,
        brief_text=body.briefText.strip(),
        deadline_label_ar="بانتظار موافقة المؤثر (٢٤ ساعة)",
        deadline_label_en="Awaiting creator approval (24h)",
        created_at_utc=now_utc_label(),
    )
    db.add(booking)
    create_notification(
        db,
        "influencer",
        "booking",
        f"طلب حجز جديد {booking_number}",
        f"New booking request {booking_number}",
        f"أرسلت Maison Lumière طلباً لخدمة {srv.title_ar}.",
        f"Maison Lumière requested {srv.title_en}.",
        booking_number=booking_number,
    )
    db.commit()
    return {"booking": {"id": booking.id, "bookingNumber": booking.booking_number, "status": booking.status}, "bootstrap": build_bootstrap(db, user)}


@app.post("/api/bookings/{booking_id}/respond")
def respond_booking(booking_id: str, body: RespondBookingRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"influencer"})
    b = db.get(BookingModel, booking_id)
    if not b or b.status != "requested":
        raise ApiError(400, "لا يمكن الرد على هذا الحجز في حالته الحالية.", "Booking cannot be responded to in current state.")
    if body.decision == "accept":
        b.status = "awaiting_payment"
        b.deadline_label_ar = "مهلة الدفع: ٢٤ ساعة"
        b.deadline_label_en = "Payment window: 24h"
    else:
        b.status = "declined"
        b.deadline_label_ar = "مرفوض من المؤثر"
        b.deadline_label_en = "Declined by creator"
        if b.slot_id:
            slot = db.get(CalendarSlotModel, b.slot_id)
            if slot and slot.booked_count > 0:
                slot.booked_count -= 1
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/bookings/{booking_id}/pay")
def pay_booking(booking_id: str, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"company_owner"})
    b = db.get(BookingModel, booking_id)
    if not b or b.status != "awaiting_payment":
        raise ApiError(400, "الحجز ليس في حالة انتظار الدفع.", "Booking is not awaiting payment.")
    buyer_fee = (b.service_price_minor * b.buyer_fee_bps) // 10000
    gross = b.service_price_minor + buyer_fee
    b.status = "confirmed"
    b.deadline_label_ar = "الضمان محجوز — بانتظار التنفيذ"
    b.deadline_label_en = "Escrow captured — In progress"
    now = now_utc_label()
    db.add_all([
        LedgerEntryModel(id=f"led-{uuid.uuid4().hex[:8]}", idempotency_key=f"pay-dr-{b.id}", booking_number=b.booking_number, account_code="ESCROW_HOLDING", direction="debit", amount_minor=gross, description_ar=f"تحصيل الضمان للحجز {b.booking_number}", description_en=f"Escrow capture for {b.booking_number}", created_at_utc=now),
        LedgerEntryModel(id=f"led-{uuid.uuid4().hex[:8]}", idempotency_key=f"pay-cr-{b.id}", booking_number=b.booking_number, account_code="CUSTOMER_ESCROW_LIABILITY", direction="credit", amount_minor=gross, description_ar=f"التزام ضمان العميل {b.booking_number}", description_en=f"Client escrow liability {b.booking_number}", created_at_utc=now),
    ])
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/bookings/{booking_id}/deliverable")
def submit_deliverable(booking_id: str, body: DeliverableRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"influencer"})
    b = db.get(BookingModel, booking_id)
    if not b:
        raise ApiError(404, "الحجز غير موجود.", "Booking not found.")
    if body.type == "draft":
        b.draft_caption = body.payload.strip()
        b.status = "draft_submitted"
        b.deadline_label_ar = "بانتظار مراجعة المسودة"
        b.deadline_label_en = "Awaiting draft review"
    else:
        if not body.payload.strip().lower().startswith(("http://", "https://")):
            raise ApiError(400, "رابط إثبات النشر يجب أن يبدأ بـ https:// أو http://", "Proof URL must start with http:// or https://")
        b.proof_url = body.payload.strip()
        b.status = "published"
        b.deadline_label_ar = "تم النشر — بانتظار تأكيد الإتمام"
        b.deadline_label_en = "Published — Awaiting completion confirmation"
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/bookings/{booking_id}/review-draft")
def review_draft(booking_id: str, body: ReviewDraftRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"company_owner"})
    b = db.get(BookingModel, booking_id)
    if not b or b.status != "draft_submitted":
        raise ApiError(400, "لا توجد مسودة للمراجعة.", "No draft pending review.")
    if body.action == "approve":
        b.status = "approved"
        b.deadline_label_ar = "تم اعتماد المسودة — جاهز للنشر"
        b.deadline_label_en = "Draft approved — Ready to publish"
    else:
        b.revisions_used += 1
        b.status = "revision_requested"
        b.deadline_label_ar = "تم طلب تعديل"
        b.deadline_label_en = "Revision requested"
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/bookings/{booking_id}/complete")
def complete_booking(booking_id: str, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"company_owner"})
    b = db.get(BookingModel, booking_id)
    if not b or b.status != "published":
        raise ApiError(400, "يجب نشر الإعلان أولاً قبل تحرير الضمان.", "Booking must be published before completion.")
    commission = (b.service_price_minor * b.commission_bps) // 10000
    buyer_fee = (b.service_price_minor * b.buyer_fee_bps) // 10000
    gross = b.service_price_minor + buyer_fee
    net_creator = b.service_price_minor - commission
    platform_rev = commission + buyer_fee
    b.status = "completed"
    b.deadline_label_ar = "مكتمل — تم تحرير الضمان"
    b.deadline_label_en = "Completed — Escrow released"
    now = now_utc_label()
    db.add_all([
        LedgerEntryModel(id=f"led-{uuid.uuid4().hex[:8]}", idempotency_key=f"cmp-dr-{b.id}", booking_number=b.booking_number, account_code="CUSTOMER_ESCROW_LIABILITY", direction="debit", amount_minor=gross, description_ar=f"تسوية الضمان للحجز {b.booking_number}", description_en=f"Escrow settlement {b.booking_number}", created_at_utc=now),
        LedgerEntryModel(id=f"led-{uuid.uuid4().hex[:8]}", idempotency_key=f"cmp-cr1-{b.id}", booking_number=b.booking_number, account_code="CREATOR_PAYABLE", direction="credit", amount_minor=net_creator, description_ar=f"صافي مستحق المؤثر {b.booking_number}", description_en=f"Net creator payout {b.booking_number}", created_at_utc=now),
        LedgerEntryModel(id=f"led-{uuid.uuid4().hex[:8]}", idempotency_key=f"cmp-cr2-{b.id}", booking_number=b.booking_number, account_code="PLATFORM_COMMISSION_REV", direction="credit", amount_minor=platform_rev, description_ar=f"عمولة ورسوم المنصة {b.booking_number}", description_en=f"Platform revenue {b.booking_number}", created_at_utc=now),
    ])
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/messages", status_code=201)
def send_message(body: CreateMessageRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    b_boot = build_bootstrap(db, user)
    masked = mask_contact_if_unpaid(body.rawBody.strip(), b_boot["isThreadPaid"])
    sender_type = "influencer" if user.role == "influencer" else "company"
    db.add(
        ChatMessageModel(
            id=f"msg-{uuid.uuid4().hex[:8]}",
            booking_number="AT-2026-1039",
            sender_name_ar=user.name_ar,
            sender_name_en=user.name_en,
            sender_type=sender_type,
            raw_body=masked,
            timestamp_utc=now_utc_label(),
        )
    )
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/influencer/slots", status_code=201)
def add_slot(body: AddSlotRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"influencer"})
    db.add(CalendarSlotModel(id=f"slot-{uuid.uuid4().hex[:8]}", influencer_id=user.influencer_id or "inf-1", date_utc=body.dateUtc, window_utc=body.windowUtc, capacity=body.capacity, booked_count=0))
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/influencer/services", status_code=201)
def add_service(body: AddServiceRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"influencer"})
    db.add(AdServiceModel(id=f"srv-{uuid.uuid4().hex[:8]}", influencer_id=user.influencer_id or "inf-1", title_ar=body.titleAr, title_en=body.titleEn, platform=body.platform, ad_format_ar=body.adFormatAr, ad_format_en=body.adFormatEn, price_minor=body.priceMinor, revisions_included=body.revisionsIncluded, requires_draft=body.requiresDraft, retention_hours=body.retentionHours))
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/influencer/photos", status_code=201)
def add_photo(body: AddPhotoRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"influencer"})
    db.add(InfluencerPhotoModel(id=f"ph-{uuid.uuid4().hex[:8]}", influencer_id=user.influencer_id or "inf-1", url=body.url, status="pending"))
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/influencer/accounts", status_code=201)
def link_social(body: LinkSocialRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"influencer"})
    db.add(SocialAccountModel(id=f"sa-{uuid.uuid4().hex[:8]}", influencer_id=user.influencer_id or "inf-1", platform=body.platform, handle=body.handle, followers=body.followers, verified=True))
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/influencer/licenses")
def submit_license(body: SubmitLicenseRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"influencer"})
    inf = db.get(InfluencerModel, user.influencer_id or "inf-1")
    if not inf:
        raise ApiError(404, "ملف المؤثر غير موجود.", "Creator not found.")
    licenses = dict(inf.licenses_json or {})
    licenses[body.countryCode.upper()] = True
    inf.licenses_json = licenses
    inf.license_number = body.licenseNumber.strip()
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/admin/creators/{influencer_id}/approve")
def approve_creator(influencer_id: str, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"admin_super"})
    inf = db.get(InfluencerModel, influencer_id)
    if not inf:
        raise ApiError(404, "المؤثر غير موجود.", "Creator not found.")
    inf.profile_status = "approved"
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/admin/photos/{photo_id}/approve")
def approve_photo(photo_id: str, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"admin_super"})
    photo = db.get(InfluencerPhotoModel, photo_id)
    if not photo:
        raise ApiError(404, "الصورة غير موجودة.", "Photo not found.")
    photo.status = "approved"
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/admin/disputes/{dispute_id}/decide")
def decide_dispute(dispute_id: str, body: DecideDisputeRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"admin_super"})
    d = db.get(DisputeModel, dispute_id)
    if not d:
        raise ApiError(404, "النزاع غير موجود.", "Dispute not found.")
    d.decided_by_support = user.name_en
    d.decision_outcome = body.decisionOutcome.strip()
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.post("/api/admin/disputes/{dispute_id}/execute-payout")
def execute_dispute_payout(dispute_id: str, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"admin_super"})
    d = db.get(DisputeModel, dispute_id)
    if not d:
        raise ApiError(404, "النزاع غير موجود.", "Dispute not found.")
    d.payout_executed_by_finance = user.name_en
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}


@app.patch("/api/admin/countries/{country_code}")
def update_country_fee(country_code: str, body: UpdateCountryFeeRequest, user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    require_roles(user, {"admin_super"})
    c = db.get(CountryModel, country_code.upper())
    if not c:
        raise ApiError(404, "الدولة غير موجودة.", "Country not found.")
    c.commission_bps = body.commissionBps
    c.buyer_fee_bps = body.buyerFeeBps
    db.commit()
    return {"bootstrap": build_bootstrap(db, user)}
