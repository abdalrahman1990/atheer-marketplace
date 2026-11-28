enum AtheerRole {
  influencer,
  talentManager,
  companyOwner,
  companyCampaign,
  companyFinance,
}

enum ModerationStatus { pending, approved, rejected, flagged }

enum SocialPlatform { instagram, tiktok, snapchat, youtube, x }

class InfluencerPhoto {
  final String id;
  final String imageUrl;
  final ModerationStatus status;

  const InfluencerPhoto({
    required this.id,
    required this.imageUrl,
    required this.status,
  });
}

class SocialAccountLink {
  final String id;
  final SocialPlatform platform;
  final String handle;
  final int followersCount;
  final bool isVerified;

  const SocialAccountLink({
    required this.id,
    required this.platform,
    required this.handle,
    required this.followersCount,
    required this.isVerified,
  });
}

class AdService {
  final String id;
  final String titleAr;
  final String titleEn;
  final SocialPlatform platform;
  final String adFormatAr;
  final String adFormatEn;
  final int priceMinorUsd;
  final int revisionsIncluded;
  final bool requiresDraft;
  final int retentionHours;

  const AdService({
    required this.id,
    required this.titleAr,
    required this.titleEn,
    required this.platform,
    required this.adFormatAr,
    required this.adFormatEn,
    required this.priceMinorUsd,
    required this.revisionsIncluded,
    required this.requiresDraft,
    required this.retentionHours,
  });
}

class CalendarSlot {
  final String id;
  final String dateUtc;
  final String windowUtc;
  final int capacity;
  final int bookedCount;
  final bool isBlocked;

  const CalendarSlot({
    required this.id,
    required this.dateUtc,
    required this.windowUtc,
    required this.capacity,
    required this.bookedCount,
    this.isBlocked = false,
  });

  bool get hasAvailability => !isBlocked && bookedCount < capacity;
}

class InfluencerProfile {
  final String id;
  final String nameAr;
  final String nameEn;
  final String countryCode;
  final String cityAr;
  final String cityEn;
  final List<String> languages;
  final String categoryAr;
  final String categoryEn;
  final int followersTotal;
  final ModerationStatus profileStatus;
  final Map<String, bool> validLicensesByCountry;
  final List<InfluencerPhoto> photos;
  final List<SocialAccountLink> socialAccounts;
  final List<AdService> services;
  final List<CalendarSlot> slots;

  const InfluencerProfile({
    required this.id,
    required this.nameAr,
    required this.nameEn,
    required this.countryCode,
    required this.cityAr,
    required this.cityEn,
    required this.languages,
    required this.categoryAr,
    required this.categoryEn,
    required this.followersTotal,
    required this.profileStatus,
    required this.validLicensesByCountry,
    required this.photos,
    required this.socialAccounts,
    required this.services,
    required this.slots,
  });

  bool canBeBookedInCountry(bool countryRequiresLicense, String code) {
    if (!countryRequiresLicense) return true;
    return validLicensesByCountry[code] == true;
  }
}
