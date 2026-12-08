import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/devil_store.dart';
import '../services/devil_brain.dart';
import '../services/devil_tts.dart';
import 'package:shared_preferences/shared_preferences.dart';
class ChatScreen extends StatefulWidget { const ChatScreen({super.key}); @override State<ChatScreen> createState()=>_ChatScreenState(); }
class _ChatScreenState extends State<ChatScreen> {
  final _ctrl = TextEditingController(); final List<String> msgs = ['Boss, ami DEVIL. Ami app e na, tor phone er vitorei achi. Bol boss, ki korbo?']; bool busy=false; final tts=DevilTts();
  @override void initState(){ super.initState(); SharedPreferences.getInstance().then((p){ final s=p.getStringList('chatMsgs'); if(s!=null&&s.isNotEmpty&&mounted) setState(()=>msgs..clear()..addAll(s)); }); }
  Future<void> saveChat() async { final p=await SharedPreferences.getInstance(); await p.setStringList('chatMsgs', msgs.length>200?msgs.sublist(msgs.length-200):msgs); }
  Future<void> send() async { final t=_ctrl.text.trim(); if(t.isEmpty||busy) return; _ctrl.clear(); setState(()=> msgs.add('YOU: $t')); setState(()=> busy=true); final s=context.read<DevilStore>(); final ans=await DevilBrain.reply(t, s.apiKey, s.selectedModel, s.memory, s.firstName); setState(()=> msgs.add('DEVIL: $ans')); await saveChat(); setState(()=> busy=false); try{await tts.speak(ans);}catch(_){} }
  @override Widget build(BuildContext context){ return Scaffold(appBar: AppBar(title: const Text('Chat with Devil')), body: Column(children:[Expanded(child: ListView.builder(itemCount: msgs.length, itemBuilder: (_,i)=> Padding(padding: const EdgeInsets.all(10), child: Text(msgs[i])))), if(busy) const Padding(padding: EdgeInsets.all(8), child: Text('Thinking...')), Row(children:[Expanded(child: TextField(controller: _ctrl, decoration: const InputDecoration(hintText: 'Bol boss...', border: OutlineInputBorder()))), IconButton(onPressed: send, icon: const Icon(Icons.send, color: Colors.red))])])); }
}
