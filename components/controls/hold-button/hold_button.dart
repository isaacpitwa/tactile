// Tactile · HoldButton 0.1.0 · Flutter
// Spec: components/controls/hold-button/component.yaml
import 'dart:async';

import 'package:flutter/physics.dart';
import 'package:flutter/widgets.dart';

import '../tokens.dart';

/// A button you press and hold to confirm. A fill sweeps across while the finger stays down; letting go
/// early springs the fill back, and reaching the end confirms with a haptic and a short pop.
///
/// Screen reader users skip the hold: activating the button confirms directly.
class HoldButton extends StatefulWidget {
  const HoldButton({
    super.key,
    required this.label,
    required this.onConfirm,
    this.confirmedLabel,
    this.holdDurationMillis = 1200,
    this.resetAfterMillis = 1000,
    this.enabled = true,
  });

  /// Text shown on the button while idle and holding.
  final String label;

  /// Called once when the hold completes, or when a screen reader user activates the button.
  final VoidCallback onConfirm;

  /// Text shown after confirming. Falls back to [label] when null.
  final String? confirmedLabel;

  /// How long the finger must stay down to confirm, in milliseconds.
  final int holdDurationMillis;

  /// How long the confirmed state stays before the button resets, in milliseconds. 0 keeps it confirmed.
  final int resetAfterMillis;

  /// When false the button is dimmed and ignores touches and accessibility actions.
  final bool enabled;

  @override
  State<HoldButton> createState() => _HoldButtonState();
}

class _HoldButtonState extends State<HoldButton> with TickerProviderStateMixin {
  // Unbounded so the springs can overshoot; the fill is clamped when drawn.
  late final AnimationController _progress = AnimationController.unbounded(vsync: this);
  late final AnimationController _scale = AnimationController.unbounded(vsync: this, value: 1);
  bool _confirmed = false;
  bool _holding = false;
  Timer? _reset;

  @override
  void dispose() {
    _reset?.cancel();
    _progress.dispose();
    _scale.dispose();
    super.dispose();
  }

  void _springTo(AnimationController controller, double target, TactileMotionRole role) {
    if (tactileReducedMotion(context)) {
      if (role.reduced == TactileReduced.instant || controller == _scale) {
        controller.value = target;
      } else {
        controller.animateTo(target,
            duration: const Duration(milliseconds: tactileReducedFadeMs), curve: Curves.easeOut);
      }
      return;
    }
    controller.animateWith(SpringSimulation(role.spring, controller.value, target, controller.velocity));
  }

  void _down(PointerDownEvent event) {
    if (!widget.enabled || _confirmed) return;
    _holding = true;
    tactileHaptic(TactileHaptic.tick);
    if (tactileReducedMotion(context)) {
      _scale.value = 0.97;
    } else {
      _springTo(_scale, 0.96, TactileRoles.press);
    }
    // The fill tracks time linearly, so the end of the hold is predictable.
    final remaining = ((1 - _progress.value.clamp(0.0, 1.0)) * widget.holdDurationMillis).round();
    _progress
        .animateTo(1, duration: Duration(milliseconds: remaining), curve: Curves.linear)
        .then((_) {
      if (_holding && mounted) _confirm();
    });
  }

  void _move(PointerMoveEvent event) {
    // Sliding off the button cancels the hold.
    if (!_holding) return;
    final box = context.findRenderObject() as RenderBox?;
    if (box != null && !box.size.contains(event.localPosition)) _cancel();
  }

  void _cancel() {
    if (!_holding || _confirmed) return;
    _holding = false;
    _progress.stop();
    _springTo(_progress, 0, TactileRoles.release);
    _springTo(_scale, 1, TactileRoles.release);
  }

  void _confirm() {
    if (_confirmed || !widget.enabled) return;
    _holding = false;
    tactileHaptic(TactileHaptic.success);
    setState(() => _confirmed = true);
    widget.onConfirm();
    _progress.value = 1;
    // The pop: a bouncy spring back to full size from the pressed scale.
    _springTo(_scale, 1, TactileRoles.success);
    if (widget.resetAfterMillis > 0) {
      _reset?.cancel();
      _reset = Timer(Duration(milliseconds: widget.resetAfterMillis), () {
        if (!mounted) return;
        setState(() => _confirmed = false);
        _springTo(_progress, 0, TactileRoles.exit);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = TactileColors.of(context);
    final direction = Directionality.of(context);
    final shownLabel = _confirmed ? (widget.confirmedLabel ?? widget.label) : widget.label;
    const padding = EdgeInsets.symmetric(horizontal: 20, vertical: 14);
    const style = TextStyle(fontSize: TactileTypeSize.body, fontWeight: TactileTypeWeight.semibold);
    final radius = BorderRadius.circular(TactileShape.radiusMd);

    return Semantics(
      button: true,
      enabled: widget.enabled,
      label: shownLabel,
      hint: 'Double tap to confirm.',
      value: _confirmed ? 'Confirmed' : null,
      onTap: widget.enabled ? _confirm : null,
      excludeSemantics: true,
      child: Listener(
        onPointerDown: _down,
        onPointerMove: _move,
        onPointerUp: (_) => _cancel(),
        onPointerCancel: (_) => _cancel(),
        child: AnimatedBuilder(
          animation: Listenable.merge([_progress, _scale]),
          builder: (context, _) {
            final fraction = _progress.value.clamp(0.0, 1.0);
            return Transform.scale(
              scale: _scale.value,
              child: Opacity(
                opacity: widget.enabled ? 1 : 0.45,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 52),
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: colors.surfaceRaised,
                      border: Border.all(color: colors.outline),
                      borderRadius: radius,
                    ),
                    child: ClipRRect(
                      borderRadius: radius,
                      child: Stack(
                        alignment: Alignment.center,
                        children: [
                          Positioned.fill(
                            child: FractionallySizedBox(
                              alignment: AlignmentDirectional.centerStart,
                              widthFactor: fraction,
                              child: ColoredBox(color: colors.accent),
                            ),
                          ),
                          Padding(
                            padding: padding,
                            child: Text(shownLabel, style: style.copyWith(color: colors.onSurface)),
                          ),
                          // The same label in the accent's text color, clipped to the fill, so the text stays
                          // readable as the fill passes.
                          Positioned.fill(
                            child: ClipRect(
                              clipper: _FillClipper(fraction, direction),
                              child: Center(
                                child: Padding(
                                  padding: padding,
                                  child: Text(shownLabel, style: style.copyWith(color: colors.onAccent)),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _FillClipper extends CustomClipper<Rect> {
  const _FillClipper(this.fraction, this.direction);

  final double fraction;
  final TextDirection direction;

  @override
  Rect getClip(Size size) {
    final width = size.width * fraction;
    final start = direction == TextDirection.rtl ? size.width - width : 0.0;
    return Rect.fromLTWH(start, 0, width, size.height);
  }

  @override
  bool shouldReclip(_FillClipper oldClipper) =>
      oldClipper.fraction != fraction || oldClipper.direction != direction;
}
