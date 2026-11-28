import 'package:flutter/material.dart';
import '../models/atheer_models.dart';

class AtheerStore extends ChangeNotifier {
  Locale _locale = const Locale('ar');
  ThemeMode _themeMode = ThemeMode.light;
  AtheerRole _role = AtheerRole.companyOwner;
  bool _isAuthenticated = false;
  String _userEmail = '';

  final List<String> _favoriteIds = ['inf-1'];

  final List<InfluencerProfile> _influencers = [
    const InfluencerProfile(
      id: 'inf-1',
      nameAr: 'ليان العتيبي',
      nameEn: 'Layan Al-Otaibi',
      countryCode: 'SA',
      cityAr: 'الرياض',
      cityEn: 'Riyadh',
      languages: ['ar', 'en'],
      categoryAr: 'أزياء وأسلوب حياة',
      categoryEn: 'Fashion & Lifestyle',
      followersTotal: 840000,
      profileStatus: ModerationStatus.approved,
      validLicensesByCountry: {'US': true, 'SA': true, 'AE': true},
      photos: [
        InfluencerPhoto(
          id: 'p-1',
          imageUrl: 'assets/influencer_portrait_1.jpg',
          status: ModerationStatus.approved,
        ),
        InfluencerPhoto(
          id: 'p-2',
          imageUrl: 'assets/influencer_gallery_studio.jpg',
          status: ModerationStatus.approved,
        ),
      ],
      socialAccounts: [
        SocialAccountLink(
          id: 'sa-1',
          platform: SocialPlatform.instagram,
          handle: '@layan.editorial',
          followersCount: 510000,
          isVerified: true,
        ),
      ],
      services: [
        AdService(
          id: 'srv-1',
          titleAr: 'تغطية ستوري متكاملة (5 شرائح)',
          titleEn: 'Dedicated Story Series (5 Frames)',
          platform: SocialPlatform.instagram,
          adFormatAr: 'ستوري إعلاني موثق',
          adFormatEn: 'Sponsored Story Series',
          priceMinorUsd: 100000,
          revisionsIncluded: 2,
          requiresDraft: true,
          retentionHours: 24,
        ),
      ],
      slots: [
        CalendarSlot(
          id: 'slot-1',
          dateUtc: '2026-12-04',
          windowUtc: '16:00-18:00 UTC',
          capacity: 2,
          bookedCount: 1,
        ),
      ],
    ),
  ];

  Locale get locale => _locale;
  ThemeMode get themeMode => _themeMode;
  AtheerRole get role => _role;
  bool get isAuthenticated => _isAuthenticated;
  String get userEmail => _userEmail;
  List<InfluencerProfile> get influencers => List.unmodifiable(_influencers);
  List<String> get favoriteIds => List.unmodifiable(_favoriteIds);

  bool get isArabic => _locale.languageCode == 'ar';

  void toggleLocale() {
    _locale = isArabic ? const Locale('en') : const Locale('ar');
    notifyListeners();
  }

  void toggleTheme() {
    _themeMode =
        _themeMode == ThemeMode.light ? ThemeMode.dark : ThemeMode.light;
    notifyListeners();
  }

  void signIn(String email, AtheerRole selectedRole) {
    _userEmail = email;
    _role = selectedRole;
    _isAuthenticated = true;
    notifyListeners();
  }

  void setRole(AtheerRole nextRole) {
    _role = nextRole;
    notifyListeners();
  }

  void toggleFavorite(String influencerId) {
    if (_favoriteIds.contains(influencerId)) {
      _favoriteIds.remove(influencerId);
    } else {
      _favoriteIds.add(influencerId);
    }
    notifyListeners();
  }

  List<InfluencerProfile> search({
    String query = '',
    String? countryCode,
    String? language,
    SocialPlatform? platform,
    int? maxPriceMinor,
    int? minFollowers,
    bool onlyAvailableSlots = false,
  }) {
    return _influencers.where((inf) {
      if (inf.profileStatus != ModerationStatus.approved) return false;
      final q = query.trim().toLowerCase();
      if (q.isNotEmpty &&
          !inf.nameAr.toLowerCase().contains(q) &&
          !inf.nameEn.toLowerCase().contains(q) &&
          !inf.categoryAr.toLowerCase().contains(q) &&
          !inf.categoryEn.toLowerCase().contains(q)) {
        return false;
      }
      if (countryCode != null && inf.countryCode != countryCode) return false;
      if (language != null && !inf.languages.contains(language)) return false;
      if (platform != null && !inf.services.any((s) => s.platform == platform)) {
        return false;
      }
      if (maxPriceMinor != null &&
          !inf.services.any((s) => s.priceMinorUsd <= maxPriceMinor)) {
        return false;
      }
      if (minFollowers != null && inf.followersTotal < minFollowers) {
        return false;
      }
      if (onlyAvailableSlots && !inf.slots.any((s) => s.hasAvailability)) {
        return false;
      }
      return true;
    }).toList();
  }
}
