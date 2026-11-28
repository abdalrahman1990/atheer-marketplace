import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../core/models/atheer_models.dart';
import '../../core/state/atheer_store.dart';
import '../../core/theme/atheer_theme.dart';

class AuthScreen extends StatefulWidget {
  final AtheerStore store;
  const AuthScreen({super.key, required this.store});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _emailCtrl = TextEditingController(text: 'ahmad@maisonlumiere.com');
  final _passCtrl = TextEditingController(text: 'AtheerDemo2026!');
  bool _showPasswordForm = false;

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  String _routeForRole(AtheerRole role) {
    switch (role) {
      case AtheerRole.companyOwner:
        return '/company';
      case AtheerRole.influencer:
        return '/creator';
      case AtheerRole.adminSuper:
        return '/admin';
    }
  }

  Future<void> _enterAccount(AtheerRole role) async {
    final ok = await widget.store.loginDemo(role);
    if (!mounted || !ok) return;
    context.go(_routeForRole(role));
  }

  Future<void> _submitPassword() async {
    final ok = await widget.store.loginPassword(
      _emailCtrl.text,
      _passCtrl.text,
    );
    if (!mounted || !ok) return;
    context.go(_routeForRole(widget.store.role));
  }

  @override
  Widget build(BuildContext context) {
    final isAr = widget.store.isArabic;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return LiquidBackground(
      child: Scaffold(
        backgroundColor: Colors.transparent,
        appBar: AppBar(
          title: Row(
            children: [
              const Icon3DBadge(
                icon: Icons.auto_awesome,
                palette: Icon3DPalette.sterling,
                size: 34,
              ),
              const SizedBox(width: 10),
              Text(
                isAr ? 'أثير · Atheer' : 'Atheer · أثير',
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
              ),
            ],
          ),
          actions: [
            IconButton(
              onPressed: widget.store.toggleTheme,
              icon: Icon(isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
              tooltip: isAr ? 'المظهر' : 'Theme',
            ),
            IconButton(
              onPressed: widget.store.toggleLocale,
              icon: const Icon(Icons.language),
              tooltip: isAr ? 'English' : 'العربية',
            ),
          ],
        ),
        body: SafeArea(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
            children: [
              LiquidGlassCard(
                highlighted: true,
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon3DBadge(
                          icon: Icons.verified_user_rounded,
                          palette: Icon3DPalette.emerald,
                          size: 46,
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                isAr ? 'تطبيق أثير الموحد' : 'Unified Atheer App',
                                style: const TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                isAr
                                    ? 'منصة حجز مواعيد إعلانات المؤثرين بضمان مالي'
                                    : 'Verified Creator Ad Slot Marketplace with Escrow',
                                style: TextStyle(
                                  fontSize: 13,
                                  color: isDark
                                      ? AtheerTheme.inkMutedDark
                                      : AtheerTheme.inkSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: Stack(
                        children: [
                          Image.asset(
                            'assets/images/brand_editorial_banner_1795665662567.jpg',
                            height: 120,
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
                                    Colors.black.withAlpha(170),
                                    Colors.transparent,
                                  ],
                                ),
                              ),
                            ),
                          ),
                          Positioned(
                            bottom: 10,
                            left: 12,
                            right: 12,
                            child: Text(
                              isAr
                                  ? '٣ حسابات متكاملة · فضة زجاجية سائلة'
                                  : '3 Unified Accounts · Liquid Silver Glass',
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w700,
                                fontSize: 12.5,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              if (widget.store.feedbackText != null) ...[
                LiquidGlassCard(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      Icon(
                        widget.store.feedbackIsError
                            ? Icons.error_outline
                            : Icons.info_outline,
                        color: widget.store.feedbackIsError
                            ? Colors.redAccent
                            : Colors.teal,
                      ),
                      const SizedBox(width: 10),
                      Expanded(child: Text(widget.store.feedbackText!)),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
              ],
              Text(
                isAr ? 'اختر الحساب للدخول الفوري' : 'Select Account to Continue',
                style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 10),
              _AccountSelectorCard(
                badge: '01',
                title: isAr ? 'حساب الشركة / العميل' : 'Company / Client Account',
                subtitle: isAr
                    ? 'اكتشاف المؤثرين، الحجز، الدفع بالضمان، واعتماد المسودات'
                    : 'Discover creators, book slots, pay escrow & approve drafts',
                email: 'ahmad@maisonlumiere.com',
                icon: Icons.business_center_rounded,
                palette: Icon3DPalette.indigo,
                isBusy: widget.store.isBusy,
                onTap: () => _enterAccount(AtheerRole.companyOwner),
              ),
              const SizedBox(height: 12),
              _AccountSelectorCard(
                badge: '02',
                title: isAr ? 'حساب المؤثر / صانع المحتوى' : 'Creator Account',
                subtitle: isAr
                    ? 'إدارة الطلبات، رفع المسودات والإثباتات، التقويم والأرباح'
                    : 'Manage requests, upload drafts & proof, slots & earnings',
                email: 'layan@atheer.app',
                icon: Icons.auto_awesome_mosaic_rounded,
                palette: Icon3DPalette.sunset,
                isBusy: widget.store.isBusy,
                onTap: () => _enterAccount(AtheerRole.influencer),
              ),
              const SizedBox(height: 12),
              _AccountSelectorCard(
                badge: '03',
                title: isAr ? 'لوحة الإدارة' : 'Admin Dashboard',
                subtitle: isAr
                    ? 'اعتماد الحسابات والصور، النزاعات، دفتر القيد والعمولات'
                    : 'Verify creators & photos, disputes, double-entry ledger & fees',
                email: 'super@atheer.app',
                icon: Icons.admin_panel_settings_rounded,
                palette: Icon3DPalette.emerald,
                isBusy: widget.store.isBusy,
                onTap: () => _enterAccount(AtheerRole.adminSuper),
              ),
              const SizedBox(height: 16),
              LiquidGlassCard(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    InkWell(
                      onTap: () =>
                          setState(() => _showPasswordForm = !_showPasswordForm),
                      child: Row(
                        children: [
                          const Icon3DBadge(
                            icon: Icons.lock_outline_rounded,
                            palette: Icon3DPalette.ocean,
                            size: 36,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              isAr
                                  ? 'تسجيل الدخول بالبريد وكلمة المرور'
                                  : 'Sign In with Email & Password',
                              style: const TextStyle(fontWeight: FontWeight.w700),
                            ),
                          ),
                          Icon(_showPasswordForm
                              ? Icons.expand_less
                              : Icons.expand_more),
                        ],
                      ),
                    ),
                    if (_showPasswordForm) ...[
                      const SizedBox(height: 14),
                      TextField(
                        controller: _emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        decoration: InputDecoration(
                          labelText: isAr ? 'البريد الإلكتروني' : 'Email',
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _passCtrl,
                        obscureText: true,
                        decoration: InputDecoration(
                          labelText: isAr ? 'كلمة المرور' : 'Password',
                        ),
                      ),
                      const SizedBox(height: 14),
                      SilverActionButton(
                        label: isAr ? 'دخول' : 'Sign In',
                        icon: Icons.login_rounded,
                        onPressed: widget.store.isBusy ? null : _submitPassword,
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AccountSelectorCard extends StatelessWidget {
  final String badge;
  final String title;
  final String subtitle;
  final String email;
  final IconData icon;
  final Icon3DPalette palette;
  final bool isBusy;
  final VoidCallback onTap;

  const _AccountSelectorCard({
    required this.badge,
    required this.title,
    required this.subtitle,
    required this.email,
    required this.icon,
    required this.palette,
    required this.isBusy,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return LiquidGlassCard(
      onTap: isBusy ? null : onTap,
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Icon3DBadge(icon: icon, palette: palette, size: 50),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    StatusGlassBadge(
                      label: badge,
                      tint: isDark ? const Color(0xFFCBD5E1) : const Color(0xFF334155),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        title,
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 15,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  subtitle,
                  style: TextStyle(
                    fontSize: 12.5,
                    color: isDark
                        ? AtheerTheme.inkMutedDark
                        : AtheerTheme.inkSecondary,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  email,
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: isDark ? Colors.white70 : Colors.black54,
                  ),
                ),
              ],
            ),
          ),
          const Icon(Icons.arrow_forward_ios_rounded, size: 16),
        ],
      ),
    );
  }
}
