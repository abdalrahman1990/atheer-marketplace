import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../core/state/atheer_store.dart';
import '../../core/theme/atheer_theme.dart';

class SharedCommunicationTab extends StatefulWidget {
  final AtheerStore store;
  const SharedCommunicationTab({super.key, required this.store});

  @override
  State<SharedCommunicationTab> createState() => _SharedCommunicationTabState();
}

class _SharedCommunicationTabState extends State<SharedCommunicationTab> {
  final _msgCtrl = TextEditingController();

  @override
  void dispose() {
    _msgCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isAr = widget.store.isArabic;
    final roleKey = widget.store.role.apiValue;
    final roleNotifs = widget.store.notifications
        .where((n) => n.targetRole == roleKey)
        .toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
      children: [
        LiquidGlassCard(
          highlighted: true,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon3DBadge(
                    icon: Icons.notifications_active_rounded,
                    palette: Icon3DPalette.amber,
                    size: 42,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      isAr ? 'الإشعارات المباشرة' : 'Live Notifications',
                      style: const TextStyle(
                          fontWeight: FontWeight.w800, fontSize: 16),
                    ),
                  ),
                  if (roleNotifs.any((n) => !n.isRead))
                    SilverActionButton(
                      compact: true,
                      label: isAr ? 'تحديد الكل كمقروء' : 'Mark all read',
                      onPressed: () => widget.store.markAllRead(),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              if (roleNotifs.isEmpty)
                Text(isAr ? 'لا توجد إشعارات جديدة.' : 'No new notifications.')
              else
                ...roleNotifs.map((n) => Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(14),
                        color: n.isRead
                            ? Colors.transparent
                            : const Color(0xFF38BDF8).withAlpha(24),
                        border: Border.all(
                          color: n.isRead
                              ? Colors.grey.withAlpha(55)
                              : const Color(0xFF0284C7).withAlpha(110),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            isAr ? n.titleAr : n.titleEn,
                            style: const TextStyle(fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            isAr ? n.bodyAr : n.bodyEn,
                            style: const TextStyle(fontSize: 12.5),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            n.createdAtUtc,
                            style: const TextStyle(
                                fontSize: 11, color: Colors.grey),
                          ),
                        ],
                      ),
                    )),
            ],
          ),
        ),
        const SizedBox(height: 16),
        LiquidGlassCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon3DBadge(
                    icon: Icons.chat_bubble_rounded,
                    palette: Icon3DPalette.violet,
                    size: 42,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isAr ? 'المحادثة المحمية' : 'Protected Chat',
                          style: const TextStyle(
                              fontWeight: FontWeight.w800, fontSize: 16),
                        ),
                        Text(
                          widget.store.isThreadPaid
                              ? (isAr ? 'الضمان مدفوع' : 'Escrow active')
                              : (isAr
                                  ? 'إخفاء وسائل التواصل قبل الدفع'
                                  : 'Contacts masked before payment'),
                          style: const TextStyle(fontSize: 11.5),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              ...widget.store.messages.map((m) => Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(14),
                      color: m.senderType == 'company'
                          ? const Color(0xFF6366F1).withAlpha(24)
                          : const Color(0xFF10B981).withAlpha(24),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isAr ? m.senderNameAr : m.senderNameEn,
                          style: const TextStyle(
                              fontWeight: FontWeight.w700, fontSize: 12.5),
                        ),
                        const SizedBox(height: 4),
                        Text(m.rawBody),
                      ],
                    ),
                  )),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _msgCtrl,
                      decoration: InputDecoration(
                        hintText: isAr ? 'اكتب رسالة...' : 'Write a message...',
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  SilverActionButton(
                    compact: true,
                    icon: Icons.send_rounded,
                    label: isAr ? 'إرسال' : 'Send',
                    onPressed: () {
                      final txt = _msgCtrl.text;
                      _msgCtrl.clear();
                      widget.store.sendMessage(txt);
                    },
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class SharedSettingsTab extends StatefulWidget {
  final AtheerStore store;
  const SharedSettingsTab({super.key, required this.store});

  @override
  State<SharedSettingsTab> createState() => _SharedSettingsTabState();
}

class _SharedSettingsTabState extends State<SharedSettingsTab> {
  late final TextEditingController _apiCtrl;

  @override
  void initState() {
    super.initState();
    _apiCtrl = TextEditingController(text: widget.store.apiBaseUrl);
  }

  @override
  void dispose() {
    _apiCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isAr = widget.store.isArabic;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final user = widget.store.currentUser;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
      children: [
        LiquidGlassCard(
          highlighted: true,
          child: Row(
            children: [
              const Icon3DBadge(
                icon: Icons.person_rounded,
                palette: Icon3DPalette.sterling,
                size: 48,
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isAr ? (user?.nameAr ?? '') : (user?.nameEn ?? ''),
                      style: const TextStyle(
                          fontWeight: FontWeight.w800, fontSize: 15),
                    ),
                    const SizedBox(height: 4),
                    Text(user?.email ?? '',
                        style: const TextStyle(fontSize: 12)),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        LiquidGlassCard(
          child: Column(
            children: [
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon3DBadge(
                    icon: Icons.language_rounded,
                    palette: Icon3DPalette.ocean,
                    size: 40),
                title: Text(isAr ? 'اللغة' : 'Language'),
                subtitle: Text(isAr ? 'العربية (RTL)' : 'English (LTR)'),
                trailing: SilverActionButton(
                  compact: true,
                  label: isAr ? 'English' : 'العربية',
                  onPressed: widget.store.toggleLocale,
                ),
              ),
              const Divider(),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon3DBadge(
                    icon: Icons.contrast_rounded,
                    palette: Icon3DPalette.indigo,
                    size: 40),
                title: Text(isAr ? 'المظهر الزجاجي' : 'Glass Theme'),
                subtitle: Text(isDark
                    ? (isAr ? 'داكن فضي' : 'Dark Titanium Silver')
                    : (isAr ? 'فاتح فضي' : 'Light Sterling Silver')),
                trailing: SilverActionButton(
                  compact: true,
                  label: isDark
                      ? (isAr ? 'فاتح' : 'Light')
                      : (isAr ? 'داكن' : 'Dark'),
                  onPressed: widget.store.toggleTheme,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        LiquidGlassCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  const Icon3DBadge(
                      icon: Icons.dns_rounded,
                      palette: Icon3DPalette.emerald,
                      size: 40),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      isAr
                          ? 'رابط خادم FastAPI + MySQL'
                          : 'FastAPI + MySQL API Server URL',
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _apiCtrl,
                decoration: InputDecoration(
                  hintText: 'https://your-fastapi-server.com',
                ),
              ),
              const SizedBox(height: 10),
              SilverActionButton(
                label: isAr ? 'حفظ رابط الخادم' : 'Save API URL',
                icon: Icons.save_rounded,
                onPressed: () => widget.store.setApiBaseUrl(_apiCtrl.text),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        SilverActionButton(
          label: isAr ? 'تسجيل الخروج وتبديل الحساب' : 'Sign Out & Switch Account',
          icon: Icons.logout_rounded,
          onPressed: () {
            widget.store.signOut();
            context.go('/auth');
          },
        ),
      ],
    );
  }
}
