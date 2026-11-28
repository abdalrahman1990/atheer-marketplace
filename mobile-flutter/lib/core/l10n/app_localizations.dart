import 'package:flutter/material.dart';

class AppLocalizations {
  static const supportedLocales = [
    Locale('ar'),
    Locale('en'),
  ];

  static bool isRtl(Locale locale) => locale.languageCode == 'ar';
}
