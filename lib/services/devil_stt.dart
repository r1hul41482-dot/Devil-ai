import 'package:speech_to_text/speech_to_text.dart' as stt;
import 'package:permission_handler/permission_handler.dart';

class SpeechRecognitionResult {
  final String recognizedWords;
  final bool finalResult;
  SpeechRecognitionResult(this.recognizedWords, this.finalResult);
}

class DevilStt {
  final stt.SpeechToText _speech = stt.SpeechToText();
  bool _listening = false;
  bool get isListening => _listening;
  bool get isAvailable => _speech.isAvailable;

  Future<bool> initialize({
    Function(String)? onStatus,
    Function(dynamic)? onError,
    bool debugLogging = false,
  }) async {
    final mic = await Permission.microphone.request();
    if (!mic.isGranted) { onStatus?.call('MIC PERMISSION DENIED'); return false; }
    final ok = await _speech.initialize(
      onStatus: (s) { onStatus?.call(s); if (s == 'done' || s == 'notListening') _listening = false; },
      onError: (e) { onError?.call(e); _listening = false; },
      debugLogging: debugLogging,
    );
    return ok;
  }

  Future<bool> hasPermission() async {
    return await Permission.microphone.isGranted;
  }

  Future<void> listen({
    Function(SpeechRecognitionResult)? onResult,
    Duration? listenFor,
    Duration? pauseFor,
    String? localeId,
    bool partialResults = true,
    dynamic listenMode,
    Function(double)? onSoundLevelChange,
    bool cancelOnError = false,
  }) async {
    if (!_speech.isAvailable) { final ok = await initialize(); if (!ok) return; }
    _listening = true;
    await _speech.listen(
      onResult: (r) {
        onResult?.call(SpeechRecognitionResult(r.recognizedWords, r.finalResult));
        if (r.finalResult) _listening = false;
      },
      listenFor: listenFor ?? const Duration(seconds: 30),
      pauseFor: pauseFor ?? const Duration(seconds: 3),
      partialResults: partialResults,
      localeId: localeId ?? 'bn-BD',
      cancelOnError: cancelOnError,
      listenMode: stt.ListenMode.confirmation,
    );
  }

  Future<void> stop() async { _listening = false; await _speech.stop(); }
  Future<void> cancel() async { _listening = false; await _speech.cancel(); }
}
