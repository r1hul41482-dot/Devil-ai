import 'package:flutter/services.dart';
class DevilTts {
  static const _ch = MethodChannel('devil/tts');
  Future<void> speak(String text) async {
    try { await _ch.invokeMethod('speak', {'text': text}); } catch (_) {}
  }
  Future<void> stop() async {
    try { await _ch.invokeMethod('stop'); } catch (_) {}
  }
}
