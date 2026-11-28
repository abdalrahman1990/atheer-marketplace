import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../core/models/atheer_models.dart';
import '../../core/state/atheer_store.dart';

class AuthScreen extends StatefulWidget {
  final AtheerStore store;
  const AuthScreen({super.key, required this.store});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _emailCtrl = TextEditingController(text: 'brand@atheer.app');
  AtheerRole _selectedRole = AtheerRole.companyOwner;

  @override
  void dispose() {
    _emailCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isAr = widget.store.isArabic;
    return Scaffold(
      appBar: AppBar(
        title: Text(isAr ? 'أثير · Atheer' : 'Atheer · أثير'),
        actions: [
          IconButton(
            onPressed: widget.store.toggleLocale,
            icon: const Icon(Icons.language),
            tooltip: isAr ? 'English' : 'العربية',
          ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(
              isAr
                  ? 'حجز مواعيد الإعلانات بضمان مالي'
                  : 'Verified Creator Ad Slot Marketplace',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: InputDecoration(
                labelText: isAr ? 'البريد الإلكتروني' : 'Email Address',
                border: const OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<AtheerRole>(
              value: _selectedRole,
              decoration: InputDecoration(
                labelText: isAr ? 'نوع الحساب' : 'Account Role',
                border: const OutlineInputBorder(),
              ),
              items: [
                DropdownMenuItem(
                  value: AtheerRole.companyOwner,
                  child: Text(isAr ? 'شركة · المالك' : 'Company · Owner'),
                ),
                DropdownMenuItem(
                  value: AtheerRole.companyCampaign,
                  child: Text(isAr ? 'شركة · مسؤول حملات' : 'Company · Campaign'),
                ),
                DropdownMenuItem(
                  value: AtheerRole.influencer,
                  child: Text(isAr ? 'مؤثر' : 'Creator'),
                ),
                DropdownMenuItem(
                  value: AtheerRole.talentManager,
                  child: Text(isAr ? 'مدير أعمال المؤثر' : 'Talent Manager'),
                ),
              ],
              onChanged: (val) {
                if (val != null) setState(() => _selectedRole = val);
              },
            ),
            const SizedBox(height: 20),
            SizedBox(
              height: 48,
              child: FilledButton(
                onPressed: () {
                  widget.store.signIn(_emailCtrl.text.trim(), _selectedRole);
                  if (_selectedRole == AtheerRole.influencer ||
                      _selectedRole == AtheerRole.talentManager) {
                    context.go('/influencer/profile');
                  } else {
                    context.go('/company/home');
                  }
                },
                child: Text(isAr ? 'دخول عبر البريد' : 'Continue with Email'),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 48,
              child: OutlinedButton(
                onPressed: () {
                  widget.store.signIn('apple-id@atheer.app', _selectedRole);
                  context.go('/company/home');
                },
                child: Text(isAr ? 'المتابعة عبر Apple' : 'Continue with Apple'),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 48,
              child: OutlinedButton(
                onPressed: () {
                  widget.store.signIn('google-oauth@atheer.app', _selectedRole);
                  context.go('/company/home');
                },
                child: Text(isAr ? 'المتابعة عبر Google' : 'Continue with Google'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
