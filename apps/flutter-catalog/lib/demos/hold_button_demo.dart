import 'package:material_ui/material_ui.dart';
import 'package:tactile/tactile.dart';

class HoldButtonDemo extends StatefulWidget {
  const HoldButtonDemo({super.key});

  @override
  State<HoldButtonDemo> createState() => _HoldButtonDemoState();
}

class _HoldButtonDemoState extends State<HoldButtonDemo> {
  int _confirms = 0;

  @override
  Widget build(BuildContext context) {
    final colors = TactileColors.of(context);
    void confirmed() => setState(() => _confirms++);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        HoldButton(label: 'Hold to delete account', confirmedLabel: 'Deleted', onConfirm: confirmed),
        const SizedBox(height: 16),
        HoldButton(label: r'Hold to send $250', confirmedLabel: 'Sent', holdDurationMillis: 2000, onConfirm: confirmed),
        const SizedBox(height: 16),
        HoldButton(label: 'Unavailable', enabled: false, onConfirm: confirmed),
        const SizedBox(height: 20),
        Text(
          'Confirmed $_confirms ${_confirms == 1 ? 'time' : 'times'}',
          textAlign: TextAlign.center,
          style: TextStyle(color: colors.onSurfaceMuted),
        ),
      ],
    );
  }
}
