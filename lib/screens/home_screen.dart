import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/devil_store.dart';
import '../services/devil_brain.dart';
import '../services/devil_tts.dart';
import '../services/devil_stt.dart';

class HomeScreen extends StatefulWidget { const HomeScreen({super.key}); @override State<HomeScreen> createState() => _HomeScreenState(); }
class _HomeScreenState extends State<HomeScreen> with SingleTickerProviderStateMixin {
  String status = 'Tap the mic to start';
  String lastText = '';
  bool listening = false;
  final stt = DevilStt();
  final tts = DevilTts();
  late AnimationController _c;
  @override void initState(){ super.initState(); _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 800))..repeat(reverse: true); }
  @override void dispose(){ _c.dispose(); super.dispose(); }

  Future<void> toggleMic() async {
    if (listening) { await stt.stop(); setState(()=> listening=false); return; }
    try {
      bool avail = await stt.initialize();
      if (!avail) { setState((){status='Mic not available; type below';}); return; }
      setState((){listening=true; status='SUNTECI BOSS...';});
      stt.listen(onResult: (r) {
        lastText = r.recognizedWords;
        if (r.finalResult) { _autoSend(lastText); }
      });
      // 1.5 sec silence fallback via listen pause handled by stt
    } catch(_){ setState(()=> status='MIC ON KORO'); }
  }

  Future<void> _autoSend(String text) async {
    if (text.trim().isEmpty) return;
    setState((){listening=false; status='Thinking...';});
    final store = context.read<DevilStore>();
    final ans = await DevilBrain.reply(text, store.apiKey, store.selectedModel, store.memory, store.firstName, []);
    setState((){status='Speaking...'; lastText='$text\n\nDEVIL: $ans';});
    try { await tts.speak(ans); } catch(_){}
    await Future.delayed(const Duration(milliseconds: 800));
    if (!mounted) return;
    setState(()=> status='Tap the mic to start');
    if (store.autoConversation) { toggleMic(); }
  }

  @override Widget build(BuildContext context) {
    final store = context.watch<DevilStore>();
    return Scaffold(
      appBar: AppBar(title: const Text('DEVIL CORE - ONLINE'), backgroundColor: Colors.black, actions: [CircleAvatar(child: Text(store.firstName.isNotEmpty?store.firstName[0]:'R')), IconButton(onPressed: ()=> ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Settings in SETTING tab'))), icon: const Icon(Icons.more_vert))]),
      body: Container(decoration: const BoxDecoration(gradient: LinearGradient(colors: [Colors.black, Color(0xFF1A0000)], begin: Alignment.topCenter, end: Alignment.bottomCenter)), padding: const EdgeInsets.all(20), child: Column(children: [
        Container(padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: Colors.white10, borderRadius: BorderRadius.circular(16)), child: const Text('DEVIL PROTOCOL - Small: Torch, Music | Medium: Ask Once | Big: Need Boss Voice + Face')),
        const SizedBox(height: 20),
        AnimatedBuilder(animation: _c, builder: (_,__)=> Container(width: 180+_c.value*20, height: 180+_c.value*20, decoration: BoxDecoration(shape: BoxShape.circle, gradient: const RadialGradient(colors: [Colors.redAccent, Colors.black]), boxShadow: [BoxShadow(color: Colors.red.withOpacity(0.7), blurRadius: 40)]), child: const Center(child: Text('DEVIL', style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold))))),
        const SizedBox(height: 20),
        Text(status, style: const TextStyle(fontSize: 16)),
        if (lastText.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 12), child: Text(lastText, textAlign: TextAlign.center)),
        const Spacer(),
        Row(mainAxisAlignment: MainAxisAlignment.center, children: [const Text('Auto Conversation: '), Switch(value: store.autoConversation, onChanged: (v){ store.autoConversation=v; store.notifyListeners(); })]),
        GestureDetector(onTap: toggleMic, child: Container(width: 90, height: 90, decoration: BoxDecoration(shape: BoxShape.circle, color: listening ? Colors.red : Colors.blueGrey, boxShadow: [BoxShadow(color: (listening ? Colors.red : Colors.blueGrey).withOpacity(0.8), blurRadius: 30)]), child: Icon(listening?Icons.stop:Icons.mic, size: 40, color: Colors.white))),
        const SizedBox(height: 8), const Text('BOL BOSS', style: TextStyle(fontWeight: FontWeight.bold, letterSpacing: 2)),
        const SizedBox(height: 10),
      ])),
    );
  }
}
