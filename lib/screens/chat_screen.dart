import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/devil_store.dart';
import '../services/devil_brain.dart';
import '../services/devil_call.dart';
import '../services/devil_tts.dart';
import 'package:shared_preferences/shared_preferences.dart';
class ChatScreen extends StatefulWidget { const ChatScreen({super.key}); @override State<ChatScreen> createState()=>_ChatScreenState(); }
class _ChatScreenState extends State<ChatScreen> {
  final _ctrl = TextEditingController(); final List<String> msgs = ['Boss, ami DEVIL. Ami app e na, tor phone er vitorei achi. Bol boss, ki korbo?']; bool busy=false; final tts=DevilTts();
  @override void initState(){ super.initState(); SharedPreferences.getInstance().then((p){ final s=p.getStringList('chatMsgs'); if(s!=null&&s.isNotEmpty&&mounted) setState(()=>msgs..clear()..addAll(s)); }); }
  Future<void> saveChat() async { final p=await SharedPreferences.getInstance(); await p.setStringList('chatMsgs', msgs.length>200?msgs.sublist(msgs.length-200):msgs); }
  String extractName(String t) {
    var n = t.toLowerCase();
    for (final w in ['whatsapp','whats app','call','koro','dao','lagao','kor','ke','k','e','phone','kotha','bolo','please','ekta','ta']) { n = n.replaceAll(RegExp('\\b$w\\b'), ' '); }
    n = n.replaceAll(RegExp(r'[^a-zA-Z\u0980-\u09E5 ]'), ' ').replaceAll(RegExp(r'\s+'), ' ').trim();
    return n;
  }
  Future<String?> tryCallCommand(String t) async {
    final lower = t.toLowerCase();
    final isCall = lower.contains('call') || lower.contains('phone') || lower.contains('lagao');
    final isWa = lower.contains('whatsapp') || lower.contains('whats app') || lower.contains('wa ');
    if (!isCall && !isWa) return null;
    if (lower.contains('kat') || lower.contains('reject') || lower.contains('kete')) return 'Boss, call kata / reject er jonno native code lagbe, STEP 5 e bosabo. Ekhon sudhu call lagano hocche.';
    final name = extractName(t);
    if (name.isEmpty) return 'Bujhlam na Boss, abar bolo - kar naam e call korbo?';
    final num = await DevilCall.findNumber(name);
    if (num == null) return 'Boss, $name naam e contact pelam na. Contact e naam ta check koro.';
    bool ok = false;
    if (isWa && isCall) { ok = await DevilCall.whatsappCall(num); return ok ? 'Hoise Boss, $name ke WhatsApp call lagacchi.' : 'Boss, WhatsApp call khola gelo na.'; }
    if (isWa) { ok = await DevilCall.whatsappChat(num); return ok ? 'Hoise Boss, $name er WhatsApp chat khule disi.' : 'Boss, WhatsApp khola gelo na.'; }
    ok = await DevilCall.normalCall(num);
    return ok ? 'Hoise Boss, $name ke call lagacchi.' : 'Boss, call lagano gelo na, permission dao.';
  }
  Future<void> send() async { final t=_ctrl.text.trim(); if(t.isEmpty||busy) return; _ctrl.clear(); setState(()=> msgs.add('YOU: $t')); setState(()=> busy=true); final s=context.read<DevilStore>(); String ans; final callAns = await tryCallCommand(t); if (callAns != null) { ans = callAns; } else { ans = await DevilBrain.reply(t, s.apiKey, s.selectedModel, s.memory, s.firstName, List.from(msgs)); } setState(()=> msgs.add('DEVIL: $ans')); await saveChat(); setState(()=> busy=false); try{await tts.speak(ans);}catch(_){} }
  @override Widget build(BuildContext context){ return Scaffold(appBar: AppBar(title: const Text('Chat with Devil')), body: Column(children:[Expanded(child: ListView.builder(itemCount: msgs.length, itemBuilder: (_,i)=> Padding(padding: const EdgeInsets.all(10), child: Text(msgs[i])))), if(busy) const Padding(padding: EdgeInsets.all(8), child: Text('Thinking...')), Row(children:[Expanded(child: TextField(controller: _ctrl, decoration: const InputDecoration(hintText: 'Bol boss...', border: OutlineInputBorder()))), IconButton(onPressed: send, icon: const Icon(Icons.send, color: Colors.red))])])); }
}
