from typing import Literal, Optional
from pydantic import BaseModel, Field


UserRole = Literal["company_owner", "influencer", "admin_super"]
Locale = Literal["ar", "en"]


class LoginRequest(BaseModel):
    mode: Literal["demo", "password"] = "demo"
    role: Optional[UserRole] = None
    email: Optional[str] = None
    password: Optional[str] = None
    locale: Locale = "ar"


class CreateBookingRequest(BaseModel):
    influencerId: str
    serviceId: str
    slotId: str
    targetCountryCode: str = Field(min_length=2, max_length=2)
    briefText: str = Field(min_length=3, max_length=2000)


class RespondBookingRequest(BaseModel):
    decision: Literal["accept", "decline"]


class DeliverableRequest(BaseModel):
    type: Literal["draft", "proof"]
    payload: str = Field(min_length=3, max_length=2000)


class ReviewDraftRequest(BaseModel):
    action: Literal["approve", "revision"]


class CreateMessageRequest(BaseModel):
    rawBody: str = Field(min_length=1, max_length=2000)
    locale: Locale = "ar"


class AddSlotRequest(BaseModel):
    dateUtc: str
    windowUtc: str
    capacity: int = Field(default=1, ge=1, le=20)


class AddServiceRequest(BaseModel):
    titleAr: str
    titleEn: str
    platform: Literal["instagram", "tiktok", "snapchat", "youtube", "x"]
    adFormatAr: str
    adFormatEn: str
    priceMinor: int = Field(ge=100)
    revisionsIncluded: int = Field(default=1, ge=0, le=10)
    requiresDraft: bool = True
    retentionHours: int = Field(default=24, ge=1, le=720)


class AddPhotoRequest(BaseModel):
    url: str


class LinkSocialRequest(BaseModel):
    platform: Literal["instagram", "tiktok", "snapchat", "youtube", "x"]
    handle: str
    followers: int = Field(default=10000, ge=0)


class SubmitLicenseRequest(BaseModel):
    countryCode: str = Field(min_length=2, max_length=2)
    licenseNumber: str = Field(min_length=3, max_length=120)


class DecideDisputeRequest(BaseModel):
    decisionOutcome: str = Field(min_length=3, max_length=255)


class UpdateCountryFeeRequest(BaseModel):
    commissionBps: int = Field(ge=0, le=4000)
    buyerFeeBps: int = Field(ge=0, le=2000)
