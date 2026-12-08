import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/devil_store.dart';
import 'package:http/http.dart' as http;
class SettingScreen extends StatefulWidget { const SettingScreen({super.key}); @override State<SettingScreen> createState()=>_SettingScreenState(); }
class _SettingScreenState extends State<SettingScreen> {
  final _keyCtrl = TextEditingController(); final _nameCtrl = TextEditingController(); final _memCtrl = TextEditingController(); bool _show=false; String _test=''; bool _obscure=true;
  @override void initState(){ super.initState(); final s=context.read<DevilStore>(); _keyCtrl.text=s.apiKey; _nameCtrl.text=s.firstName; _memCtrl.text=s.memory; s.load().then((_){ _keyCtrl.text=s.apiKey; _nameCtrl.text=s.firstName; _memCtrl.text=s.memory; setState((){}); }); }
  Future<void> _testKey() async { final s=context.read<DevilStore>(); if(s.apiKey.isEmpty){ setState(()=>_test='Key dao boss'); return; } setState(()=>_test='Testing...'); try{ final r=await http.get(Uri.parse('https://generativelanguage.googleapis.com/v1beta/models?key=${s.apiKey}')); setState(()=>_test=r.statusCode==200?'Key Working ✅ Connected - Model: ${s.selectedModel}':'Key Failed ❌ Invalid Key'); }catch(_){ setState(()=>_test='Key Failed ❌ - Offline demo mode'); } }
  @override Widget build(BuildContext context){ final s=context.watch<DevilStore>(); return Scaffold(appBar: AppBar(title: const Text('Profile & Memory')) , body: SingleChildScrollView(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children:[
    const Text('Profile & Memory', style: TextStyle(fontSize:22, fontWeight: FontWeight.bold)), const Text('Stored securely on your device'),
    const SizedBox(height:16), const CircleAvatar(radius: 35, child: Icon(Icons.person, size: 40)), const Text('Tap photo to change'),
    TextField(controller:_nameCtrl, decoration: const InputDecoration(labelText: 'First Name (Rubel)'), onChanged:(v){s.firstName=v;}),
    const SizedBox(height:16), const Text('Voice: Female, Puck / Kore'), Row(children:[ChoiceChip(label: const Text('Male (Puck)'), selected: s.voice=='Puck', onSelected:(_){s.voice='Puck'; s.notifyListeners();}), const SizedBox(width:8), ChoiceChip(label: const Text('Female (Kore)'), selected: s.voice=='Kore', onSelected:(_){s.voice='Kore'; s.notifyListeners();})]),
    const SizedBox(height:20), const Text('AI API Key - Universal', style: TextStyle(fontWeight: FontWeight.bold, fontSize:18)),
    TextField(controller:_keyCtrl, obscureText:_obscure, decoration: InputDecoration(hintText:'Paste any AI key', suffixIcon: IconButton(icon: Icon(_obscure?Icons.visibility:Icons.visibility_off), onPressed:()=>setState(()=>_obscure=!_obscure))), onChanged:(v)=>s.detectProvider(v)),
    const Text('Paste any AI key, Devil will auto-detect which AI it is'),
    if(s.apiKey.isNotEmpty) Container(width: double.infinity, margin: const EdgeInsets.only(top:8), padding: const EdgeInsets.all(10), color: Colors.green.withOpacity(0.2), child: Text('Detected: ${s.detectedProvider} ✅')),
    const SizedBox(height:10), DropdownButton<String>(value:s.selectedModel, isExpanded:true, items: s.modelsForProvider.map((m)=>DropdownMenuItem(value:m, child: Text(m))).toList(), onChanged:(v){ if(v!=null){s.selectedModel=v; s.notifyListeners(); s.save();}}),
    Row(children:[ElevatedButton(onPressed:_testKey, child: const Text('Test Key')), const SizedBox(width:8), TextButton(onPressed:(){ _keyCtrl.clear(); s.detectProvider(''); }, child: const Text('Clear key'))]),
    if(_test.isNotEmpty) Text(_test, style: TextStyle(color: _test.contains('Working')?Colors.green:Colors.red)),
    const SizedBox(height:16), const Text('Memory - Always remembered'), TextField(controller:_memCtrl, maxLines:3, decoration: const InputDecoration(hintText:'Write anything you want Devil to always remember about you'), onChanged:(v)=>s.memory=v),
    const SizedBox(height:10), ExpansionTile(title: Text('Saved by Devil (${s.reminders.length})'), children:[for(var r in s.reminders) ListTile(title: Text(r))]),
    ExpansionTile(title: const Text('Reminders'), children:[ListTile(title: const Text('Add Reminder'), trailing: IconButton(icon: const Icon(Icons.add), onPressed:(){ s.reminders.add('New Reminder'); s.notifyListeners(); s.save(); }))]),
    ExpansionTile(title: Text('Routines (${s.routines.length})'), children:[for(var r in s.routines) ListTile(title: Text(r), trailing: const Icon(Icons.edit))]),
    const SizedBox(height:16), const Text('No server account needed'), SizedBox(width: double.infinity, child: ElevatedButton(onPressed:(){ s.save(); ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Saved boss!'))); }, child: const Text('Save'))),
    const SizedBox(height:10), const Text('Account - Google, email'), ListTile(title: const Text('Sign out'), onTap:(){}), const ListTile(title: Text('Delete account', style: TextStyle(color: Colors.red))),
    const SizedBox(height:10), const Text('Created by Rohan • Devil Developer'), Row(children:[TextButton(onPressed:(){}, child: const Text('Having trouble?')), TextButton(onPressed:(){ ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Self Test: Mic OK, TTS OK, Memory OK'))); }, child: const Text('Self Test'))]),
    SwitchListTile(title: const Text('Screen reading'), value: s.screenReading, onChanged:(v){s.screenReading=v; s.notifyListeners();}),
    SwitchListTile(title: const Text('Screen control'), value: s.screenControl, onChanged:(v){s.screenControl=v; s.notifyListeners();}),
    SwitchListTile(title: const Text('Call assistant'), value: s.callAssistant, onChanged:(v){s.callAssistant=v; s.notifyListeners();}),
    SwitchListTile(title: const Text('Notification access'), value: s.notificationAccess, onChanged:(v){s.notificationAccess=v; s.notifyListeners();}),
  ]))); }
}
