import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../features/company/company_discovery_screens.dart';
import '../../features/influencer/influencer_onboarding_screens.dart';
import '../../features/shared/auth_role_screens.dart';
import '../state/atheer_store.dart';

class AppRouter {
  static GoRouter createRouter(AtheerStore store) {
    return GoRouter(
      initialLocation: '/auth',
      routes: [
        GoRoute(
          path: '/auth',
          builder: (_, __) => AuthScreen(store: store),
        ),
        GoRoute(
          path: '/company/home',
          builder: (_, __) => CompanyDiscoveryScreen(store: store),
        ),
        GoRoute(
          path: '/company/influencer/:id',
          builder: (_, state) => CreatorPublicProfileScreen(
            store: store,
            influencerId: state.pathParameters['id'] ?? 'inf-1',
          ),
        ),
        GoRoute(
          path: '/influencer/profile',
          builder: (_, __) => InfluencerOnboardingScreen(store: store),
        ),
      ],
    );
  }
}
