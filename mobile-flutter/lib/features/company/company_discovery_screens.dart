import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../core/models/atheer_models.dart';
import '../../core/state/atheer_store.dart';

class CompanyDiscoveryScreen extends StatefulWidget {
  final AtheerStore store;
  const CompanyDiscoveryScreen({super.key, required this.store});

  @override
  State<CompanyDiscoveryScreen> createState() => _CompanyDiscoveryScreenState();
}

class _CompanyDiscoveryScreenState extends State<CompanyDiscoveryScreen> {
  String _query = '';
  String? _country;
  SocialPlatform? _platform;

  @override
  Widget build(BuildContext context) {
    final isAr = widget.store.isArabic;
    final results = widget.store.search(
      query: _query,
      countryCode: _country,
      platform: _platform,
    );

    return Scaffold(
      appBar: AppBar(
        title: Text(isAr ? 'أثير · اكتشاف المؤثرين' : 'Atheer · Discover'),
        actions: [
          IconButton(
            onPressed: widget.store.toggleLocale,
            icon: const Icon(Icons.language),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            onChanged: (v) => setState(() => _query = v),
            decoration: InputDecoration(
              prefixIcon: const Icon(Icons.search),
              hintText: isAr ? 'ابحث بالاسم أو المجال...' : 'Search creator or category...',
              border: const OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String?>(
                  value: _country,
                  decoration: InputDecoration(
                    labelText: isAr ? 'الدولة' : 'Country',
                    border: const OutlineInputBorder(),
                  ),
                  items: [
                    DropdownMenuItem(value: null, child: Text(isAr ? 'الكل' : 'All')),
                    const DropdownMenuItem(value: 'SA', child: Text('SA')),
                    const DropdownMenuItem(value: 'AE', child: Text('AE')),
                    const DropdownMenuItem(value: 'US', child: Text('US')),
                  ],
                  onChanged: (v) => setState(() => _country = v),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: DropdownButtonFormField<SocialPlatform?>(
                  value: _platform,
                  decoration: InputDecoration(
                    labelText: isAr ? 'المنصة' : 'Platform',
                    border: const OutlineInputBorder(),
                  ),
                  items: [
                    DropdownMenuItem(value: null, child: Text(isAr ? 'الكل' : 'All')),
                    ...SocialPlatform.values.map(
                      (p) => DropdownMenuItem(value: p, child: Text(p.name.toUpperCase())),
                    ),
                  ],
                  onChanged: (v) => setState(() => _platform = v),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          ...results.map((inf) => Card(
                margin: const EdgeInsets.only(bottom: 12),
                child: ListTile(
                  contentPadding: const EdgeInsets.all(16),
                  title: Text(
                    isAr ? inf.nameAr : inf.nameEn,
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  subtitle: Text(
                    '${inf.countryCode} · ${isAr ? inf.categoryAr : inf.categoryEn} · ${(inf.followersTotal / 1000).round()}K',
                  ),
                  trailing: IconButton(
                    icon: Icon(
                      widget.store.favoriteIds.contains(inf.id)
                          ? Icons.favorite
                          : Icons.favorite_border,
                    ),
                    onPressed: () => setState(() => widget.store.toggleFavorite(inf.id)),
                  ),
                  onTap: () => context.push('/company/influencer/${inf.id}'),
                ),
              )),
        ],
      ),
    );
  }
}

class CreatorPublicProfileScreen extends StatelessWidget {
  final AtheerStore store;
  final String influencerId;
  const CreatorPublicProfileScreen({
    super.key,
    required this.store,
    required this.influencerId,
  });

  @override
  Widget build(BuildContext context) {
    final isAr = store.isArabic;
    final inf = store.influencers.firstWhere(
      (i) => i.id == influencerId,
      orElse: () => store.influencers.first,
    );

    return Scaffold(
      appBar: AppBar(title: Text(isAr ? inf.nameAr : inf.nameEn)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            isAr
                ? 'الصور المعتمدة فقط (بدون منشورات أو فيديوهات)'
                : 'Approved Photos Only (No Posts or Video Feeds)',
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          ...inf.photos
              .where((p) => p.status == ModerationStatus.approved)
              .map((p) => Container(
                    height: 180,
                    margin: const EdgeInsets.only(bottom: 12),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: Colors.black12),
                    ),
                    child: Center(child: Text(p.imageUrl)),
                  )),
          const SizedBox(height: 12),
          Text(
            isAr ? 'الخدمات المتاحة' : 'Available Ad Services',
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          ...inf.services.map((s) => Card(
                child: ListTile(
                  title: Text(isAr ? s.titleAr : s.titleEn),
                  subtitle: Text('${s.platform.name.toUpperCase()} · ${s.retentionHours}h'),
                  trailing: Text('\$${(s.priceMinorUsd / 100).round()}'),
                ),
              )),
        ],
      ),
    );
  }
}
