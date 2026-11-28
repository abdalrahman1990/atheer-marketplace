import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../core/models/atheer_models.dart';
import '../../core/state/atheer_store.dart';
import '../../core/theme/atheer_theme.dart';
import '../shared/shared_workspace_screens.dart';

class CompanyDiscoveryScreen extends StatefulWidget {
  final AtheerStore store;
  const CompanyDiscoveryScreen({super.key, required this.store});

  @override
  State<CompanyDiscoveryScreen> createState() => _CompanyDiscoveryScreenState();
}

class _CompanyDiscoveryScreenState extends State<CompanyDiscoveryScreen> {
  int _tabIndex = 0;
  String _query = '';
  String? _country;
  SocialPlatform? _platform;

  @override
  Widget build(BuildContext context) {
    final isAr = widget.store.isArabic;
    final unread = widget.store.unreadCount;

    return LiquidBackground(
      child: Scaffold(
        backgroundColor: Colors.transparent,
        appBar: AppBar(
          title: Row(
            children: [
              const Icon3DBadge(
                icon: Icons.business_center_rounded,
                palette: Icon3DPalette.indigo,
                size: 34,
              ),
              const SizedBox(width: 10),
              Text(
                isAr ? 'أثير · بوابة الشركات' : 'Atheer · Company Hub',
                style:
                    const TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
              ),
            ],
          ),
          actions: [
            IconButton(
              onPressed: widget.store.toggleTheme,
              icon: Icon(Theme.of(context).brightness == Brightness.dark
                  ? Icons.light_mode_outlined
                  : Icons.dark_mode_outlined),
            ),
            IconButton(
              onPressed: widget.store.toggleLocale,
              icon: const Icon(Icons.language),
            ),
          ],
        ),
        body: Column(
          children: [
            if (widget.store.feedbackText != null)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                child: LiquidGlassCard(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  child: Row(
                    children: [
                      Icon(
                        widget.store.feedbackIsError
                            ? Icons.error_outline
                            : Icons.check_circle_outline,
                        color: widget.store.feedbackIsError
                            ? Colors.redAccent
                            : Colors.teal,
                      ),
                      const SizedBox(width: 10),
                      Expanded(child: Text(widget.store.feedbackText!)),
                      IconButton(
                        icon: const Icon(Icons.close, size: 18),
                        onPressed: widget.store.clearFeedback,
                      ),
                    ],
                  ),
                ),
              ),
            Expanded(
              child: IndexedStack(
                index: _tabIndex,
                children: [
                  _buildDiscoverTab(context, isAr),
                  _buildBookingsTab(context, isAr),
                  SharedCommunicationTab(store: widget.store),
                  SharedSettingsTab(store: widget.store),
                ],
              ),
            ),
          ],
        ),
        bottomNavigationBar: NavigationBar(
          selectedIndex: _tabIndex,
          onDestinationSelected: (i) => setState(() => _tabIndex = i),
          destinations: [
            NavigationDestination(
              icon: const Icon(Icons.explore_outlined),
              selectedIcon: const Icon(Icons.explore),
              label: isAr ? 'اكتشاف' : 'Discover',
            ),
            NavigationDestination(
              icon: const Icon(Icons.calendar_today_outlined),
              selectedIcon: const Icon(Icons.calendar_today),
              label: isAr ? 'الحجوزات' : 'Bookings',
            ),
            NavigationDestination(
              icon: Badge(
                isLabelVisible: unread > 0,
                label: Text('$unread'),
                child: const Icon(Icons.chat_bubble_outline),
              ),
              selectedIcon: const Icon(Icons.chat_bubble),
              label: isAr ? 'الرسائل' : 'Messages',
            ),
            NavigationDestination(
              icon: const Icon(Icons.tune_outlined),
              selectedIcon: const Icon(Icons.tune),
              label: isAr ? 'الإعدادات' : 'Settings',
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDiscoverTab(BuildContext context, bool isAr) {
    final results = widget.store.search(
      query: _query,
      countryCode: _country,
      platform: _platform,
    );

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      children: [
        LiquidGlassCard(
          highlighted: true,
          padding: const EdgeInsets.all(0),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(22),
            child: Stack(
              children: [
                Image.asset(
                  'assets/images/brand_editorial_banner_1795665662567.jpg',
                  height: 150,
                  width: double.infinity,
                  fit: BoxFit.cover,
                ),
                Positioned.fill(
                  child: Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.bottomCenter,
                        end: Alignment.topCenter,
                        colors: [
                          Colors.black.withAlpha(205),
                          Colors.transparent,
                        ],
                      ),
                    ),
                  ),
                ),
                Positioned(
                  bottom: 14,
                  left: 16,
                  right: 16,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        isAr
                            ? 'احجز مواعيد إعلانية بضمان مالي'
                            : 'Book Verified Ad Slots with Escrow',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        isAr
                            ? 'تصفح المؤثرين المرخصين واحجز مباشرة'
                            : 'Filter licensed creators & reserve UTC slots',
                        style: const TextStyle(
                            color: Colors.white70, fontSize: 12.5),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        TextField(
          onChanged: (v) => setState(() => _query = v),
          decoration: InputDecoration(
            prefixIcon: const Icon(Icons.search_rounded),
            hintText:
                isAr ? 'ابحث بالاسم أو التخصص...' : 'Search creator or niche...',
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: DropdownButtonFormField<String?>(
                value: _country,
                decoration:
                    InputDecoration(labelText: isAr ? 'الدولة' : 'Country'),
                items: [
                  DropdownMenuItem(value: null, child: Text(isAr ? 'الكل' : 'All')),
                  const DropdownMenuItem(value: 'SA', child: Text('SA · السعودية')),
                  const DropdownMenuItem(value: 'AE', child: Text('AE · الإمارات')),
                  const DropdownMenuItem(value: 'US', child: Text('US · USA')),
                ],
                onChanged: (v) => setState(() => _country = v),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: DropdownButtonFormField<SocialPlatform?>(
                value: _platform,
                decoration:
                    InputDecoration(labelText: isAr ? 'المنصة' : 'Platform'),
                items: [
                  DropdownMenuItem(value: null, child: Text(isAr ? 'الكل' : 'All')),
                  ...SocialPlatform.values.map((p) => DropdownMenuItem(
                        value: p,
                        child: Text(p.name.toUpperCase()),
                      )),
                ],
                onChanged: (v) => setState(() => _platform = v),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        ...results.map((inf) {
          final minPrice = inf.services.isEmpty
              ? 0
              : inf.services
                  .map((s) => s.priceMinorUsd)
                  .reduce((a, b) => a < b ? a : b);
          final isFav = widget.store.favoriteIds.contains(inf.id);

          return LiquidGlassCard(
            margin: const EdgeInsets.only(bottom: 14),
            onTap: () => context.push('/company/influencer/${inf.id}'),
            child: Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: Image.asset(
                    inf.portraitAsset,
                    width: 78,
                    height: 92,
                    fit: BoxFit.cover,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              isAr ? inf.nameAr : inf.nameEn,
                              style: const TextStyle(
                                  fontWeight: FontWeight.w800, fontSize: 15.5),
                            ),
                          ),
                          IconButton(
                            padding: EdgeInsets.zero,
                            constraints: const BoxConstraints(),
                            icon: Icon(
                              isFav ? Icons.favorite : Icons.favorite_border,
                              color: isFav ? Colors.pinkAccent : Colors.grey,
                              size: 20,
                            ),
                            onPressed: () =>
                                widget.store.toggleFavorite(inf.id),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${isAr ? inf.cityAr : inf.cityEn} · ${isAr ? inf.categoryAr : inf.categoryEn}',
                        style: const TextStyle(fontSize: 12),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          StatusGlassBadge(
                            label: '${(inf.followersTotal / 1000).round()}K',
                            tint: const Color(0xFF0284C7),
                          ),
                          const SizedBox(width: 6),
                          StatusGlassBadge(
                            label: '★ ${inf.rating}',
                            tint: const Color(0xFFD97706),
                          ),
                          const Spacer(),
                          Text(
                            formatUsdMinor(minPrice),
                            style: const TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 15,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        }),
      ],
    );
  }

  Widget _buildBookingsTab(BuildContext context, bool isAr) {
    final bookings = widget.store.bookings;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      children: [
        ...bookings.map((b) => LiquidGlassCard(
              margin: const EdgeInsets.only(bottom: 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      StatusGlassBadge(
                        label: b.bookingNumber,
                        tint: const Color(0xFF4F46E5),
                      ),
                      const Spacer(),
                      StatusGlassBadge(
                        label: b.status.toUpperCase(),
                        tint: b.status == 'disputed'
                            ? Colors.redAccent
                            : const Color(0xFF059669),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    '${isAr ? b.influencerNameAr : b.influencerNameEn} · ${isAr ? b.serviceTitleAr : b.serviceTitleEn}',
                    style: const TextStyle(
                        fontWeight: FontWeight.w800, fontSize: 14.5),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${b.slotDateUtc} · ${b.targetCountryCode} · ${formatUsdMinor(b.buyerTotalMinor)}',
                    style: const TextStyle(fontSize: 12.5),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    isAr ? b.deadlineLabelAr : b.deadlineLabelEn,
                    style: const TextStyle(
                        fontSize: 12, fontWeight: FontWeight.w600),
                  ),
                  if (b.draftCaption != null) ...[
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(12),
                        color: Colors.blueGrey.withAlpha(24),
                      ),
                      child: Text(b.draftCaption!,
                          style: const TextStyle(fontSize: 12.5)),
                    ),
                  ],
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      if (b.status == 'awaiting_payment')
                        SilverActionButton(
                          compact: true,
                          icon: Icons.lock_rounded,
                          label: isAr
                              ? 'دفع وحجز الضمان (${formatUsdMinor(b.buyerTotalMinor)})'
                              : 'Pay Escrow (${formatUsdMinor(b.buyerTotalMinor)})',
                          onPressed: () => widget.store.payBooking(b.id),
                        ),
                      if (b.status == 'draft_submitted') ...[
                        SilverActionButton(
                          compact: true,
                          icon: Icons.check_rounded,
                          label: isAr ? 'اعتماد المسودة' : 'Approve Draft',
                          onPressed: () =>
                              widget.store.reviewDraft(b.id, 'approve'),
                        ),
                        SilverActionButton(
                          compact: true,
                          icon: Icons.edit_outlined,
                          label: isAr ? 'طلب تعديل' : 'Request Revision',
                          onPressed: () =>
                              widget.store.reviewDraft(b.id, 'revision'),
                        ),
                      ],
                      if (b.status == 'published')
                        SilverActionButton(
                          compact: true,
                          icon: Icons.verified_rounded,
                          label: isAr
                              ? 'تأكيد الإتمام وتحرير الضمان'
                              : 'Confirm & Release Escrow',
                          onPressed: () => widget.store.completeBooking(b.id),
                        ),
                    ],
                  ),
                ],
              ),
            )),
      ],
    );
  }
}

class CreatorPublicProfileScreen extends StatefulWidget {
  final AtheerStore store;
  final String influencerId;
  const CreatorPublicProfileScreen({
    super.key,
    required this.store,
    required this.influencerId,
  });

  @override
  State<CreatorPublicProfileScreen> createState() =>
      _CreatorPublicProfileScreenState();
}

class _CreatorPublicProfileScreenState
    extends State<CreatorPublicProfileScreen> {
  String? _selectedServiceId;
  String? _selectedSlotId;
  String _countryCode = 'SA';
  final _briefCtrl = TextEditingController(
      text: 'Campaign launch with official ad disclosure.');

  @override
  void dispose() {
    _briefCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isAr = widget.store.isArabic;
    final inf = widget.store.influencers.firstWhere(
      (i) => i.id == widget.influencerId,
      orElse: () => widget.store.influencers.first,
    );
    final selectedService = inf.services.firstWhere(
      (s) => s.id == _selectedServiceId,
      orElse: () => inf.services.first,
    );
    final availableSlots = inf.slots.where((s) => s.hasAvailability).toList();
    final selectedSlot = availableSlots.isEmpty
        ? inf.slots.first
        : availableSlots.firstWhere(
            (s) => s.id == _selectedSlotId,
            orElse: () => availableSlots.first,
          );

    return LiquidBackground(
      child: Scaffold(
        backgroundColor: Colors.transparent,
        appBar: AppBar(title: Text(isAr ? inf.nameAr : inf.nameEn)),
        body: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
          children: [
            LiquidGlassCard(
              highlighted: true,
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(18),
                    child: Image.asset(
                      inf.portraitAsset,
                      height: 220,
                      width: double.infinity,
                      fit: BoxFit.cover,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    isAr ? inf.nameAr : inf.nameEn,
                    style: const TextStyle(
                        fontSize: 19, fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${isAr ? inf.cityAr : inf.cityEn} · ${isAr ? inf.categoryAr : inf.categoryEn}',
                  ),
                  if (inf.licenseNumber != null) ...[
                    const SizedBox(height: 8),
                    StatusGlassBadge(
                      label: '${isAr ? "رخصة إعلانية" : "Ad License"}: ${inf.licenseNumber}',
                      tint: const Color(0xFF059669),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 14),
            LiquidGlassCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    isAr ? 'حجز خدمة وموعد (UTC)' : 'Book Service & UTC Slot',
                    style: const TextStyle(
                        fontWeight: FontWeight.w800, fontSize: 15.5),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    value: selectedService.id,
                    decoration:
                        InputDecoration(labelText: isAr ? 'الخدمة' : 'Service'),
                    items: inf.services
                        .map((s) => DropdownMenuItem(
                              value: s.id,
                              child: Text(
                                '${isAr ? s.titleAr : s.titleEn} (${formatUsdMinor(s.priceMinorUsd)})',
                                overflow: TextOverflow.ellipsis,
                              ),
                            ))
                        .toList(),
                    onChanged: (v) => setState(() => _selectedServiceId = v),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    value: selectedSlot.id,
                    decoration:
                        InputDecoration(labelText: isAr ? 'الموعد' : 'Slot'),
                    items: inf.slots
                        .map((sl) => DropdownMenuItem(
                              value: sl.id,
                              child: Text('${sl.dateUtc} · ${sl.windowUtc}'),
                            ))
                        .toList(),
                    onChanged: (v) => setState(() => _selectedSlotId = v),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    value: _countryCode,
                    decoration: InputDecoration(
                        labelText: isAr ? 'الدولة المستهدفة' : 'Target Country'),
                    items: const [
                      DropdownMenuItem(value: 'SA', child: Text('SA · السعودية')),
                      DropdownMenuItem(value: 'AE', child: Text('AE · الإمارات')),
                      DropdownMenuItem(value: 'US', child: Text('US · USA')),
                    ],
                    onChanged: (v) {
                      if (v != null) setState(() => _countryCode = v);
                    },
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: _briefCtrl,
                    maxLines: 2,
                    decoration: InputDecoration(
                        labelText: isAr ? 'موجز الحملة' : 'Campaign Brief'),
                  ),
                  const SizedBox(height: 14),
                  SilverActionButton(
                    icon: Icons.event_available_rounded,
                    label: isAr ? 'إرسال طلب الحجز' : 'Submit Booking Request',
                    onPressed: () async {
                      await widget.store.createBooking(
                        influencer: inf,
                        service: selectedService,
                        slot: selectedSlot,
                        countryCode: _countryCode,
                        brief: _briefCtrl.text,
                      );
                      if (mounted) context.pop();
                    },
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
