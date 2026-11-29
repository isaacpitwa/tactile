import 'package:flutter_test/flutter_test.dart';
import 'package:tactile/tactile.dart';
import 'package:tactile_catalog/catalog.g.dart';
import 'package:tactile_catalog/demos.dart';
import 'package:tactile_catalog/main.dart';

void main() {
  test('every component in the registry has a demo', () {
    for (final entry in catalog) {
      expect(demos.containsKey(entry.slug), isTrue, reason: '${entry.slug} has no demo in lib/demos.dart');
    }
  });

  testWidgets('home lists components and opens a demo', (tester) async {
    await tester.pumpWidget(const CatalogApp());
    expect(find.text('HoldButton'), findsOneWidget);
    await tester.tap(find.text('HoldButton'));
    await tester.pumpAndSettle();
    expect(find.byType(HoldButton), findsNWidgets(3));
  });

  testWidgets('embed mode shows one component without chrome', (tester) async {
    await tester.pumpWidget(const CatalogApp(embed: 'hold-button'));
    expect(find.byType(HoldButton), findsNWidgets(3));
    expect(find.text('Tactile'), findsNothing);
  });
}
