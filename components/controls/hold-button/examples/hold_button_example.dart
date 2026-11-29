// Usage example. Becomes the Flutter snippet on the docs page.
import 'package:flutter/widgets.dart';

import '../controls/hold_button.dart';

class HoldButtonExample extends StatelessWidget {
  const HoldButtonExample({super.key, required this.onDelete});

  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      child: HoldButton(
        label: 'Hold to delete account',
        confirmedLabel: 'Deleted',
        onConfirm: onDelete,
      ),
    );
  }
}
