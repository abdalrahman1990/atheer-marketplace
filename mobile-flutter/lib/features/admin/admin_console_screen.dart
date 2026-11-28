import 'package:flutter/material.dart';
import '../../core/models/atheer_models.dart';
import '../../core/state/atheer_store.dart';
import '../../core/theme/atheer_theme.dart';
import '../shared/shared_workspace_screens.dart';

class AdminConsoleScreen extends StatefulWidget {
  final AtheerStore store;
  const AdminConsoleScreen({super.key, required this.store});

  @override
  State<AdminConsoleScreen> createState() => _AdminConsoleScreenState();
}

class _AdminConsoleScreenState extends State<AdminConsoleScreen> {
  int _tabIndex = 0;

  @override
  Widget build(BuildContext context) {
    final isAr = widget.store.isArabic;

    return LiquidBackground(
      child: Scaffold(
        backgroundColor: Colors.transparent,
        appBar: AppBar(
          title: Row(
            children: [
              const Icon3DBadge(
                icon: Icons.admin_panel_settings_rounded,
                palette: Icon3DPalette.emerald,
                size: 34,
              ),
              const SizedBox(width: 10),
              Text(
                isAr ? 'أثير · لوحة الإدارة' : 'Atheer · Admin Dashboard',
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
                  _buildApprovalsTab(isAr),
                  _buildDisputesTab(isAr),
                  _buildLedgerTab(isAr),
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
              icon: const Icon(Icons.verified_outlined),
              selectedIcon: const Icon(Icons.verified),
              label: isAr ? 'الاعتماد' : 'Approvals',
            ),
            NavigationDestination(
              icon: const Icon(Icons.gavel_outlined),
              selectedIcon: const Icon(Icons.gavel),
              label: isAr ? 'النزاعات' : 'Disputes',
            ),
            NavigationDestination(
              icon: const Icon(Icons.account_balance_outlined),
              selectedIcon: const Icon(Icons.account_balance),
              label: isAr ? 'الدفتر' : 'Ledger',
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

  Widget _buildApprovalsTab(bool isAr) {
    final infs = widget.store.influencers;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      children: [
        ...infs.map((inf) => LiquidGlassCard(
              margin: const EdgeInsets.only(bottom: 12),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(14),
                    child: Image.asset(
                      inf.portraitAsset,
                      width: 62,
                      height: 62,
                      fit: BoxFit.cover,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(isAr ? inf.nameAr : inf.nameEn,
                            style:
                                const TextStyle(fontWeight: FontWeight.w800)),
                        const SizedBox(height: 4),
                        StatusGlassBadge(
                          label: inf.profileStatus.name.toUpperCase(),
                          tint: inf.profileStatus == ModerationStatus.approved
                              ? const Color(0xFF059669)
                              : const Color(0xFFD97706),
                        ),
                      ],
                    ),
                  ),
                  if (inf.profileStatus != ModerationStatus.approved)
                    SilverActionButton(
                      compact: true,
                      icon: Icons.check_rounded,
                      label: isAr ? 'اعتماد' : 'Approve',
                      onPressed: () => widget.store.approveCreator(inf.id),
                    ),
                ],
              ),
            )),
      ],
    );
  }

  Widget _buildDisputesTab(bool isAr) {
    final disputes = widget.store.disputes;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      children: [
        ...disputes.map((d) => LiquidGlassCard(
              margin: const EdgeInsets.only(bottom: 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      StatusGlassBadge(
                        label: d.bookingNumber,
                        tint: Colors.redAccent,
                      ),
                      const Spacer(),
                      Text(
                        formatUsdMinor(d.amountFrozenMinor),
                        style: const TextStyle(
                            fontWeight: FontWeight.w900, fontSize: 15),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '${d.companyName} vs ${isAr ? d.influencerNameAr : d.influencerNameEn}',
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 4),
                  Text(isAr ? d.reasonAr : d.reasonEn,
                      style: const TextStyle(fontSize: 12.5)),
                  const SizedBox(height: 10),
                  if (d.payoutExecutedByFinance == null)
                    SilverActionButton(
                      compact: true,
                      icon: Icons.payments_rounded,
                      label: isAr
                          ? 'تنفيذ التسوية المالية'
                          : 'Execute Dispute Payout',
                      onPressed: () => widget.store.executeDisputePayout(d.id),
                    )
                  else
                    StatusGlassBadge(
                      label: isAr
                          ? 'تم الصرف: ${d.payoutExecutedByFinance}'
                          : 'Executed: ${d.payoutExecutedByFinance}',
                      tint: const Color(0xFF059669),
                    ),
                ],
              ),
            )),
      ],
    );
  }

  Widget _buildLedgerTab(bool isAr) {
    final rows = widget.store.ledger;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      children: [
        ...rows.map((l) => LiquidGlassCard(
              margin: const EdgeInsets.only(bottom: 10),
              child: Row(
                children: [
                  Icon3DBadge(
                    icon: l.direction == 'debit'
                        ? Icons.arrow_upward_rounded
                        : Icons.arrow_downward_rounded,
                    palette: l.direction == 'debit'
                        ? Icon3DPalette.ocean
                        : Icon3DPalette.emerald,
                    size: 38,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(l.accountCode,
                            style: const TextStyle(
                                fontWeight: FontWeight.w800, fontSize: 13)),
                        Text(
                          isAr ? l.descriptionAr : l.descriptionEn,
                          style: const TextStyle(fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        formatUsdMinor(l.amountMinor),
                        style: const TextStyle(fontWeight: FontWeight.w900),
                      ),
                      Text(
                        l.direction.toUpperCase(),
                        style: const TextStyle(fontSize: 11),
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
