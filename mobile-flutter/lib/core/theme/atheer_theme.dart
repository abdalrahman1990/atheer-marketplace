import 'package:flutter/material.dart';

class AtheerTheme {
  static const Color canvasLight = Color(0xFFFAF9F7);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color subtleLight = Color(0xFFF3F1ED);
  static const Color inkPrimary = Color(0xFF111318);
  static const Color inkSecondary = Color(0xFF525661);
  static const Color bronzeAccent = Color(0xFF9A7B4F);

  static const Color canvasDark = Color(0xFF0D0F12);
  static const Color surfaceDark = Color(0xFF15181E);
  static const Color inkLight = Color(0xFFF4F2EE);
  static const Color bronzeAccentDark = Color(0xFFC5A472);

  static ThemeData get lightTheme => ThemeData(
        useMaterial3: true,
        brightness: Brightness.light,
        scaffoldBackgroundColor: canvasLight,
        colorScheme: const ColorScheme.light(
          surface: surfaceLight,
          primary: inkPrimary,
          secondary: bronzeAccent,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: canvasLight,
          foregroundColor: inkPrimary,
          elevation: 0,
          centerTitle: true,
        ),
      );

  static ThemeData get darkTheme => ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: canvasDark,
        colorScheme: const ColorScheme.dark(
          surface: surfaceDark,
          primary: inkLight,
          secondary: bronzeAccentDark,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: canvasDark,
          foregroundColor: inkLight,
          elevation: 0,
          centerTitle: true,
        ),
      );
}
