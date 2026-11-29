// Tactile catalog: every component, live. Runs on Android, iOS and the web.
// On the web, `?embed=<slug>` shows one component alone; the docs site embeds it as the live preview.
import 'package:material_ui/material_ui.dart';
import 'package:tactile/tactile.dart';

import 'catalog.g.dart';
import 'demos.dart';

void main() => runApp(CatalogApp(embed: Uri.base.queryParameters['embed']));

class CatalogApp extends StatelessWidget {
  const CatalogApp({super.key, this.embed});

  /// When set, the app shows only this component's demo, with no chrome.
  final String? embed;

  ThemeData _theme(TactileColors colors, Brightness brightness) => ThemeData(
        brightness: brightness,
        colorScheme: ColorScheme.fromSeed(seedColor: colors.accent, brightness: brightness),
        scaffoldBackgroundColor: colors.surface,
        appBarTheme: AppBarTheme(backgroundColor: colors.surface, foregroundColor: colors.onSurface),
      );

  @override
  Widget build(BuildContext context) {
    final entry = embed == null ? null : catalogEntry(embed!);
    return MaterialApp(
      title: 'Tactile',
      debugShowCheckedModeBanner: false,
      theme: _theme(TactileColors.light, Brightness.light),
      darkTheme: _theme(TactileColors.dark, Brightness.dark),
      home: entry != null ? EmbedPage(entry: entry) : const HomePage(),
    );
  }
}

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final colors = TactileColors.of(context);
    final categories = {for (final e in catalog) e.category};
    return Scaffold(
      appBar: AppBar(title: const Text('Tactile')),
      body: ListView(
        padding: const EdgeInsets.symmetric(vertical: 8),
        children: [
          for (final category in categories) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 4),
              child: Text(
                category.toUpperCase(),
                style: TextStyle(fontSize: TactileTypeSize.caption, fontWeight: TactileTypeWeight.semibold, color: colors.onSurfaceMuted),
              ),
            ),
            for (final entry in catalog.where((e) => e.category == category))
              ListTile(
                title: Text(entry.name),
                subtitle: Text(entry.description, maxLines: 2, overflow: TextOverflow.ellipsis),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => DemoPage(entry: entry)),
                ),
              ),
          ],
        ],
      ),
    );
  }
}

class DemoPage extends StatelessWidget {
  const DemoPage({super.key, required this.entry});

  final CatalogEntry entry;

  @override
  Widget build(BuildContext context) {
    final colors = TactileColors.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(entry.name)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(entry.description, style: TextStyle(color: colors.onSurfaceMuted, height: 1.4)),
          const SizedBox(height: 28),
          demoFor(entry.slug, context),
        ],
      ),
    );
  }
}

class EmbedPage extends StatelessWidget {
  const EmbedPage({super.key, required this.entry});

  final CatalogEntry entry;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: demoFor(entry.slug, context),
          ),
        ),
      ),
    );
  }
}
