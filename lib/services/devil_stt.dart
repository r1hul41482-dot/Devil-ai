class SpeechRecognitionResult {
  final String recognizedWords;
  final bool finalResult;
  SpeechRecognitionResult(this.recognizedWords, this.finalResult);
}

class DevilStt {
  bool _listening = false;
  bool get isListening => _listening;
  bool get isAvailable => true;

  Future<bool> initialize({
    Function(String)? onStatus,
    Function(dynamic)? onError,
    bool debugLogging = false,
  }) async => true;

  Future<bool> hasPermission() async => true;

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
    _listening = true;
    // Pore ekhane asol voice add korbo, ekhon build pass korano main
  }

  Future<void> stop() async { _listening = false; }
  Future<void> cancel() async { _listening = false; }
}
