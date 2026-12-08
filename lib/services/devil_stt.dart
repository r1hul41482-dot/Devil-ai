class DevilStt {
  bool _listening = false;
  bool get isListening => _listening;
  Future<bool> initialize({Function(String)? onResult, Function(String)? onError}) async {
    return true;
  }
  Future<void> listen({Function(String)? onResult}) async {
    _listening = true;
  }
  Future<void> stop() async { _listening = false; }
}
