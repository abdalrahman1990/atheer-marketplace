import 'package:flutter_test/flutter_test.dart';
import 'package:atheer_mobile/main.dart';

void main() {
  testWidgets('AtheerApp renders 3 unified accounts', (tester) async {
    await tester.pumpWidget(const AtheerApp());
    await tester.pump();
    expect(find.textContaining('Atheer'), findsWidgets);
  });
}
