import 'package:flutter/material.dart';
import '../api/atheer_api_client.dart';
import '../models/atheer_models.dart';

class AtheerStore extends ChangeNotifier {
  final AtheerApiClient apiClient = AtheerApiClient();

  Locale _locale = const Locale('ar');
  ThemeMode _themeMode = ThemeMode.light;
  AtheerRole _role = AtheerRole.companyOwner;
  AuthSessionUser? _currentUser;
  String? _authToken;
  bool _isBusy = false;
  bool _isLiveConnected = false;
  String? _feedbackText;
  bool _feedbackIsError = false;

  final List<String> _favoriteIds = ['inf-1', 'inf-3'];
  List<CountryRule> _countries = _defaultCountries();
  List<InfluencerProfile> _influencers = _defaultInfluencers();
  List<BookingRecord> _bookings = _defaultBookings();
  List<ChatMessage> _messages = _defaultMessages();
  bool _isThreadPaid = false;
  List<DisputeRecord> _disputes = _defaultDisputes();
  List<LedgerEntryRow> _ledger = _defaultLedger();
  List<NotificationRecord> _notifications = _defaultNotifications();
  int _unreadCount = 2;

  Locale get locale => _locale;
  ThemeMode get themeMode => _themeMode;
  AtheerRole get role => _role;
  AuthSessionUser? get currentUser => _currentUser;
  bool get isAuthenticated => _currentUser != null;
  bool get isBusy => _isBusy;
  bool get isLiveConnected => _isLiveConnected;
  String? get feedbackText => _feedbackText;
  bool get feedbackIsError => _feedbackIsError;
  String get apiBaseUrl => apiClient.baseUrl;

  List<CountryRule> get countries => List.unmodifiable(_countries);
  List<InfluencerProfile> get influencers => List.unmodifiable(_influencers);
  List<BookingRecord> get bookings => List.unmodifiable(_bookings);
  List<ChatMessage> get messages => List.unmodifiable(_messages);
  bool get isThreadPaid => _isThreadPaid;
  List<DisputeRecord> get disputes => List.unmodifiable(_disputes);
  List<LedgerEntryRow> get ledger => List.unmodifiable(_ledger);
  List<NotificationRecord> get notifications =>
      List.unmodifiable(_notifications);
  int get unreadCount => _unreadCount;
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

  void setApiBaseUrl(String nextUrl) {
    apiClient.baseUrl = nextUrl.trim();
    _feedbackText = isArabic
        ? 'تم تحديث رابط الخادم إلى ${apiClient.baseUrl}'
        : 'API URL updated to ${apiClient.baseUrl}';
    _feedbackIsError = false;
    notifyListeners();
  }

  void clearFeedback() {
    _feedbackText = null;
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

  Future<bool> loginDemo(AtheerRole selectedRole) async {
    _isBusy = true;
    _feedbackText = null;
    notifyListeners();
    try {
      final res = await apiClient.login(
        mode: 'demo',
        role: selectedRole,
        locale: _locale.languageCode,
      );
      _authToken = res.token;
      _currentUser = res.user;
      _role = res.user.role;
      _isLiveConnected = true;
      _applyBootstrap(res.bootstrap);
      return true;
    } catch (_) {
      // Seamless local mode if server URL is unreachable on mobile offline test
      _authToken = null;
      _role = selectedRole;
      _isLiveConnected = false;
      _currentUser = _demoUserFor(selectedRole);
      _unreadCount = _notifications
          .where((n) => n.targetRole == selectedRole.apiValue && !n.isRead)
          .length;
      return true;
    } finally {
      _isBusy = false;
      notifyListeners();
    }
  }

  Future<bool> loginPassword(String email, String password) async {
    _isBusy = true;
    _feedbackText = null;
    notifyListeners();
    try {
      final res = await apiClient.login(
        mode: 'password',
        email: email.trim(),
        password: password,
        locale: _locale.languageCode,
      );
      _authToken = res.token;
      _currentUser = res.user;
      _role = res.user.role;
      _isLiveConnected = true;
      _applyBootstrap(res.bootstrap);
      return true;
    } on ApiClientException catch (e) {
      _feedbackText = isArabic ? e.errorAr : e.errorEn;
      _feedbackIsError = true;
      return false;
    } catch (_) {
      _feedbackText = isArabic
          ? 'تعذر الاتصال بالخادم. يمكنك استخدام الدخول السريع أو ضبط رابط FastAPI في الإعدادات.'
          : 'Unable to reach API server. Use quick account sign-in or update API URL in Settings.';
      _feedbackIsError = true;
      return false;
    } finally {
      _isBusy = false;
      notifyListeners();
    }
  }

  void signOut() {
    _currentUser = null;
    _authToken = null;
    _feedbackText = null;
    notifyListeners();
  }

  void _applyBootstrap(BootstrapResult b) {
    _countries = b.countries;
    _influencers = b.influencers;
    _bookings = b.bookings;
    _messages = b.messages;
    _isThreadPaid = b.isThreadPaid;
    _disputes = b.disputes;
    _ledger = b.ledger;
    _notifications = b.notifications;
    _unreadCount = b.unreadCount;
  }

  Future<void> createBooking({
    required InfluencerProfile influencer,
    required AdService service,
    required CalendarSlot slot,
    required String countryCode,
    required String brief,
  }) async {
    if (_authToken != null) {
      try {
        final b = await apiClient.createBooking(
          _authToken!,
          influencerId: influencer.id,
          serviceId: service.id,
          slotId: slot.id,
          targetCountryCode: countryCode,
          briefText: brief,
        );
        _applyBootstrap(b);
        _setInfo(isArabic ? 'تم إرسال طلب الحجز بنجاح.' : 'Booking request submitted.');
        return;
      } on ApiClientException catch (e) {
        _setError(isArabic ? e.errorAr : e.errorEn);
        return;
      } catch (_) {}
    }

    final country = _countries.firstWhere((c) => c.code == countryCode,
        orElse: () => _countries.first);
    if (!influencer.canBeBookedInCountry(country.adLicenseRequired, countryCode)) {
      _setError(isArabic
          ? 'رخصة الإعلان في $countryCode مطلوبة قبل الحجز.'
          : 'Ad license for $countryCode is required before booking.');
      return;
    }
    final numLabel = 'AT-2026-${1100 + _bookings.length}';
    _bookings = [
      BookingRecord(
        id: 'bk-${DateTime.now().millisecondsSinceEpoch}',
        bookingNumber: numLabel,
        influencerId: influencer.id,
        influencerNameAr: influencer.nameAr,
        influencerNameEn: influencer.nameEn,
        companyName: 'Maison Lumière',
        serviceTitleAr: service.titleAr,
        serviceTitleEn: service.titleEn,
        targetCountryCode: countryCode,
        slotDateUtc: '${slot.dateUtc} · ${slot.windowUtc}',
        status: 'requested',
        servicePriceMinor: service.priceMinorUsd,
        commissionBps: country.commissionBps,
        buyerFeeBps: country.buyerFeeBps,
        requiresDraft: service.requiresDraft,
        revisionsAllowed: service.revisionsIncluded,
        revisionsUsed: 0,
        briefText: brief,
        deadlineLabelAr: 'بانتظار موافقة المؤثر (٢٤ ساعة)',
        deadlineLabelEn: 'Awaiting creator approval (24h)',
      ),
      ..._bookings,
    ];
    _setInfo(isArabic ? 'تم إنشاء الحجز $numLabel.' : 'Created booking $numLabel.');
  }

  Future<void> payBooking(String bookingId) async {
    if (_authToken != null) {
      try {
        _applyBootstrap(await apiClient.payBooking(_authToken!, bookingId));
        _setInfo(isArabic ? 'تم حجز المبلغ في الضمان.' : 'Escrow captured.');
        return;
      } on ApiClientException catch (e) {
        _setError(isArabic ? e.errorAr : e.errorEn);
        return;
      } catch (_) {}
    }
    _bookings = _bookings
        .map((b) => b.id == bookingId
            ? BookingRecord(
                id: b.id,
                bookingNumber: b.bookingNumber,
                influencerId: b.influencerId,
                influencerNameAr: b.influencerNameAr,
                influencerNameEn: b.influencerNameEn,
                companyName: b.companyName,
                serviceTitleAr: b.serviceTitleAr,
                serviceTitleEn: b.serviceTitleEn,
                targetCountryCode: b.targetCountryCode,
                slotDateUtc: b.slotDateUtc,
                status: 'confirmed',
                servicePriceMinor: b.servicePriceMinor,
                commissionBps: b.commissionBps,
                buyerFeeBps: b.buyerFeeBps,
                requiresDraft: b.requiresDraft,
                revisionsAllowed: b.revisionsAllowed,
                revisionsUsed: b.revisionsUsed,
                briefText: b.briefText,
                draftCaption: b.draftCaption,
                proofUrl: b.proofUrl,
                deadlineLabelAr: 'الضمان محجوز — قيد التنفيذ',
                deadlineLabelEn: 'Escrow captured — In progress',
              )
            : b)
        .toList();
    _setInfo(isArabic ? 'تم الدفع بنجاح.' : 'Payment captured.');
  }

  Future<void> respondBooking(String bookingId, String decision) async {
    if (_authToken != null) {
      try {
        _applyBootstrap(
            await apiClient.respondBooking(_authToken!, bookingId, decision));
        _setInfo(isArabic ? 'تم تحديث حالة الطلب.' : 'Request updated.');
        return;
      } on ApiClientException catch (e) {
        _setError(isArabic ? e.errorAr : e.errorEn);
        return;
      } catch (_) {}
    }
    _bookings = _bookings
        .map((b) => b.id == bookingId
            ? BookingRecord(
                id: b.id,
                bookingNumber: b.bookingNumber,
                influencerId: b.influencerId,
                influencerNameAr: b.influencerNameAr,
                influencerNameEn: b.influencerNameEn,
                companyName: b.companyName,
                serviceTitleAr: b.serviceTitleAr,
                serviceTitleEn: b.serviceTitleEn,
                targetCountryCode: b.targetCountryCode,
                slotDateUtc: b.slotDateUtc,
                status: decision == 'accept' ? 'awaiting_payment' : 'declined',
                servicePriceMinor: b.servicePriceMinor,
                commissionBps: b.commissionBps,
                buyerFeeBps: b.buyerFeeBps,
                requiresDraft: b.requiresDraft,
                revisionsAllowed: b.revisionsAllowed,
                revisionsUsed: b.revisionsUsed,
                briefText: b.briefText,
                draftCaption: b.draftCaption,
                proofUrl: b.proofUrl,
                deadlineLabelAr:
                    decision == 'accept' ? 'مهلة الدفع: ٢٤ ساعة' : 'مرفوض',
                deadlineLabelEn:
                    decision == 'accept' ? 'Payment due in 24h' : 'Declined',
              )
            : b)
        .toList();
    _setInfo(isArabic ? 'تم تحديث الطلب.' : 'Booking updated.');
  }

  Future<void> reviewDraft(String bookingId, String action) async {
    if (_authToken != null) {
      try {
        _applyBootstrap(
            await apiClient.reviewDraft(_authToken!, bookingId, action));
        _setInfo(isArabic ? 'تم تحديث مراجعة المسودة.' : 'Draft review saved.');
        return;
      } on ApiClientException catch (e) {
        _setError(isArabic ? e.errorAr : e.errorEn);
        return;
      } catch (_) {}
    }
    _bookings = _bookings
        .map((b) => b.id == bookingId
            ? BookingRecord(
                id: b.id,
                bookingNumber: b.bookingNumber,
                influencerId: b.influencerId,
                influencerNameAr: b.influencerNameAr,
                influencerNameEn: b.influencerNameEn,
                companyName: b.companyName,
                serviceTitleAr: b.serviceTitleAr,
                serviceTitleEn: b.serviceTitleEn,
                targetCountryCode: b.targetCountryCode,
                slotDateUtc: b.slotDateUtc,
                status: action == 'approve' ? 'approved' : 'revision_requested',
                servicePriceMinor: b.servicePriceMinor,
                commissionBps: b.commissionBps,
                buyerFeeBps: b.buyerFeeBps,
                requiresDraft: b.requiresDraft,
                revisionsAllowed: b.revisionsAllowed,
                revisionsUsed:
                    action == 'approve' ? b.revisionsUsed : b.revisionsUsed + 1,
                briefText: b.briefText,
                draftCaption: b.draftCaption,
                proofUrl: b.proofUrl,
                deadlineLabelAr:
                    action == 'approve' ? 'تم اعتماد المسودة' : 'تم طلب تعديل',
                deadlineLabelEn:
                    action == 'approve' ? 'Draft approved' : 'Revision requested',
              )
            : b)
        .toList();
    _setInfo(isArabic ? 'تم حفظ القرار.' : 'Decision recorded.');
  }

  Future<void> submitDeliverable(
      String bookingId, String type, String payload) async {
    if (_authToken != null) {
      try {
        _applyBootstrap(await apiClient.submitDeliverable(
            _authToken!, bookingId, type, payload));
        _setInfo(isArabic ? 'تم رفع التسليم.' : 'Deliverable submitted.');
        return;
      } on ApiClientException catch (e) {
        _setError(isArabic ? e.errorAr : e.errorEn);
        return;
      } catch (_) {}
    }
    _bookings = _bookings
        .map((b) => b.id == bookingId
            ? BookingRecord(
                id: b.id,
                bookingNumber: b.bookingNumber,
                influencerId: b.influencerId,
                influencerNameAr: b.influencerNameAr,
                influencerNameEn: b.influencerNameEn,
                companyName: b.companyName,
                serviceTitleAr: b.serviceTitleAr,
                serviceTitleEn: b.serviceTitleEn,
                targetCountryCode: b.targetCountryCode,
                slotDateUtc: b.slotDateUtc,
                status: type == 'draft' ? 'draft_submitted' : 'published',
                servicePriceMinor: b.servicePriceMinor,
                commissionBps: b.commissionBps,
                buyerFeeBps: b.buyerFeeBps,
                requiresDraft: b.requiresDraft,
                revisionsAllowed: b.revisionsAllowed,
                revisionsUsed: b.revisionsUsed,
                briefText: b.briefText,
                draftCaption: type == 'draft' ? payload : b.draftCaption,
                proofUrl: type == 'proof' ? payload : b.proofUrl,
                deadlineLabelAr:
                    type == 'draft' ? 'بانتظار مراجعة المسودة' : 'تم النشر',
                deadlineLabelEn:
                    type == 'draft' ? 'Awaiting draft review' : 'Published',
              )
            : b)
        .toList();
    _setInfo(isArabic ? 'تم رفع التسليم.' : 'Deliverable saved.');
  }

  Future<void> completeBooking(String bookingId) async {
    if (_authToken != null) {
      try {
        _applyBootstrap(await apiClient.completeBooking(_authToken!, bookingId));
        _setInfo(isArabic ? 'تم تحرير الضمان للمؤثر.' : 'Escrow released.');
        return;
      } on ApiClientException catch (e) {
        _setError(isArabic ? e.errorAr : e.errorEn);
        return;
      } catch (_) {}
    }
    _setInfo(isArabic ? 'تم تأكيد الإتمام.' : 'Booking completed.');
  }

  Future<void> sendMessage(String body) async {
    if (body.trim().isEmpty) return;
    if (_authToken != null) {
      try {
        _applyBootstrap(
            await apiClient.sendMessage(_authToken!, body.trim(), _locale.languageCode));
        return;
      } catch (_) {}
    }
    _messages = [
      ..._messages,
      ChatMessage(
        id: 'msg-${DateTime.now().millisecondsSinceEpoch}',
        senderNameAr: _currentUser?.nameAr ?? 'أثير',
        senderNameEn: _currentUser?.nameEn ?? 'Atheer',
        senderType: _role == AtheerRole.influencer ? 'influencer' : 'company',
        rawBody: body.trim(),
        timestampUtc: 'Now UTC',
      ),
    ];
    notifyListeners();
  }

  Future<void> markAllRead() async {
    if (_authToken != null) {
      try {
        _applyBootstrap(await apiClient.markAllNotificationsRead(_authToken!));
        return;
      } catch (_) {}
    }
    _notifications = _notifications
        .map((n) => NotificationRecord(
              id: n.id,
              targetRole: n.targetRole,
              type: n.type,
              titleAr: n.titleAr,
              titleEn: n.titleEn,
              bodyAr: n.bodyAr,
              bodyEn: n.bodyEn,
              bookingNumber: n.bookingNumber,
              isRead: true,
              createdAtUtc: n.createdAtUtc,
            ))
        .toList();
    _unreadCount = 0;
    notifyListeners();
  }

  Future<void> approveCreator(String id) async {
    if (_authToken != null) {
      try {
        _applyBootstrap(await apiClient.approveCreator(_authToken!, id));
        _setInfo(isArabic ? 'تم اعتماد المؤثر.' : 'Creator approved.');
        return;
      } catch (_) {}
    }
    _influencers = _influencers
        .map((inf) => inf.id == id
            ? InfluencerProfile(
                id: inf.id,
                nameAr: inf.nameAr,
                nameEn: inf.nameEn,
                countryCode: inf.countryCode,
                cityAr: inf.cityAr,
                cityEn: inf.cityEn,
                languages: inf.languages,
                categoryAr: inf.categoryAr,
                categoryEn: inf.categoryEn,
                followersTotal: inf.followersTotal,
                rating: inf.rating,
                profileStatus: ModerationStatus.approved,
                kycVerified: inf.kycVerified,
                validLicensesByCountry: inf.validLicensesByCountry,
                licenseNumber: inf.licenseNumber,
                portraitAsset: inf.portraitAsset,
                photos: inf.photos,
                socialAccounts: inf.socialAccounts,
                services: inf.services,
                slots: inf.slots,
              )
            : inf)
        .toList();
    _setInfo(isArabic ? 'تم اعتماد المؤثر.' : 'Creator approved.');
  }

  Future<void> executeDisputePayout(String disputeId) async {
    if (_authToken != null) {
      try {
        _applyBootstrap(
            await apiClient.executeDisputePayout(_authToken!, disputeId));
        _setInfo(isArabic ? 'تم تنفيذ التسوية المالية.' : 'Dispute payout executed.');
        return;
      } catch (_) {}
    }
    _disputes = _disputes
        .map((d) => d.id == disputeId
            ? DisputeRecord(
                id: d.id,
                bookingNumber: d.bookingNumber,
                companyName: d.companyName,
                influencerNameAr: d.influencerNameAr,
                influencerNameEn: d.influencerNameEn,
                amountFrozenMinor: d.amountFrozenMinor,
                reasonAr: d.reasonAr,
                reasonEn: d.reasonEn,
                evidenceDeadlineUtc: d.evidenceDeadlineUtc,
                resolutionDeadlineUtc: d.resolutionDeadlineUtc,
                decidedBySupport: d.decidedBySupport,
                decisionOutcome: d.decisionOutcome,
                payoutExecutedByFinance: 'Admin Dashboard',
              )
            : d)
        .toList();
    _setInfo(isArabic ? 'تم تنفيذ الصرف.' : 'Payout executed.');
  }

  List<InfluencerProfile> search({
    String query = '',
    String? countryCode,
    SocialPlatform? platform,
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
      if (platform != null && !inf.services.any((s) => s.platform == platform)) {
        return false;
      }
      return true;
    }).toList();
  }

  void _setInfo(String msg) {
    _feedbackText = msg;
    _feedbackIsError = false;
    notifyListeners();
  }

  void _setError(String msg) {
    _feedbackText = msg;
    _feedbackIsError = true;
    notifyListeners();
  }

  AuthSessionUser _demoUserFor(AtheerRole r) {
    switch (r) {
      case AtheerRole.companyOwner:
        return const AuthSessionUser(
          id: 'usr-comp-owner',
          email: 'ahmad@maisonlumiere.com',
          nameAr: 'حساب الشركة / العميل · Maison Lumière',
          nameEn: 'Company / Client · Maison Lumière',
          role: AtheerRole.companyOwner,
        );
      case AtheerRole.influencer:
        return const AuthSessionUser(
          id: 'usr-creator-1',
          email: 'layan@atheer.app',
          nameAr: 'حساب المؤثر · ليان العتيبي',
          nameEn: 'Creator · Layan Al-Otaibi',
          role: AtheerRole.influencer,
        );
      case AtheerRole.adminSuper:
        return const AuthSessionUser(
          id: 'usr-admin-super',
          email: 'super@atheer.app',
          nameAr: 'لوحة الإدارة · أثير',
          nameEn: 'Admin Dashboard · Atheer',
          role: AtheerRole.adminSuper,
        );
    }
  }
}

List<CountryRule> _defaultCountries() => const [
      CountryRule(code: 'SA', nameAr: 'السعودية', nameEn: 'Saudi Arabia', currency: 'SAR', adLicenseRequired: true, escrowHoldDays: 3, commissionBps: 1200, buyerFeeBps: 350, providerKey: 'HyperPay / Mada', isActive: true),
      CountryRule(code: 'AE', nameAr: 'الإمارات', nameEn: 'UAE', currency: 'AED', adLicenseRequired: true, escrowHoldDays: 3, commissionBps: 1200, buyerFeeBps: 350, providerKey: 'Stripe AE', isActive: true),
      CountryRule(code: 'US', nameAr: 'الولايات المتحدة', nameEn: 'United States', currency: 'USD', adLicenseRequired: false, escrowHoldDays: 5, commissionBps: 1500, buyerFeeBps: 350, providerKey: 'Stripe Connect US', isActive: true),
    ];

List<InfluencerProfile> _defaultInfluencers() => const [
      InfluencerProfile(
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
        rating: '4.9',
        profileStatus: ModerationStatus.approved,
        kycVerified: true,
        validLicensesByCountry: {'SA': true, 'AE': true, 'US': true},
        licenseNumber: 'MAWTHOOQ-88412',
        portraitAsset: 'assets/images/influencer_portrait_1_1795665660617.jpg',
        photos: [
          InfluencerPhoto(id: 'ph-1', imageUrl: 'assets/images/influencer_portrait_1_1795665660617.jpg', status: ModerationStatus.approved),
          InfluencerPhoto(id: 'ph-2', imageUrl: 'assets/images/influencer_gallery_studio_1795665661515.jpg', status: ModerationStatus.approved),
        ],
        socialAccounts: [
          SocialAccountLink(id: 'sa-1', platform: SocialPlatform.instagram, handle: '@layan.editorial', followersCount: 510000, isVerified: true),
          SocialAccountLink(id: 'sa-2', platform: SocialPlatform.snapchat, handle: '@layan.snaps', followersCount: 330000, isVerified: true),
        ],
        services: [
          AdService(id: 'srv-1', titleAr: 'تغطية ستوري متكاملة (٥ شرائح)', titleEn: 'Dedicated Story Series (5 Frames)', platform: SocialPlatform.instagram, adFormatAr: 'ستوري إعلاني موثق', adFormatEn: 'Sponsored Story Series', priceMinorUsd: 100000, revisionsIncluded: 2, requiresDraft: true, retentionHours: 24),
          AdService(id: 'srv-2', titleAr: 'ظهور سناب شات حصري', titleEn: 'Exclusive Snapchat Spotlight', platform: SocialPlatform.snapchat, adFormatAr: 'إعلان يومي موثق', adFormatEn: 'Verified Daily Takeover', priceMinorUsd: 145000, revisionsIncluded: 1, requiresDraft: true, retentionHours: 24),
        ],
        slots: [
          CalendarSlot(id: 'slot-1', dateUtc: '2026-12-04', windowUtc: '16:00-18:00 UTC', capacity: 2, bookedCount: 1),
          CalendarSlot(id: 'slot-2', dateUtc: '2026-12-07', windowUtc: '18:00-20:00 UTC', capacity: 1, bookedCount: 0),
        ],
      ),
      InfluencerProfile(
        id: 'inf-2',
        nameAr: 'طارق المنصور',
        nameEn: 'Tariq Al-Mansoor',
        countryCode: 'AE',
        cityAr: 'دبي',
        cityEn: 'Dubai',
        languages: ['ar', 'en'],
        categoryAr: 'تقنية وابتكار',
        categoryEn: 'Tech & Innovation',
        followersTotal: 1250000,
        rating: '4.8',
        profileStatus: ModerationStatus.approved,
        kycVerified: true,
        validLicensesByCountry: {'SA': false, 'AE': true, 'US': true},
        licenseNumber: 'NMC-AE-44210',
        portraitAsset: 'assets/images/influencer_portrait_2_1795665662105.jpg',
        photos: [
          InfluencerPhoto(id: 'ph-3', imageUrl: 'assets/images/influencer_portrait_2_1795665662105.jpg', status: ModerationStatus.approved),
        ],
        socialAccounts: [
          SocialAccountLink(id: 'sa-3', platform: SocialPlatform.youtube, handle: '@TariqTechReviews', followersCount: 780000, isVerified: true),
        ],
        services: [
          AdService(id: 'srv-3', titleAr: 'مراجعة تقنية مخصصة على يوتيوب', titleEn: 'Dedicated YouTube Tech Integration', platform: SocialPlatform.youtube, adFormatAr: 'إعلان مدمج ١٢٠ ثانية', adFormatEn: '120s Mid-Roll Integration', priceMinorUsd: 240000, revisionsIncluded: 2, requiresDraft: true, retentionHours: 168),
        ],
        slots: [
          CalendarSlot(id: 'slot-4', dateUtc: '2026-12-06', windowUtc: '14:00-16:00 UTC', capacity: 1, bookedCount: 0),
        ],
      ),
      InfluencerProfile(
        id: 'inf-3',
        nameAr: 'سارة جونسون',
        nameEn: 'Sarah Johnson',
        countryCode: 'US',
        cityAr: 'نيويورك',
        cityEn: 'New York',
        languages: ['en'],
        categoryAr: 'جمال وعطور فاخرة',
        categoryEn: 'Luxury Beauty & Fragrance',
        followersTotal: 960000,
        rating: '4.9',
        profileStatus: ModerationStatus.approved,
        kycVerified: true,
        validLicensesByCountry: {'SA': false, 'AE': true, 'US': true},
        portraitAsset: 'assets/images/influencer_portrait_3_1795665661348.jpg',
        photos: [
          InfluencerPhoto(id: 'ph-4', imageUrl: 'assets/images/influencer_portrait_3_1795665661348.jpg', status: ModerationStatus.approved),
        ],
        socialAccounts: [
          SocialAccountLink(id: 'sa-5', platform: SocialPlatform.tiktok, handle: '@sarahj.studio', followersCount: 640000, isVerified: true),
        ],
        services: [
          AdService(id: 'srv-4', titleAr: 'حملة تيك توك إطلاق منتج', titleEn: 'TikTok Product Launch Feature', platform: SocialPlatform.tiktok, adFormatAr: 'فيديو إعلاني قصير', adFormatEn: 'Short-Form Ad Reel', priceMinorUsd: 180000, revisionsIncluded: 1, requiresDraft: false, retentionHours: 72),
        ],
        slots: [
          CalendarSlot(id: 'slot-6', dateUtc: '2026-12-08', windowUtc: '19:00-21:00 UTC', capacity: 2, bookedCount: 1),
        ],
      ),
      InfluencerProfile(
        id: 'inf-4',
        nameAr: 'أمل السبيعي',
        nameEn: 'Amal Al-Subaie',
        countryCode: 'SA',
        cityAr: 'جدة',
        cityEn: 'Jeddah',
        languages: ['ar'],
        categoryAr: 'ضيافة وفن الطهي',
        categoryEn: 'Hospitality & Culinary',
        followersTotal: 410000,
        rating: '4.7',
        profileStatus: ModerationStatus.pending,
        kycVerified: true,
        validLicensesByCountry: {'SA': true, 'AE': false, 'US': false},
        licenseNumber: 'MAWTHOOQ-91044',
        portraitAsset: 'assets/images/influencer_gallery_studio_1795665661515.jpg',
        photos: [
          InfluencerPhoto(id: 'ph-5', imageUrl: 'assets/images/influencer_gallery_studio_1795665661515.jpg', status: ModerationStatus.pending),
        ],
        socialAccounts: [
          SocialAccountLink(id: 'sa-7', platform: SocialPlatform.instagram, handle: '@amal.table', followersCount: 410000, isVerified: true),
        ],
        services: [
          AdService(id: 'srv-5', titleAr: 'تغطية افتتاح مطعم أو فندق', titleEn: 'Boutique Venue Opening Coverage', platform: SocialPlatform.instagram, adFormatAr: 'ستوري + ريلز', adFormatEn: 'Story + Reel Feature', priceMinorUsd: 95000, revisionsIncluded: 1, requiresDraft: true, retentionHours: 48),
        ],
        slots: [
          CalendarSlot(id: 'slot-7', dateUtc: '2026-12-14', windowUtc: '16:00-18:00 UTC', capacity: 1, bookedCount: 0),
        ],
      ),
    ];

List<BookingRecord> _defaultBookings() => const [
      BookingRecord(id: 'bk-101', bookingNumber: 'AT-2026-1041', influencerId: 'inf-1', influencerNameAr: 'ليان العتيبي', influencerNameEn: 'Layan Al-Otaibi', companyName: 'Maison Lumière', serviceTitleAr: 'تغطية ستوري متكاملة (٥ شرائح)', serviceTitleEn: 'Dedicated Story Series (5 Frames)', targetCountryCode: 'SA', slotDateUtc: '2026-12-04 · 16:00 UTC', status: 'draft_submitted', servicePriceMinor: 100000, commissionBps: 1200, buyerFeeBps: 350, requiresDraft: true, revisionsAllowed: 2, revisionsUsed: 0, briefText: 'Launch campaign for Winter Oud Essence collection.', draftCaption: 'اكتشفوا إصدار الشتاء الحصري من Maison Lumière #إعلان_مرخص', deadlineLabelAr: 'متبقي ٣٨ ساعة لمراجعة المسودة', deadlineLabelEn: '38h left to review draft'),
      BookingRecord(id: 'bk-102', bookingNumber: 'AT-2026-1039', influencerId: 'inf-2', influencerNameAr: 'طارق المنصور', influencerNameEn: 'Tariq Al-Mansoor', companyName: 'Maison Lumière', serviceTitleAr: 'مراجعة تقنية مخصصة على يوتيوب', serviceTitleEn: 'Dedicated YouTube Tech Integration', targetCountryCode: 'AE', slotDateUtc: '2026-12-10 · 17:00 UTC', status: 'awaiting_payment', servicePriceMinor: 240000, commissionBps: 1200, buyerFeeBps: 350, requiresDraft: true, revisionsAllowed: 2, revisionsUsed: 0, briefText: 'Smart home fragrance diffuser showcase.', deadlineLabelAr: 'مهلة الدفع: ١٩ ساعة', deadlineLabelEn: 'Payment due in 19h'),
      BookingRecord(id: 'bk-103', bookingNumber: 'AT-2026-1018', influencerId: 'inf-3', influencerNameAr: 'سارة جونسون', influencerNameEn: 'Sarah Johnson', companyName: 'Veloce Atelier', serviceTitleAr: 'حملة تيك توك إطلاق منتج', serviceTitleEn: 'TikTok Product Launch Feature', targetCountryCode: 'US', slotDateUtc: '2026-12-08 · 19:00 UTC', status: 'disputed', servicePriceMinor: 180000, commissionBps: 1500, buyerFeeBps: 350, requiresDraft: false, revisionsAllowed: 1, revisionsUsed: 0, briefText: 'Holiday beauty box unboxing.', proofUrl: 'https://social.example/sarah/veloce-clip', deadlineLabelAr: 'مجمّد في الضمان', deadlineLabelEn: 'Escrow frozen'),
    ];

List<ChatMessage> _defaultMessages() => const [
      ChatMessage(id: 'msg-1', senderNameAr: 'Maison Lumière', senderNameEn: 'Maison Lumière', senderType: 'company', rawBody: 'مرحباً ليان، هل يتضمن الموجز استخدام كود الخصم الرسمي فقط داخل التطبيق؟', timestampUtc: '2026-11-25 14:10 UTC'),
      ChatMessage(id: 'msg-2', senderNameAr: 'ليان العتيبي', senderNameEn: 'Layan Al-Otaibi', senderType: 'influencer', rawBody: 'نعم بالتأكيد، وسأرفع مسودة الشرائح للمراجعة قبل النشر بـ ٤٨ ساعة.', timestampUtc: '2026-11-25 14:24 UTC'),
    ];

List<DisputeRecord> _defaultDisputes() => const [
      DisputeRecord(id: 'dsp-1', bookingNumber: 'AT-2026-1018', companyName: 'Veloce Atelier', influencerNameAr: 'سارة جونسون', influencerNameEn: 'Sarah Johnson', amountFrozenMinor: 186300, reasonAr: 'مخالفة مدة الإبقاء المتفق عليها (حُذف الإعلان قبل ٧٢ ساعة)', reasonEn: 'Retention window breach (post archived prior to 72h)', evidenceDeadlineUtc: '2026-11-28 18:00 UTC', resolutionDeadlineUtc: '2026-12-01 18:00 UTC', decidedBySupport: 'Admin Support #2', decisionOutcome: '50/50 Partial Split (Authorized)'),
    ];

List<LedgerEntryRow> _defaultLedger() => const [
      LedgerEntryRow(id: 'led-1', bookingNumber: 'AT-2026-1041', accountCode: 'ESCROW_HOLDING', direction: 'debit', amountMinor: 103500, descriptionAr: 'تحصيل الضمان AT-2026-1041', descriptionEn: 'Escrow capture AT-2026-1041', createdAtUtc: '2026-11-25 10:02 UTC'),
      LedgerEntryRow(id: 'led-2', bookingNumber: 'AT-2026-1041', accountCode: 'CUSTOMER_ESCROW_LIABILITY', direction: 'credit', amountMinor: 103500, descriptionAr: 'التزام ضمان العميل AT-2026-1041', descriptionEn: 'Escrow liability AT-2026-1041', createdAtUtc: '2026-11-25 10:02 UTC'),
    ];

List<NotificationRecord> _defaultNotifications() => const [
      NotificationRecord(id: 'n-1', targetRole: 'company_owner', type: 'draft', titleAr: 'تم رفع مسودة الإعلان للحجز AT-2026-1041', titleEn: 'Ad draft submitted for AT-2026-1041', bodyAr: 'رفعت ليان العتيبي النسخة الأولى؛ متبقي ٣٨ ساعة للمراجعة.', bodyEn: 'Layan Al-Otaibi uploaded v1 draft; 38h left to review.', bookingNumber: 'AT-2026-1041', isRead: false, createdAtUtc: '2026-11-25 16:30 UTC'),
      NotificationRecord(id: 'n-2', targetRole: 'company_owner', type: 'payment', titleAr: 'حجز بانتظار الدفع — AT-2026-1039', titleEn: 'Payment awaiting capture — AT-2026-1039', bodyAr: 'مهلة الدفع لطلب طارق المنصور تنتهي خلال ١٩ ساعة.', bodyEn: 'Payment window for Tariq Al-Mansoor expires in 19h.', bookingNumber: 'AT-2026-1039', isRead: false, createdAtUtc: '2026-11-25 14:40 UTC'),
      NotificationRecord(id: 'n-3', targetRole: 'influencer', type: 'booking', titleAr: 'اعتماد الصور ورخصة الإعلان SA مكتمل', titleEn: 'Profile photos & SA license verified', bodyAr: 'ملفك ظاهر الآن للشركات مع نافذتين متاحتين في ديسمبر.', bodyEn: 'Your profile is live with 2 open December slots.', isRead: false, createdAtUtc: '2026-11-25 11:20 UTC'),
      NotificationRecord(id: 'n-4', targetRole: 'admin_super', type: 'moderation', titleAr: 'ملف مؤثر بانتظار المراجعة — أمل السبيعي', titleEn: 'Creator verification pending — Amal Al-Subaie', bodyAr: 'صورة الاستوديو ورخصة موثوق بانتظار الاعتماد.', bodyEn: 'Studio photo and MAWTHOOQ license awaiting review.', isRead: false, createdAtUtc: '2026-11-25 12:10 UTC'),
    ];
