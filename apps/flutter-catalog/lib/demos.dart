// Maps each component slug to its demo. Add an entry here when a component is added.
import 'package:material_ui/material_ui.dart';

import 'demos/hold_button_demo.dart';

final Map<String, WidgetBuilder> demos = {
  'hold-button': (_) => const HoldButtonDemo(),
};

Widget demoFor(String slug, BuildContext context) =>
    demos[slug]?.call(context) ?? Text('No demo for $slug yet.');
