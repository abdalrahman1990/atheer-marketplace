import 'package:flutter/material.dart';
import '../../core/models/atheer_models.dart';
import '../../core/state/atheer_store.dart';

class InfluencerOnboardingScreen extends StatelessWidget {
  final AtheerStore store;
  const InfluencerOnboardingScreen({super.key, required this.store});

  @override
  Widget build(BuildContext context) {
    final isAr = store.isArabic;
    final inf = store.influencers.first;
    final isTalentManager = store.role == AtheerRole.talentManager;

    return Scaffold(
      appBar: AppBar(
        title: Text(isAr ? 'أثير · لوحة المؤثر' : 'Atheer · Creator Studio'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (isTalentManager)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Text(
                  isAr
                      ? 'وضع مدير الأعمال: الطلبات والتقويم والمحادثة متاحة، وتعديل حساب الصرف مقفل.'
                      : 'Talent Manager mode: Requests, calendar & chat enabled; Payout account locked.',
                ),
              ),
            ),
          ListTile(
            leading: const Icon(Icons.photo_library_outlined),
            title: Text(isAr ? 'ملفي وصوري المعتمدة' : 'My Profile & Approved Photos'),
            subtitle: Text('${inf.photos.length} ${isAr ? 'صور' : 'photos'}'),
          ),
          ListTile(
            leading: const Icon(Icons.link),
            title: Text(isAr ? 'ربط الحسابات' : 'Connected Social Accounts'),
            subtitle: Text('${inf.socialAccounts.length} ${isAr ? 'حساب موثق' : 'linked accounts'}'),
          ),
          ListTile(
            leading: const Icon(Icons.verified_user_outlined),
            title: Text(isAr ? 'توثيق الهوية ورخص الإعلان' : 'KYC & Country Ad Licenses'),
            subtitle: Text(isAr ? 'SA · AE معتمدة' : 'SA · AE Verified'),
          ),
          ListTile(
            leading: const Icon(Icons.design_services_outlined),
            title: Text(isAr ? 'الخدمات الإعلانية' : 'Ad Services'),
            subtitle: Text('${inf.services.length} ${isAr ? 'خدمات نشطة' : 'active services'}'),
          ),
          ListTile(
            leading: const Icon(Icons.calendar_today_outlined),
            title: Text(isAr ? 'التقويم وسعة المواعيد (UTC)' : 'UTC Capacity Calendar'),
            subtitle: Text('${inf.slots.length} ${isAr ? 'موعد مفتوح' : 'open slots'}'),
          ),
          if (!isTalentManager)
            ListTile(
              leading: const Icon(Icons.account_balance_outlined),
              title: Text(isAr ? 'حساب الصرف البنكي' : 'Bank Payout Account'),
              subtitle: Text(isAr ? 'محمي ومشفر' : 'Encrypted Beneficiary'),
            ),
        ],
      ),
    );
  }
}
