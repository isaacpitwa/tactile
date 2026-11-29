import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:tactile/tactile.dart';

Widget host(Widget child) => Directionality(
      textDirection: TextDirection.ltr,
      child: MediaQuery(data: const MediaQueryData(), child: Center(child: child)),
    );

void main() {
  testWidgets('confirms once after a full hold', (tester) async {
    var confirms = 0;
    await tester.pumpWidget(host(HoldButton(label: 'Hold to delete', confirmedLabel: 'Deleted', onConfirm: () => confirms++)));
    final gesture = await tester.startGesture(tester.getCenter(find.byType(HoldButton)));
    await tester.pump(); // first frame starts the ticker
    await tester.pump(const Duration(milliseconds: 1250));
    expect(confirms, 1);
    expect(find.text('Deleted'), findsWidgets);
    await gesture.up();
    await tester.pump(const Duration(milliseconds: 1100));
    await tester.pumpAndSettle();
    expect(find.text('Hold to delete'), findsWidgets);
    expect(confirms, 1);
  });

  testWidgets('releasing early does not confirm', (tester) async {
    var confirms = 0;
    await tester.pumpWidget(host(HoldButton(label: 'Hold', onConfirm: () => confirms++)));
    final gesture = await tester.startGesture(tester.getCenter(find.byType(HoldButton)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 600));
    await gesture.up();
    await tester.pumpAndSettle();
    expect(confirms, 0);
  });

  testWidgets('sliding off the button cancels the hold', (tester) async {
    var confirms = 0;
    await tester.pumpWidget(host(HoldButton(label: 'Hold', onConfirm: () => confirms++)));
    final gesture = await tester.startGesture(tester.getCenter(find.byType(HoldButton)));
    await tester.pump(const Duration(milliseconds: 300));
    await gesture.moveBy(const Offset(0, 400));
    await tester.pump(const Duration(milliseconds: 1200));
    await gesture.up();
    await tester.pumpAndSettle();
    expect(confirms, 0);
  });

  testWidgets('disabled button ignores holds', (tester) async {
    var confirms = 0;
    await tester.pumpWidget(host(HoldButton(label: 'Hold', enabled: false, onConfirm: () => confirms++)));
    final gesture = await tester.startGesture(tester.getCenter(find.byType(HoldButton)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1500));
    await gesture.up();
    await tester.pumpAndSettle();
    expect(confirms, 0);
  });

  testWidgets('screen readers confirm with a single activation', (tester) async {
    final handle = tester.ensureSemantics();
    var confirms = 0;
    await tester.pumpWidget(host(HoldButton(label: 'Hold to delete', onConfirm: () => confirms++)));
    final node = find.semantics.byLabel('Hold to delete');
    expect(
      tester.getSemantics(find.byType(HoldButton)),
      matchesSemantics(
        label: 'Hold to delete',
        hint: 'Double tap to confirm.',
        isButton: true,
        hasEnabledState: true,
        isEnabled: true,
        hasTapAction: true,
      ),
    );
    tester.semantics.tap(node);
    await tester.pump();
    expect(confirms, 1);
    await tester.pumpAndSettle(const Duration(milliseconds: 100), EnginePhase.sendSemanticsUpdate, const Duration(seconds: 5));
    handle.dispose();
  });

  testWidgets('reduced motion still confirms', (tester) async {
    var confirms = 0;
    await tester.pumpWidget(Directionality(
      textDirection: TextDirection.rtl,
      child: MediaQuery(
        data: const MediaQueryData(disableAnimations: true),
        child: Center(child: HoldButton(label: 'Hold', onConfirm: () => confirms++)),
      ),
    ));
    final gesture = await tester.startGesture(tester.getCenter(find.byType(HoldButton)));
    await tester.pump(); // first frame starts the ticker
    await tester.pump(const Duration(milliseconds: 1250));
    await gesture.up();
    await tester.pumpAndSettle();
    expect(confirms, 1);
  });

}
