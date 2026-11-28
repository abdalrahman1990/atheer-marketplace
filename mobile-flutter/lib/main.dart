import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'core/l10n/app_localizations.dart';
import 'core/router/app_router.dart';
import 'core/state/atheer_store.dart';
import 'core/theme/atheer_theme.dart';

void main() {
  runApp(const AtheerApp());
}

class AtheerApp extends StatefulWidget {
  const AtheerApp({super.key});

  @override
  State<AtheerApp> createState() => _AtheerAppState();
}

class _AtheerAppState extends State<AtheerApp> {
  final AtheerStore _store = AtheerStore();
  late final _router = AppRouter.createRouter(_store);

  @override
  void dispose() {
    _store.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _store,
      builder: (context, _) {
        return MaterialApp.router(
          title: 'أثير — Atheer',
          debugShowCheckedModeBanner: false,
          locale: _store.locale,
          supportedLocales: AppLocalizations.supportedLocales,
          localizationsDelegates: const [
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          theme: AtheerTheme.lightTheme,
          darkTheme: AtheerTheme.darkTheme,
          themeMode: _store.themeMode,
          routerConfig: _router,
        );
      },
    );
  }
}
