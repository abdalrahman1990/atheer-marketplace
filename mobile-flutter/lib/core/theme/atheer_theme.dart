import 'dart:ui';
import 'package:flutter/material.dart';

class AtheerTheme {
  static const Color canvasLight = Color(0xFFEEF2F6);
  static const Color surfaceLight = Color(0xFFF8FAFC);
  static const Color silverHighlight = Color(0xFFFFFFFF);
  static const Color silverMid = Color(0xFFE2E8F0);
  static const Color silverBezel = Color(0xFFCBD5E1);
  static const Color inkPrimary = Color(0xFF0F172A);
  static const Color inkSecondary = Color(0xFF475569);

  static const Color canvasDark = Color(0xFF090C12);
  static const Color surfaceDark = Color(0xFF131823);
  static const Color silverDarkTop = Color(0xFF283142);
  static const Color silverDarkBottom = Color(0xFF151A25);
  static const Color inkLight = Color(0xFFF8FAFC);
  static const Color inkMutedDark = Color(0xFF94A3B8);

  static const LinearGradient sterlingButtonGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [
      Color(0xFFFFFFFF),
      Color(0xFFE2E8F0),
      Color(0xFFC8D2DF),
    ],
  );

  static ThemeData get lightTheme => ThemeData(
        useMaterial3: true,
        brightness: Brightness.light,
        scaffoldBackgroundColor: canvasLight,
        colorScheme: const ColorScheme.light(
          surface: surfaceLight,
          primary: inkPrimary,
          secondary: Color(0xFF475569),
          outline: silverBezel,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.transparent,
          foregroundColor: inkPrimary,
          elevation: 0,
          scrolledUnderElevation: 0,
          centerTitle: false,
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white.withAlpha(185),
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: BorderSide(color: silverBezel.withAlpha(180)),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: BorderSide(color: silverBezel.withAlpha(180)),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: const BorderSide(color: inkPrimary, width: 1.5),
          ),
        ),
      );

  static ThemeData get darkTheme => ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: canvasDark,
        colorScheme: const ColorScheme.dark(
          surface: surfaceDark,
          primary: inkLight,
          secondary: Color(0xFF94A3B8),
          outline: Color(0xFF334155),
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.transparent,
          foregroundColor: inkLight,
          elevation: 0,
          scrolledUnderElevation: 0,
          centerTitle: false,
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: const Color(0xFF161C28).withAlpha(200),
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: BorderSide(color: Colors.white.withAlpha(45)),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: BorderSide(color: Colors.white.withAlpha(45)),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: const BorderSide(color: Color(0xFFE2E8F0), width: 1.5),
          ),
        ),
      );
}

/// Ambient prismatic caustic backdrop behind Liquid Silver Glass layers.
class LiquidBackground extends StatelessWidget {
  final Widget child;
  const LiquidBackground({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: isDark
              ? const [Color(0xFF070A10), Color(0xFF0E1420), Color(0xFF0B0E15)]
              : const [Color(0xFFF6F8FB), Color(0xFFE9EEF5), Color(0xFFDFE6F0)],
        ),
      ),
      child: Stack(
        children: [
          Positioned(
            top: -80,
            left: -50,
            child: _GlowOrb(
              size: 260,
              color: isDark
                  ? const Color(0xFF38BDF8).withAlpha(42)
                  : const Color(0xFF38BDF8).withAlpha(64),
            ),
          ),
          Positioned(
            top: 120,
            right: -70,
            child: _GlowOrb(
              size: 280,
              color: isDark
                  ? const Color(0xFF818CF8).withAlpha(40)
                  : const Color(0xFFA78BFA).withAlpha(56),
            ),
          ),
          Positioned(
            bottom: -90,
            left: 30,
            child: _GlowOrb(
              size: 250,
              color: isDark
                  ? const Color(0xFF10B981).withAlpha(32)
                  : const Color(0xFF34D399).withAlpha(44),
            ),
          ),
          child,
        ],
      ),
    );
  }
}

class _GlowOrb extends StatelessWidget {
  final double size;
  final Color color;
  const _GlowOrb({required this.size, required this.color});

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: RadialGradient(
            colors: [color, color.withAlpha(0)],
          ),
        ),
      ),
    );
  }
}

/// Frosted Liquid Sterling Silver Glass card with specular rim & blurred depth.
class LiquidGlassCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final EdgeInsetsGeometry? margin;
  final double radius;
  final VoidCallback? onTap;
  final bool highlighted;

  const LiquidGlassCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.margin,
    this.radius = 22,
    this.onTap,
    this.highlighted = false,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final box = ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
        child: Container(
          padding: padding,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(radius),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: isDark
                  ? [
                      (highlighted
                              ? const Color(0xFF283244)
                              : const Color(0xFF1B2230))
                          .withAlpha(205),
                      const Color(0xFF111622).withAlpha(185),
                    ]
                  : [
                      Colors.white.withAlpha(highlighted ? 235 : 205),
                      const Color(0xFFE8EEF5).withAlpha(highlighted ? 225 : 178),
                    ],
            ),
            border: Border.all(
              width: highlighted ? 1.5 : 1.1,
              color: isDark
                  ? Colors.white.withAlpha(highlighted ? 70 : 34)
                  : Colors.white.withAlpha(highlighted ? 245 : 210),
            ),
            boxShadow: [
              BoxShadow(
                color: isDark
                    ? Colors.black.withAlpha(90)
                    : const Color(0xFF64748B).withAlpha(32),
                blurRadius: 22,
                offset: const Offset(0, 10),
              ),
            ],
          ),
          child: child,
        ),
      ),
    );

    if (onTap == null) {
      return Container(margin: margin, child: box);
    }
    return Container(
      margin: margin,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(radius),
          onTap: onTap,
          child: box,
        ),
      ),
    );
  }
}

/// Sculpted Sterling Silver primary button with dark slate crisp ink for WCAG contrast.
class SilverActionButton extends StatelessWidget {
  final String label;
  final IconData? icon;
  final VoidCallback? onPressed;
  final bool compact;

  const SilverActionButton({
    super.key,
    required this.label,
    this.icon,
    this.onPressed,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null;
    return Opacity(
      opacity: enabled ? 1 : 0.45,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onPressed,
          borderRadius: BorderRadius.circular(14),
          child: Ink(
            padding: EdgeInsets.symmetric(
              horizontal: compact ? 14 : 18,
              vertical: compact ? 10 : 14,
            ),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              gradient: AtheerTheme.sterlingButtonGradient,
              border: Border.all(color: Colors.white.withAlpha(235), width: 1.2),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0F172A).withAlpha(36),
                  blurRadius: 14,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                if (icon != null) ...[
                  Icon(icon, size: compact ? 16 : 18, color: AtheerTheme.inkPrimary),
                  const SizedBox(width: 8),
                ],
                Flexible(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: AtheerTheme.inkPrimary,
                      fontWeight: FontWeight.w800,
                      fontSize: compact ? 12.5 : 14,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

enum Icon3DPalette {
  emerald,
  sunset,
  indigo,
  ocean,
  violet,
  amber,
  rose,
  sterling,
}

/// Colorful glossy 3D icon badge matching Atheer's web 3D icons.
class Icon3DBadge extends StatelessWidget {
  final IconData icon;
  final Icon3DPalette palette;
  final double size;

  const Icon3DBadge({
    super.key,
    required this.icon,
    required this.palette,
    this.size = 44,
  });

  List<Color> get _colors {
    switch (palette) {
      case Icon3DPalette.emerald:
        return const [Color(0xFF34D399), Color(0xFF059669)];
      case Icon3DPalette.sunset:
        return const [Color(0xFFFB7185), Color(0xFFF97316)];
      case Icon3DPalette.indigo:
        return const [Color(0xFF818CF8), Color(0xFF4F46E5)];
      case Icon3DPalette.ocean:
        return const [Color(0xFF38BDF8), Color(0xFF0284C7)];
      case Icon3DPalette.violet:
        return const [Color(0xFFC084FC), Color(0xFF7C3AED)];
      case Icon3DPalette.amber:
        return const [Color(0xFFFBBF24), Color(0xFFD97706)];
      case Icon3DPalette.rose:
        return const [Color(0xFFF472B6), Color(0xFFDB2777)];
      case Icon3DPalette.sterling:
        return const [Color(0xFFF8FAFC), Color(0xFF94A3B8)];
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _colors;
    final iconColor =
        palette == Icon3DPalette.sterling ? AtheerTheme.inkPrimary : Colors.white;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(size * 0.32),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: c,
        ),
        border: Border.all(color: Colors.white.withAlpha(185), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: c.last.withAlpha(110),
            blurRadius: 14,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Stack(
        alignment: Alignment.center,
        children: [
          Positioned(
            top: 3,
            left: 5,
            right: 5,
            height: size * 0.34,
            child: Container(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(size * 0.25),
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.white.withAlpha(140),
                    Colors.white.withAlpha(0),
                  ],
                ),
              ),
            ),
          ),
          Icon(icon, size: size * 0.52, color: iconColor),
        ],
      ),
    );
  }
}

class StatusGlassBadge extends StatelessWidget {
  final String label;
  final Color tint;

  const StatusGlassBadge({
    super.key,
    required this.label,
    required this.tint,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: tint.withAlpha(30),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: tint.withAlpha(105)),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: tint,
          fontSize: 11,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}
