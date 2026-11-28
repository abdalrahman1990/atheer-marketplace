import 'package:flutter/material.dart';
import '../../core/models/atheer_models.dart';
import '../../core/state/atheer_store.dart';
import '../../core/theme/atheer_theme.dart';
import '../shared/shared_workspace_screens.dart';

class InfluencerOnboardingScreen extends StatefulWidget {
  final AtheerStore store;
  const InfluencerOnboardingScreen({super.key, required this.store});

  @override
  State<InfluencerOnboardingScreen> createState() =>
      _InfluencerOnboardingScreenState();
}

class _InfluencerOnboardingScreenState
    extends State<InfluencerOnboardingScreen> {
  int _tabIndex = 0;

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
                icon: Icons.auto_awesome_mosaic_rounded,
                palette: Icon3DPalette.sunset,
                size: 34,
              ),
              const SizedBox(width: 10),
              Text(
                isAr ? 'أثير · استوديو المؤثر' : 'Atheer · Creator Studio',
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
                      const Icon(Icons.check_circle_outline, color: Colors.teal),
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
                  _buildOverviewTab(isAr),
                  _buildRequestsTab(context, isAr),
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
              icon: const Icon(Icons.insights_outlined),
              selectedIcon: const Icon(Icons.insights),
              label: isAr ? 'الأرباح' : 'Earnings',
            ),
            NavigationDestination(
              icon: const Icon(Icons.inbox_outlined),
              selectedIcon: const Icon(Icons.inbox),
              label: isAr ? 'الطلبات' : 'Requests',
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

  Widget _buildOverviewTab(bool isAr) {
    final inf = widget.store.influencers.first;
    final creatorBookings = widget.store.bookings
        .where((b) => b.influencerId == inf.id)
        .toList();
    final escrowTotal = creatorBookings.fold<int>(
        0, (sum, b) => sum + b.creatorNetMinor);

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      children: [
        LiquidGlassCard(
          highlighted: true,
          child: Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(18),
                child: Image.asset(
                  inf.portraitAsset,
                  width: 72,
                  height: 72,
                  fit: BoxFit.cover,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isAr ? inf.nameAr : inf.nameEn,
                      style: const TextStyle(
                          fontWeight: FontWeight.w900, fontSize: 17),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${isAr ? inf.categoryAr : inf.categoryEn} · ${inf.licenseNumber ?? ''}',
                      style: const TextStyle(fontSize: 12.5),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: LiquidGlassCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon3DBadge(
                        icon: Icons.account_balance_wallet_rounded,
                        palette: Icon3DPalette.emerald,
                        size: 38),
                    const SizedBox(height: 10),
                    Text(isAr ? 'الضمان النشط' : 'Active Escrow',
                        style: const TextStyle(fontSize: 12)),
                    const SizedBox(height: 4),
                    Text(
                      formatUsdMinor(escrowTotal),
                      style: const TextStyle(
                          fontWeight: FontWeight.w900, fontSize: 20),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: LiquidGlassCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon3DBadge(
                        icon: Icons.calendar_month_rounded,
                        palette: Icon3DPalette.ocean,
                        size: 38),
                    const SizedBox(height: 10),
                    Text(isAr ? 'المواعيد المتاحة' : 'Open Slots',
                        style: const TextStyle(fontSize: 12)),
                    const SizedBox(height: 4),
                    Text(
                      '${inf.slots.where((s) => s.hasAvailability).length}',
                      style: const TextStyle(
                          fontWeight: FontWeight.w900, fontSize: 20),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        LiquidGlassCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                isAr ? 'الخدمات الإعلانية المعتمدة' : 'Active Ad Services',
                style: const TextStyle(
                    fontWeight: FontWeight.w800, fontSize: 15),
              ),
              const SizedBox(height: 10),
              ...inf.services.map((s) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Row(
                      children: [
                        const Icon3DBadge(
                            icon: Icons.campaign_rounded,
                            palette: Icon3DPalette.violet,
                            size: 36),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(isAr ? s.titleAr : s.titleEn,
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w700)),
                              Text(
                                '${s.platform.name.toUpperCase()} · ${s.retentionHours}h',
                                style: const TextStyle(fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                        Text(
                          formatUsdMinor(s.priceMinorUsd),
                          style: const TextStyle(fontWeight: FontWeight.w900),
                        ),
                      ],
                    ),
                  )),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildRequestsTab(BuildContext context, bool isAr) {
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
                          tint: const Color(0xFF4F46E5)),
                      const Spacer(),
                      StatusGlassBadge(
                          label: b.status.toUpperCase(),
                          tint: const Color(0xFF059669)),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '${b.companyName} · ${isAr ? b.serviceTitleAr : b.serviceTitleEn}',
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 4),
                  Text('${b.slotDateUtc} · ${formatUsdMinor(b.creatorNetMinor)} net'),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      if (b.status == 'requested') ...[
                        SilverActionButton(
                          compact: true,
                          icon: Icons.check_rounded,
                          label: isAr ? 'قبول' : 'Accept',
                          onPressed: () =>
                              widget.store.respondBooking(b.id, 'accept'),
                        ),
                        SilverActionButton(
                          compact: true,
                          icon: Icons.close_rounded,
                          label: isAr ? 'رفض' : 'Decline',
                          onPressed: () =>
                              widget.store.respondBooking(b.id, 'decline'),
                        ),
                      ],
                      if (b.status == 'confirmed' ||
                          b.status == 'revision_requested')
                        SilverActionButton(
                          compact: true,
                          icon: Icons.upload_file_rounded,
                          label: isAr ? 'رفع المسودة' : 'Submit Draft',
                          onPressed: () => widget.store.submitDeliverable(
                            b.id,
                            'draft',
                            isAr
                                ? 'مسودة إعلانية محدثة مع الإفصاح #إعلان'
                                : 'Updated ad draft with #ad disclosure',
                          ),
                        ),
                      if (b.status == 'approved')
                        SilverActionButton(
                          compact: true,
                          icon: Icons.link_rounded,
                          label: isAr ? 'رفع رابط النشر' : 'Submit Proof URL',
                          onPressed: () => widget.store.submitDeliverable(
                            b.id,
                            'proof',
                            'https://social.example/layan/${b.bookingNumber}',
                          ),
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
