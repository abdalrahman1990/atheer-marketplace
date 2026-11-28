enum AtheerRole {
  companyOwner,
  influencer,
  adminSuper;

  String get apiValue {
    switch (this) {
      case AtheerRole.companyOwner:
        return 'company_owner';
      case AtheerRole.influencer:
        return 'influencer';
      case AtheerRole.adminSuper:
        return 'admin_super';
    }
  }

  static AtheerRole fromApi(String raw) {
    switch (raw) {
      case 'influencer':
        return AtheerRole.influencer;
      case 'admin_super':
        return AtheerRole.adminSuper;
      default:
        return AtheerRole.companyOwner;
    }
  }
}

enum ModerationStatus {
  pending,
  approved,
  rejected,
  flagged;

  static ModerationStatus fromApi(String raw) {
    switch (raw) {
      case 'approved':
        return ModerationStatus.approved;
      case 'rejected':
        return ModerationStatus.rejected;
      case 'flagged':
        return ModerationStatus.flagged;
      default:
        return ModerationStatus.pending;
    }
  }
}

enum SocialPlatform {
  instagram,
  tiktok,
  snapchat,
  youtube,
  x;

  static SocialPlatform fromApi(String raw) {
    switch (raw.toLowerCase()) {
      case 'tiktok':
        return SocialPlatform.tiktok;
      case 'snapchat':
        return SocialPlatform.snapchat;
      case 'youtube':
        return SocialPlatform.youtube;
      case 'x':
        return SocialPlatform.x;
      default:
        return SocialPlatform.instagram;
    }
  }
}

class AuthSessionUser {
  final String id;
  final String email;
  final String nameAr;
  final String nameEn;
  final AtheerRole role;
  final String? avatarUrl;

  const AuthSessionUser({
    required this.id,
    required this.email,
    required this.nameAr,
    required this.nameEn,
    required this.role,
    this.avatarUrl,
  });

  factory AuthSessionUser.fromJson(Map<String, dynamic> j) => AuthSessionUser(
        id: j['id'] as String? ?? '',
        email: j['email'] as String? ?? '',
        nameAr: j['nameAr'] as String? ?? '',
        nameEn: j['nameEn'] as String? ?? '',
        role: AtheerRole.fromApi(j['role'] as String? ?? 'company_owner'),
        avatarUrl: j['avatarUrl'] as String?,
      );
}

class CountryRule {
  final String code;
  final String nameAr;
  final String nameEn;
  final String currency;
  final bool adLicenseRequired;
  final int escrowHoldDays;
  final int commissionBps;
  final int buyerFeeBps;
  final String providerKey;
  final bool isActive;

  const CountryRule({
    required this.code,
    required this.nameAr,
    required this.nameEn,
    required this.currency,
    required this.adLicenseRequired,
    required this.escrowHoldDays,
    required this.commissionBps,
    required this.buyerFeeBps,
    required this.providerKey,
    required this.isActive,
  });

  factory CountryRule.fromJson(Map<String, dynamic> j) => CountryRule(
        code: j['code'] as String? ?? 'SA',
        nameAr: j['nameAr'] as String? ?? '',
        nameEn: j['nameEn'] as String? ?? '',
        currency: j['currency'] as String? ?? 'USD',
        adLicenseRequired: j['adLicenseRequired'] as bool? ?? false,
        escrowHoldDays: (j['escrowHoldDays'] as num?)?.toInt() ?? 3,
        commissionBps: (j['commissionBps'] as num?)?.toInt() ?? 1200,
        buyerFeeBps: (j['buyerFeeBps'] as num?)?.toInt() ?? 350,
        providerKey: j['providerKey'] as String? ?? '',
        isActive: j['isActive'] as bool? ?? true,
      );
}

class InfluencerPhoto {
  final String id;
  final String imageUrl;
  final ModerationStatus status;

  const InfluencerPhoto({
    required this.id,
    required this.imageUrl,
    required this.status,
  });

  factory InfluencerPhoto.fromJson(Map<String, dynamic> j) => InfluencerPhoto(
        id: j['id'] as String? ?? '',
        imageUrl: j['url'] as String? ?? '',
        status: ModerationStatus.fromApi(j['status'] as String? ?? 'pending'),
      );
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

  factory SocialAccountLink.fromJson(Map<String, dynamic> j) =>
      SocialAccountLink(
        id: j['id'] as String? ?? '',
        platform: SocialPlatform.fromApi(j['platform'] as String? ?? 'instagram'),
        handle: j['handle'] as String? ?? '',
        followersCount: (j['followers'] as num?)?.toInt() ?? 0,
        isVerified: j['verified'] as bool? ?? true,
      );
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

  factory AdService.fromJson(Map<String, dynamic> j) => AdService(
        id: j['id'] as String? ?? '',
        titleAr: j['titleAr'] as String? ?? '',
        titleEn: j['titleEn'] as String? ?? '',
        platform: SocialPlatform.fromApi(j['platform'] as String? ?? 'instagram'),
        adFormatAr: j['adFormatAr'] as String? ?? '',
        adFormatEn: j['adFormatEn'] as String? ?? '',
        priceMinorUsd: (j['priceMinor'] as num?)?.toInt() ?? 0,
        revisionsIncluded: (j['revisionsIncluded'] as num?)?.toInt() ?? 1,
        requiresDraft: j['requiresDraft'] as bool? ?? true,
        retentionHours: (j['retentionHours'] as num?)?.toInt() ?? 24,
      );
}

class CalendarSlot {
  final String id;
  final String dateUtc;
  final String windowUtc;
  final int capacity;
  final int bookedCount;

  const CalendarSlot({
    required this.id,
    required this.dateUtc,
    required this.windowUtc,
    required this.capacity,
    required this.bookedCount,
  });

  bool get hasAvailability => bookedCount < capacity;

  factory CalendarSlot.fromJson(Map<String, dynamic> j) => CalendarSlot(
        id: j['id'] as String? ?? '',
        dateUtc: j['dateUtc'] as String? ?? '',
        windowUtc: j['windowUtc'] as String? ?? '',
        capacity: (j['capacity'] as num?)?.toInt() ?? 1,
        bookedCount: (j['bookedCount'] as num?)?.toInt() ?? 0,
      );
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
  final String rating;
  final ModerationStatus profileStatus;
  final bool kycVerified;
  final Map<String, bool> validLicensesByCountry;
  final String? licenseNumber;
  final String portraitAsset;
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
    this.rating = '4.9',
    required this.profileStatus,
    this.kycVerified = true,
    required this.validLicensesByCountry,
    this.licenseNumber,
    required this.portraitAsset,
    required this.photos,
    required this.socialAccounts,
    required this.services,
    required this.slots,
  });

  bool canBeBookedInCountry(bool countryRequiresLicense, String code) {
    if (!countryRequiresLicense) return true;
    return validLicensesByCountry[code] == true;
  }

  factory InfluencerProfile.fromJson(Map<String, dynamic> j) {
    final rawLic = (j['hasValidLicenseForCountry'] as Map<String, dynamic>?) ?? {};
    final licenses = rawLic.map((k, v) => MapEntry(k, v == true));
    final portraitUrl = j['portraitUrl'] as String? ?? '';
    return InfluencerProfile(
      id: j['id'] as String? ?? '',
      nameAr: j['nameAr'] as String? ?? '',
      nameEn: j['nameEn'] as String? ?? '',
      countryCode: j['countryCode'] as String? ?? 'SA',
      cityAr: j['cityAr'] as String? ?? '',
      cityEn: j['cityEn'] as String? ?? '',
      languages: List<String>.from((j['languages'] as List?) ?? const ['ar', 'en']),
      categoryAr: j['categoryAr'] as String? ?? '',
      categoryEn: j['categoryEn'] as String? ?? '',
      followersTotal: (j['followersTotal'] as num?)?.toInt() ?? 0,
      rating: j['rating'] as String? ?? '4.9',
      profileStatus: ModerationStatus.fromApi(j['profileStatus'] as String? ?? 'pending'),
      kycVerified: j['kycVerified'] as bool? ?? false,
      validLicensesByCountry: licenses,
      licenseNumber: j['licenseNumber'] as String?,
      portraitAsset: mapRemoteOrLocalAsset(portraitUrl),
      photos: ((j['galleryPhotos'] as List?) ?? const [])
          .map((e) => InfluencerPhoto.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      socialAccounts: ((j['socialAccounts'] as List?) ?? const [])
          .map((e) => SocialAccountLink.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      services: ((j['services'] as List?) ?? const [])
          .map((e) => AdService.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      slots: ((j['slots'] as List?) ?? const [])
          .map((e) => CalendarSlot.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
    );
  }
}

class BookingRecord {
  final String id;
  final String bookingNumber;
  final String influencerId;
  final String influencerNameAr;
  final String influencerNameEn;
  final String companyName;
  final String serviceTitleAr;
  final String serviceTitleEn;
  final String targetCountryCode;
  final String slotDateUtc;
  final String status;
  final int servicePriceMinor;
  final int commissionBps;
  final int buyerFeeBps;
  final bool requiresDraft;
  final int revisionsAllowed;
  final int revisionsUsed;
  final String briefText;
  final String? draftCaption;
  final String? proofUrl;
  final String deadlineLabelAr;
  final String deadlineLabelEn;

  const BookingRecord({
    required this.id,
    required this.bookingNumber,
    required this.influencerId,
    required this.influencerNameAr,
    required this.influencerNameEn,
    required this.companyName,
    required this.serviceTitleAr,
    required this.serviceTitleEn,
    required this.targetCountryCode,
    required this.slotDateUtc,
    required this.status,
    required this.servicePriceMinor,
    required this.commissionBps,
    required this.buyerFeeBps,
    required this.requiresDraft,
    required this.revisionsAllowed,
    required this.revisionsUsed,
    required this.briefText,
    this.draftCaption,
    this.proofUrl,
    required this.deadlineLabelAr,
    required this.deadlineLabelEn,
  });

  int get buyerFeeMinor => (servicePriceMinor * buyerFeeBps) ~/ 10000;
  int get commissionMinor => (servicePriceMinor * commissionBps) ~/ 10000;
  int get buyerTotalMinor => servicePriceMinor + buyerFeeMinor;
  int get creatorNetMinor => servicePriceMinor - commissionMinor;

  factory BookingRecord.fromJson(Map<String, dynamic> j) => BookingRecord(
        id: j['id'] as String? ?? '',
        bookingNumber: j['bookingNumber'] as String? ?? '',
        influencerId: j['influencerId'] as String? ?? '',
        influencerNameAr: j['influencerNameAr'] as String? ?? '',
        influencerNameEn: j['influencerNameEn'] as String? ?? '',
        companyName: j['companyName'] as String? ?? '',
        serviceTitleAr: j['serviceTitleAr'] as String? ?? '',
        serviceTitleEn: j['serviceTitleEn'] as String? ?? '',
        targetCountryCode: j['targetCountryCode'] as String? ?? 'SA',
        slotDateUtc: j['slotDateUtc'] as String? ?? '',
        status: j['status'] as String? ?? 'requested',
        servicePriceMinor: (j['servicePriceMinor'] as num?)?.toInt() ?? 0,
        commissionBps: (j['commissionBps'] as num?)?.toInt() ?? 1200,
        buyerFeeBps: (j['buyerFeeBps'] as num?)?.toInt() ?? 350,
        requiresDraft: j['requiresDraft'] as bool? ?? true,
        revisionsAllowed: (j['revisionsAllowed'] as num?)?.toInt() ?? 1,
        revisionsUsed: (j['revisionsUsed'] as num?)?.toInt() ?? 0,
        briefText: j['briefText'] as String? ?? '',
        draftCaption: j['draftCaption'] as String?,
        proofUrl: j['proofUrl'] as String?,
        deadlineLabelAr: j['deadlineLabelAr'] as String? ?? '',
        deadlineLabelEn: j['deadlineLabelEn'] as String? ?? '',
      );
}

class ChatMessage {
  final String id;
  final String senderNameAr;
  final String senderNameEn;
  final String senderType;
  final String rawBody;
  final String timestampUtc;

  const ChatMessage({
    required this.id,
    required this.senderNameAr,
    required this.senderNameEn,
    required this.senderType,
    required this.rawBody,
    required this.timestampUtc,
  });

  factory ChatMessage.fromJson(Map<String, dynamic> j) => ChatMessage(
        id: j['id'] as String? ?? '',
        senderNameAr: j['senderNameAr'] as String? ?? '',
        senderNameEn: j['senderNameEn'] as String? ?? '',
        senderType: j['senderType'] as String? ?? 'company',
        rawBody: j['rawBody'] as String? ?? '',
        timestampUtc: j['timestampUtc'] as String? ?? '',
      );
}

class DisputeRecord {
  final String id;
  final String bookingNumber;
  final String companyName;
  final String influencerNameAr;
  final String influencerNameEn;
  final int amountFrozenMinor;
  final String reasonAr;
  final String reasonEn;
  final String evidenceDeadlineUtc;
  final String resolutionDeadlineUtc;
  final String? decidedBySupport;
  final String? decisionOutcome;
  final String? payoutExecutedByFinance;

  const DisputeRecord({
    required this.id,
    required this.bookingNumber,
    required this.companyName,
    required this.influencerNameAr,
    required this.influencerNameEn,
    required this.amountFrozenMinor,
    required this.reasonAr,
    required this.reasonEn,
    required this.evidenceDeadlineUtc,
    required this.resolutionDeadlineUtc,
    this.decidedBySupport,
    this.decisionOutcome,
    this.payoutExecutedByFinance,
  });

  factory DisputeRecord.fromJson(Map<String, dynamic> j) => DisputeRecord(
        id: j['id'] as String? ?? '',
        bookingNumber: j['bookingNumber'] as String? ?? '',
        companyName: j['companyName'] as String? ?? '',
        influencerNameAr: j['influencerNameAr'] as String? ?? '',
        influencerNameEn: j['influencerNameEn'] as String? ?? '',
        amountFrozenMinor: (j['amountFrozenMinor'] as num?)?.toInt() ?? 0,
        reasonAr: j['reasonAr'] as String? ?? '',
        reasonEn: j['reasonEn'] as String? ?? '',
        evidenceDeadlineUtc: j['evidenceDeadlineUtc'] as String? ?? '',
        resolutionDeadlineUtc: j['resolutionDeadlineUtc'] as String? ?? '',
        decidedBySupport: j['decidedBySupport'] as String?,
        decisionOutcome: j['decisionOutcome'] as String?,
        payoutExecutedByFinance: j['payoutExecutedByFinance'] as String?,
      );
}

class LedgerEntryRow {
  final String id;
  final String bookingNumber;
  final String accountCode;
  final String direction;
  final int amountMinor;
  final String descriptionAr;
  final String descriptionEn;
  final String createdAtUtc;

  const LedgerEntryRow({
    required this.id,
    required this.bookingNumber,
    required this.accountCode,
    required this.direction,
    required this.amountMinor,
    required this.descriptionAr,
    required this.descriptionEn,
    required this.createdAtUtc,
  });

  factory LedgerEntryRow.fromJson(Map<String, dynamic> j) => LedgerEntryRow(
        id: j['id'] as String? ?? '',
        bookingNumber: j['bookingNumber'] as String? ?? '',
        accountCode: j['accountCode'] as String? ?? '',
        direction: j['direction'] as String? ?? 'debit',
        amountMinor: (j['amountMinor'] as num?)?.toInt() ?? 0,
        descriptionAr: j['descriptionAr'] as String? ?? '',
        descriptionEn: j['descriptionEn'] as String? ?? '',
        createdAtUtc: j['createdAtUtc'] as String? ?? '',
      );
}

class NotificationRecord {
  final String id;
  final String targetRole;
  final String type;
  final String titleAr;
  final String titleEn;
  final String bodyAr;
  final String bodyEn;
  final String? bookingNumber;
  final bool isRead;
  final String createdAtUtc;

  const NotificationRecord({
    required this.id,
    required this.targetRole,
    required this.type,
    required this.titleAr,
    required this.titleEn,
    required this.bodyAr,
    required this.bodyEn,
    this.bookingNumber,
    required this.isRead,
    required this.createdAtUtc,
  });

  factory NotificationRecord.fromJson(Map<String, dynamic> j) =>
      NotificationRecord(
        id: j['id'] as String? ?? '',
        targetRole: j['targetRole'] as String? ?? '',
        type: j['type'] as String? ?? 'system',
        titleAr: j['titleAr'] as String? ?? '',
        titleEn: j['titleEn'] as String? ?? '',
        bodyAr: j['bodyAr'] as String? ?? '',
        bodyEn: j['bodyEn'] as String? ?? '',
        bookingNumber: j['bookingNumber'] as String?,
        isRead: j['isRead'] as bool? ?? false,
        createdAtUtc: j['createdAtUtc'] as String? ?? '',
      );
}

String mapRemoteOrLocalAsset(String path) {
  if (path.contains('influencer_portrait_1')) {
    return 'assets/images/influencer_portrait_1_1795665660617.jpg';
  }
  if (path.contains('influencer_portrait_2')) {
    return 'assets/images/influencer_portrait_2_1795665662105.jpg';
  }
  if (path.contains('influencer_portrait_3')) {
    return 'assets/images/influencer_portrait_3_1795665661348.jpg';
  }
  if (path.contains('influencer_gallery_studio')) {
    return 'assets/images/influencer_gallery_studio_1795665661515.jpg';
  }
  if (path.contains('brand_editorial_banner')) {
    return 'assets/images/brand_editorial_banner_1795665662567.jpg';
  }
  return 'assets/images/influencer_portrait_1_1795665660617.jpg';
}

String formatUsdMinor(int minor) {
  final dollars = (minor / 100).round();
  final str = dollars.toString();
  final reg = RegExp(r'\B(?=(\d{3})+(?!\d))');
  return '\$${str.replaceAll(reg, ',')}';
}
