import hashlib
import hmac
import json
import os
from datetime import datetime, timezone
from sqlalchemy import BigInteger, Boolean, Integer, JSON, String, Text, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker
from .config import settings


def now_utc_label() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")


def hash_password(password: str) -> str:
    salt = os.urandom(16).hex()
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=16384, r=8, p=1, dklen=64)
    return f"{salt}:{derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    if ":" not in stored_hash:
        return False
    salt, expected_hex = stored_hash.split(":", 1)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=16384, r=8, p=1, dklen=64)
    return hmac.compare_digest(derived.hex(), expected_hex)


class Base(DeclarativeBase):
    pass


class CountryModel(Base):
    __tablename__ = "countries"
    code: Mapped[str] = mapped_column(String(2), primary_key=True)
    name_ar: Mapped[str] = mapped_column(String(120))
    name_en: Mapped[str] = mapped_column(String(120))
    currency: Mapped[str] = mapped_column(String(3))
    ad_license_required: Mapped[bool] = mapped_column(Boolean, default=True)
    escrow_hold_days: Mapped[int] = mapped_column(Integer, default=3)
    commission_bps: Mapped[int] = mapped_column(Integer, default=1200)
    buyer_fee_bps: Mapped[int] = mapped_column(Integer, default=350)
    provider_key: Mapped[str] = mapped_column(String(120))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class UserModel(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name_ar: Mapped[str] = mapped_column(String(180))
    name_en: Mapped[str] = mapped_column(String(180))
    role: Mapped[str] = mapped_column(String(40))
    avatar_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    influencer_id: Mapped[str | None] = mapped_column(String(64), nullable=True)


class InfluencerModel(Base):
    __tablename__ = "influencers"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name_ar: Mapped[str] = mapped_column(String(180))
    name_en: Mapped[str] = mapped_column(String(180))
    country_code: Mapped[str] = mapped_column(String(2))
    city_ar: Mapped[str] = mapped_column(String(120))
    city_en: Mapped[str] = mapped_column(String(120))
    languages_json: Mapped[list] = mapped_column(JSON)
    category_ar: Mapped[str] = mapped_column(String(160))
    category_en: Mapped[str] = mapped_column(String(160))
    followers_total: Mapped[int] = mapped_column(BigInteger, default=0)
    rating: Mapped[str] = mapped_column(String(16), default="4.9")
    profile_status: Mapped[str] = mapped_column(String(24), default="pending")
    kyc_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    licenses_json: Mapped[dict] = mapped_column(JSON)
    license_number: Mapped[str | None] = mapped_column(String(120), nullable=True)
    portrait_url: Mapped[str] = mapped_column(String(512))


class SocialAccountModel(Base):
    __tablename__ = "social_accounts"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    influencer_id: Mapped[str] = mapped_column(String(64), index=True)
    platform: Mapped[str] = mapped_column(String(32))
    handle: Mapped[str] = mapped_column(String(160))
    followers: Mapped[int] = mapped_column(BigInteger, default=0)
    verified: Mapped[bool] = mapped_column(Boolean, default=True)


class InfluencerPhotoModel(Base):
    __tablename__ = "influencer_photos"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    influencer_id: Mapped[str] = mapped_column(String(64), index=True)
    url: Mapped[str] = mapped_column(String(512))
    status: Mapped[str] = mapped_column(String(24), default="pending")


class AdServiceModel(Base):
    __tablename__ = "ad_services"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    influencer_id: Mapped[str] = mapped_column(String(64), index=True)
    title_ar: Mapped[str] = mapped_column(String(220))
    title_en: Mapped[str] = mapped_column(String(220))
    platform: Mapped[str] = mapped_column(String(32))
    ad_format_ar: Mapped[str] = mapped_column(String(180))
    ad_format_en: Mapped[str] = mapped_column(String(180))
    price_minor: Mapped[int] = mapped_column(BigInteger)
    revisions_included: Mapped[int] = mapped_column(Integer, default=1)
    requires_draft: Mapped[bool] = mapped_column(Boolean, default=True)
    retention_hours: Mapped[int] = mapped_column(Integer, default=24)


class CalendarSlotModel(Base):
    __tablename__ = "calendar_slots"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    influencer_id: Mapped[str] = mapped_column(String(64), index=True)
    date_utc: Mapped[str] = mapped_column(String(32))
    window_utc: Mapped[str] = mapped_column(String(64))
    capacity: Mapped[int] = mapped_column(Integer, default=1)
    booked_count: Mapped[int] = mapped_column(Integer, default=0)


class BookingModel(Base):
    __tablename__ = "bookings"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    booking_number: Mapped[str] = mapped_column(String(64), unique=True)
    influencer_id: Mapped[str] = mapped_column(String(64), index=True)
    influencer_name_ar: Mapped[str] = mapped_column(String(180))
    influencer_name_en: Mapped[str] = mapped_column(String(180))
    company_name: Mapped[str] = mapped_column(String(180))
    service_title_ar: Mapped[str] = mapped_column(String(220))
    service_title_en: Mapped[str] = mapped_column(String(220))
    target_country_code: Mapped[str] = mapped_column(String(2))
    slot_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    slot_date_utc: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(40), index=True)
    service_price_minor: Mapped[int] = mapped_column(BigInteger)
    commission_bps: Mapped[int] = mapped_column(Integer)
    buyer_fee_bps: Mapped[int] = mapped_column(Integer)
    requires_draft: Mapped[bool] = mapped_column(Boolean, default=True)
    revisions_allowed: Mapped[int] = mapped_column(Integer, default=1)
    revisions_used: Mapped[int] = mapped_column(Integer, default=0)
    brief_text: Mapped[str] = mapped_column(Text)
    draft_caption: Mapped[str | None] = mapped_column(Text, nullable=True)
    proof_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    deadline_label_ar: Mapped[str] = mapped_column(String(180))
    deadline_label_en: Mapped[str] = mapped_column(String(180))
    created_at_utc: Mapped[str] = mapped_column(String(64))


class ChatMessageModel(Base):
    __tablename__ = "chat_messages"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    booking_number: Mapped[str] = mapped_column(String(64))
    sender_name_ar: Mapped[str] = mapped_column(String(180))
    sender_name_en: Mapped[str] = mapped_column(String(180))
    sender_type: Mapped[str] = mapped_column(String(32))
    raw_body: Mapped[str] = mapped_column(Text)
    timestamp_utc: Mapped[str] = mapped_column(String(64))


class DisputeModel(Base):
    __tablename__ = "disputes"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    booking_number: Mapped[str] = mapped_column(String(64))
    company_name: Mapped[str] = mapped_column(String(180))
    influencer_name_ar: Mapped[str] = mapped_column(String(180))
    influencer_name_en: Mapped[str] = mapped_column(String(180))
    amount_frozen_minor: Mapped[int] = mapped_column(BigInteger)
    reason_ar: Mapped[str] = mapped_column(Text)
    reason_en: Mapped[str] = mapped_column(Text)
    evidence_deadline_utc: Mapped[str] = mapped_column(String(64))
    resolution_deadline_utc: Mapped[str] = mapped_column(String(64))
    decided_by_support: Mapped[str | None] = mapped_column(String(160), nullable=True)
    decision_outcome: Mapped[str | None] = mapped_column(String(255), nullable=True)
    payout_executed_by_finance: Mapped[str | None] = mapped_column(String(160), nullable=True)


class LedgerEntryModel(Base):
    __tablename__ = "ledger_entries"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    idempotency_key: Mapped[str] = mapped_column(String(128), unique=True)
    booking_number: Mapped[str] = mapped_column(String(64), index=True)
    account_code: Mapped[str] = mapped_column(String(64))
    direction: Mapped[str] = mapped_column(String(16))
    amount_minor: Mapped[int] = mapped_column(BigInteger)
    description_ar: Mapped[str] = mapped_column(String(255))
    description_en: Mapped[str] = mapped_column(String(255))
    created_at_utc: Mapped[str] = mapped_column(String(64))


class NotificationModel(Base):
    __tablename__ = "notifications"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    target_role: Mapped[str] = mapped_column(String(40), index=True)
    type: Mapped[str] = mapped_column(String(40))
    title_ar: Mapped[str] = mapped_column(String(220))
    title_en: Mapped[str] = mapped_column(String(220))
    body_ar: Mapped[str] = mapped_column(Text)
    body_en: Mapped[str] = mapped_column(Text)
    booking_number: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at_utc: Mapped[str] = mapped_column(String(64))


engine = create_engine(
    settings.sqlalchemy_database_url,
    pool_pre_ping=True,
    pool_recycle=1800,
    future=True,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def init_mysql_schema_and_seed() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        existing_user = db.scalar(select(UserModel.id).limit(1))
        if existing_user is not None:
            return
        _seed_initial_records(db)
        db.commit()


def _seed_initial_records(db: Session) -> None:
    pwd_hash = hash_password(settings.demo_password)

    countries = [
        CountryModel(code="SA", name_ar="السعودية", name_en="Saudi Arabia", currency="SAR", ad_license_required=True, escrow_hold_days=3, commission_bps=1200, buyer_fee_bps=350, provider_key="HyperPay / Mada", is_active=True),
        CountryModel(code="AE", name_ar="الإمارات", name_en="United Arab Emirates", currency="AED", ad_license_required=True, escrow_hold_days=3, commission_bps=1200, buyer_fee_bps=350, provider_key="Stripe AE / Apple Pay", is_active=True),
        CountryModel(code="US", name_ar="الولايات المتحدة", name_en="United States", currency="USD", ad_license_required=False, escrow_hold_days=5, commission_bps=1500, buyer_fee_bps=350, provider_key="Stripe Connect US", is_active=True),
        CountryModel(code="GB", name_ar="المملكة المتحدة", name_en="United Kingdom", currency="GBP", ad_license_required=False, escrow_hold_days=5, commission_bps=1500, buyer_fee_bps=350, provider_key="Stripe Connect UK", is_active=True),
    ]
    db.add_all(countries)

    users = [
        UserModel(id="usr-comp-owner", email="ahmad@maisonlumiere.com", name_ar="حساب الشركة / العميل · Maison Lumière", name_en="Company / Client · Maison Lumière", role="company_owner", avatar_url=None, password_hash=pwd_hash, influencer_id=None),
        UserModel(id="usr-creator-1", email="layan@atheer.app", name_ar="حساب المؤثر · ليان العتيبي", name_en="Creator · Layan Al-Otaibi", role="influencer", avatar_url="/src/assets/images/influencer_portrait_1_1795665660617.jpg", password_hash=pwd_hash, influencer_id="inf-1"),
        UserModel(id="usr-admin-super", email="super@atheer.app", name_ar="لوحة الإدارة · أثير", name_en="Admin Dashboard · Atheer", role="admin_super", avatar_url=None, password_hash=pwd_hash, influencer_id=None),
    ]
    db.add_all(users)

    influencers = [
        InfluencerModel(id="inf-1", name_ar="ليان العتيبي", name_en="Layan Al-Otaibi", country_code="SA", city_ar="الرياض", city_en="Riyadh", languages_json=["ar", "en"], category_ar="أزياء وأسلوب حياة", category_en="Fashion & Lifestyle", followers_total=840000, rating="4.9", profile_status="approved", kyc_verified=True, licenses_json={"SA": True, "AE": True, "US": True, "GB": True}, license_number="MAWTHOOQ-88412", portrait_url="/src/assets/images/influencer_portrait_1_1795665660617.jpg"),
        InfluencerModel(id="inf-2", name_ar="طارق المنصور", name_en="Tariq Al-Mansoor", country_code="AE", city_ar="دبي", city_en="Dubai", languages_json=["ar", "en"], category_ar="تقنية وابتكار", category_en="Tech & Innovation", followers_total=1250000, rating="4.8", profile_status="approved", kyc_verified=True, licenses_json={"SA": False, "AE": True, "US": True, "GB": True}, license_number="NMC-AE-44210", portrait_url="/src/assets/images/influencer_portrait_2_1795665662105.jpg"),
        InfluencerModel(id="inf-3", name_ar="سارة جونسون", name_en="Sarah Johnson", country_code="US", city_ar="نيويورك", city_en="New York", languages_json=["en"], category_ar="جمال وعطور فاخرة", category_en="Luxury Beauty & Fragrance", followers_total=960000, rating="4.9", profile_status="approved", kyc_verified=True, licenses_json={"SA": False, "AE": True, "US": True, "GB": True}, license_number=None, portrait_url="/src/assets/images/influencer_portrait_3_1795665661348.jpg"),
        InfluencerModel(id="inf-4", name_ar="أمل السبيعي", name_en="Amal Al-Subaie", country_code="SA", city_ar="جدة", city_en="Jeddah", languages_json=["ar"], category_ar="ضيافة وفن الطهي", category_en="Hospitality & Culinary", followers_total=410000, rating="4.7", profile_status="pending", kyc_verified=True, licenses_json={"SA": True, "AE": False, "US": False, "GB": False}, license_number="MAWTHOOQ-91044", portrait_url="/src/assets/images/influencer_gallery_studio_1795665661515.jpg"),
    ]
    db.add_all(influencers)

    db.add_all([
        SocialAccountModel(id="sa-1", influencer_id="inf-1", platform="instagram", handle="@layan.editorial", followers=510000, verified=True),
        SocialAccountModel(id="sa-2", influencer_id="inf-1", platform="snapchat", handle="@layan.snaps", followers=330000, verified=True),
        SocialAccountModel(id="sa-3", influencer_id="inf-2", platform="youtube", handle="@TariqTechReviews", followers=780000, verified=True),
        SocialAccountModel(id="sa-4", influencer_id="inf-2", platform="x", handle="@tariq_tech", followers=470000, verified=True),
        SocialAccountModel(id="sa-5", influencer_id="inf-3", platform="tiktok", handle="@sarahj.studio", followers=640000, verified=True),
        SocialAccountModel(id="sa-6", influencer_id="inf-3", platform="instagram", handle="@sarahj.beauty", followers=320000, verified=True),
        SocialAccountModel(id="sa-7", influencer_id="inf-4", platform="instagram", handle="@amal.table", followers=410000, verified=True),
    ])

    db.add_all([
        InfluencerPhotoModel(id="ph-1", influencer_id="inf-1", url="/src/assets/images/influencer_portrait_1_1795665660617.jpg", status="approved"),
        InfluencerPhotoModel(id="ph-2", influencer_id="inf-1", url="/src/assets/images/influencer_gallery_studio_1795665661515.jpg", status="approved"),
        InfluencerPhotoModel(id="ph-3", influencer_id="inf-2", url="/src/assets/images/influencer_portrait_2_1795665662105.jpg", status="approved"),
        InfluencerPhotoModel(id="ph-4", influencer_id="inf-3", url="/src/assets/images/influencer_portrait_3_1795665661348.jpg", status="approved"),
        InfluencerPhotoModel(id="ph-5", influencer_id="inf-4", url="/src/assets/images/influencer_gallery_studio_1795665661515.jpg", status="pending"),
    ])

    db.add_all([
        AdServiceModel(id="srv-1", influencer_id="inf-1", title_ar="تغطية ستوري متكاملة (٥ شرائح)", title_en="Dedicated Story Series (5 Frames)", platform="instagram", ad_format_ar="ستوري إعلاني موثق", ad_format_en="Sponsored Story Series", price_minor=100000, revisions_included=2, requires_draft=True, retention_hours=24),
        AdServiceModel(id="srv-2", influencer_id="inf-1", title_ar="ظهور سناب شات حصري", title_en="Exclusive Snapchat Spotlight", platform="snapchat", ad_format_ar="إعلان يومي موثق", ad_format_en="Verified Daily Takeover", price_minor=145000, revisions_included=1, requires_draft=True, retention_hours=24),
        AdServiceModel(id="srv-3", influencer_id="inf-2", title_ar="مراجعة تقنية مخصصة على يوتيوب", title_en="Dedicated YouTube Tech Integration", platform="youtube", ad_format_ar="إعلان مدمج ١٢٠ ثانية", ad_format_en="120s Mid-Roll Integration", price_minor=240000, revisions_included=2, requires_draft=True, retention_hours=168),
        AdServiceModel(id="srv-4", influencer_id="inf-3", title_ar="حملة تيك توك إطلاق منتج", title_en="TikTok Product Launch Feature", platform="tiktok", ad_format_ar="فيديو إعلاني قصير", ad_format_en="Short-Form Ad Reel", price_minor=180000, revisions_included=1, requires_draft=False, retention_hours=72),
        AdServiceModel(id="srv-5", influencer_id="inf-4", title_ar="تغطية افتتاح مطعم أو فندق", title_en="Boutique Venue Opening Coverage", platform="instagram", ad_format_ar="ستوري + ريلز تعريفي", ad_format_en="Story + Reel Feature", price_minor=95000, revisions_included=1, requires_draft=True, retention_hours=48),
    ])

    db.add_all([
        CalendarSlotModel(id="slot-1", influencer_id="inf-1", date_utc="2026-12-04", window_utc="16:00-18:00 UTC", capacity=2, booked_count=1),
        CalendarSlotModel(id="slot-2", influencer_id="inf-1", date_utc="2026-12-07", window_utc="18:00-20:00 UTC", capacity=1, booked_count=0),
        CalendarSlotModel(id="slot-3", influencer_id="inf-1", date_utc="2026-12-12", window_utc="15:00-17:00 UTC", capacity=2, booked_count=0),
        CalendarSlotModel(id="slot-4", influencer_id="inf-2", date_utc="2026-12-06", window_utc="14:00-16:00 UTC", capacity=1, booked_count=0),
        CalendarSlotModel(id="slot-5", influencer_id="inf-2", date_utc="2026-12-10", window_utc="17:00-19:00 UTC", capacity=2, booked_count=1),
        CalendarSlotModel(id="slot-6", influencer_id="inf-3", date_utc="2026-12-08", window_utc="19:00-21:00 UTC", capacity=2, booked_count=1),
        CalendarSlotModel(id="slot-7", influencer_id="inf-4", date_utc="2026-12-14", window_utc="16:00-18:00 UTC", capacity=1, booked_count=0),
    ])

    db.add_all([
        BookingModel(id="bk-101", booking_number="AT-2026-1041", influencer_id="inf-1", influencer_name_ar="ليان العتيبي", influencer_name_en="Layan Al-Otaibi", company_name="Maison Lumière", service_title_ar="تغطية ستوري متكاملة (٥ شرائح)", service_title_en="Dedicated Story Series (5 Frames)", target_country_code="SA", slot_id="slot-1", slot_date_utc="2026-12-04 · 16:00 UTC", status="draft_submitted", service_price_minor=100000, commission_bps=1200, buyer_fee_bps=350, requires_draft=True, revisions_allowed=2, revisions_used=0, brief_text="Launch campaign for Winter Oud Essence collection with store locator link.", draft_caption="اكتشفوا إصدار الشتاء الحصري من Maison Lumière #إعلان_مرخص", proof_url=None, deadline_label_ar="متبقي ٣٨ ساعة لمراجعة المسودة", deadline_label_en="38h left to review draft", created_at_utc="2026-11-25 10:00 UTC"),
        BookingModel(id="bk-102", booking_number="AT-2026-1039", influencer_id="inf-2", influencer_name_ar="طارق المنصور", influencer_name_en="Tariq Al-Mansoor", company_name="Maison Lumière", service_title_ar="مراجعة تقنية مخصصة على يوتيوب", service_title_en="Dedicated YouTube Tech Integration", target_country_code="AE", slot_id="slot-4", slot_date_utc="2026-12-10 · 17:00 UTC", status="awaiting_payment", service_price_minor=240000, commission_bps=1200, buyer_fee_bps=350, requires_draft=True, revisions_allowed=2, revisions_used=0, brief_text="Smart home fragrance diffuser technical showcase.", draft_caption=None, proof_url=None, deadline_label_ar="مهلة الدفع: ١٩ ساعة", deadline_label_en="Payment due in 19h", created_at_utc="2026-11-25 10:00 UTC"),
        BookingModel(id="bk-103", booking_number="AT-2026-1018", influencer_id="inf-3", influencer_name_ar="سارة جونسون", influencer_name_en="Sarah Johnson", company_name="Veloce Atelier", service_title_ar="حملة تيك توك إطلاق منتج", service_title_en="TikTok Product Launch Feature", target_country_code="US", slot_id="slot-6", slot_date_utc="2026-12-08 · 19:00 UTC", status="disputed", service_price_minor=180000, commission_bps=1500, buyer_fee_bps=350, requires_draft=False, revisions_allowed=1, revisions_used=0, brief_text="Holiday beauty box unboxing feature.", draft_caption=None, proof_url="https://social.example/sarah/veloce-clip", deadline_label_ar="مجمّد في الضمان — قيد المراجعة", deadline_label_en="Escrow frozen — Under dispute review", created_at_utc="2026-11-25 10:00 UTC"),
    ])

    db.add_all([
        ChatMessageModel(id="msg-1", booking_number="AT-2026-1039", sender_name_ar="Maison Lumière", sender_name_en="Maison Lumière", sender_type="company", raw_body="مرحباً ليان، هل يتضمن الموجز استخدام كود الخصم الرسمي فقط داخل التطبيق؟", timestamp_utc="2026-11-25 14:10 UTC"),
        ChatMessageModel(id="msg-2", booking_number="AT-2026-1039", sender_name_ar="ليان العتيبي", sender_name_en="Layan Al-Otaibi", sender_type="influencer", raw_body="نعم بالتأكيد، وسأرفع مسودة الشرائح للمراجعة قبل النشر بـ ٤٨ ساعة.", timestamp_utc="2026-11-25 14:24 UTC"),
    ])

    db.add(DisputeModel(id="dsp-1", booking_number="AT-2026-1018", company_name="Veloce Atelier", influencer_name_ar="سارة جونسون", influencer_name_en="Sarah Johnson", amount_frozen_minor=186300, reason_ar="مخالفة مدة الإبقاء المتفق عليها (حُذف الإعلان قبل ٧٢ ساعة)", reason_en="Retention window breach (post archived prior to 72h requirement)", evidence_deadline_utc="2026-11-28 18:00 UTC", resolution_deadline_utc="2026-12-01 18:00 UTC", decided_by_support="Admin Support #2", decision_outcome="50/50 Partial Split (Authorized)", payout_executed_by_finance=None))

    db.add_all([
        LedgerEntryModel(id="led-1", idempotency_key="seed-led-1", booking_number="AT-2026-1041", account_code="ESCROW_HOLDING", direction="debit", amount_minor=103500, description_ar="تحصيل مبلغ الضمان للحجز AT-2026-1041", description_en="Escrow capture for booking AT-2026-1041", created_at_utc="2026-11-25 10:02 UTC"),
        LedgerEntryModel(id="led-2", idempotency_key="seed-led-2", booking_number="AT-2026-1041", account_code="CUSTOMER_ESCROW_LIABILITY", direction="credit", amount_minor=103500, description_ar="التزام ضمان العميل للحجز AT-2026-1041", description_en="Client escrow liability for AT-2026-1041", created_at_utc="2026-11-25 10:02 UTC"),
        LedgerEntryModel(id="led-3", idempotency_key="seed-led-3", booking_number="AT-2026-1018", account_code="ESCROW_HOLDING", direction="debit", amount_minor=186300, description_ar="تجميد مبلغ الضمان للنزاع AT-2026-1018", description_en="Escrow freeze for dispute AT-2026-1018", created_at_utc="2026-11-24 09:15 UTC"),
        LedgerEntryModel(id="led-4", idempotency_key="seed-led-4", booking_number="AT-2026-1018", account_code="DISPUTE_RESERVE", direction="credit", amount_minor=186300, description_ar="احتياطي نزاع قيد التسوية AT-2026-1018", description_en="Dispute reserve pending settlement AT-2026-1018", created_at_utc="2026-11-24 09:15 UTC"),
        LedgerEntryModel(id="led-5", idempotency_key="seed-led-5", booking_number="AT-2026-0994", account_code="PLATFORM_COMMISSION_REV", direction="credit", amount_minor=18000, description_ar="عمولة المنصة المحررة للحجز AT-2026-0994", description_en="Platform commission recognized for AT-2026-0994", created_at_utc="2026-11-21 17:45 UTC"),
    ])

    db.add_all([
        NotificationModel(id="notif-seed-1", target_role="company_owner", type="draft", title_ar="تم رفع مسودة الإعلان للحجز AT-2026-1041", title_en="Ad draft submitted for AT-2026-1041", body_ar="رفعت ليان العتيبي النسخة الأولى؛ متبقي ٣٨ ساعة لمراجعة المسودة.", body_en="Layan Al-Otaibi uploaded v1 draft; 38h remaining for review.", booking_number="AT-2026-1041", is_read=False, created_at_utc="2026-11-25 16:30 UTC"),
        NotificationModel(id="notif-seed-2", target_role="company_owner", type="payment", title_ar="حجز بانتظار الدفع — AT-2026-1039", title_en="Payment awaiting capture — AT-2026-1039", body_ar="مهلة الدفع لطلب طارق المنصور تنتهي خلال ١٩ ساعة.", body_en="Payment window for Tariq Al-Mansoor expires in 19h.", booking_number="AT-2026-1039", is_read=False, created_at_utc="2026-11-25 14:40 UTC"),
        NotificationModel(id="notif-seed-3", target_role="influencer", type="booking", title_ar="اعتماد الصور ورخصة الإعلان SA مكتمل", title_en="Profile photos & SA license verified", body_ar="ملفك ظاهر الآن للشركات مع نافذتين متاحتين في ديسمبر.", body_en="Your profile is live to brands with 2 open December slots.", booking_number=None, is_read=False, created_at_utc="2026-11-25 11:20 UTC"),
        NotificationModel(id="notif-seed-4", target_role="admin_super", type="moderation", title_ar="ملف مؤثر بانتظار المراجعة — أمل السبيعي", title_en="Creator verification pending — Amal Al-Subaie", body_ar="صورة الاستوديو ورخصة موثوق بانتظار اعتماد الإدارة.", body_en="Studio photo and MAWTHOOQ license awaiting Admin review.", booking_number=None, is_read=False, created_at_utc="2026-11-25 12:10 UTC"),
        NotificationModel(id="notif-seed-5", target_role="admin_super", type="dispute", title_ar="ملخص الرقابة: ٤ دول مفعلة و١ نزاع بانتظار الصرف", title_en="Governance summary: 1 dispute payout queued", body_ar="جميع قيود الضمان متوازنة في دفتر القيد المزدوج.", body_en="All escrow ledger accounts balanced across active jurisdictions.", booking_number="AT-2026-1018", is_read=False, created_at_utc="2026-11-25 15:10 UTC"),
    ])
