import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
class WorkKajScreen extends StatefulWidget { const WorkKajScreen({super.key}); @override State<WorkKajScreen> createState()=>_WorkKajScreenState(); }
class _WorkKajScreenState extends State<WorkKajScreen> {
  Map<String, List<String>> data = {'Rubel':[], 'Baba':[], 'Maa':[]};
  final _ctrl = TextEditingController(); String _who='Rubel';
  @override void initState(){ super.initState(); _load(); }
  Future<void> _load() async { final p=await SharedPreferences.getInstance(); setState(()=> data={'Rubel':p.getStringList('devil_kaj_rubel')??[], 'Baba':p.getStringList('devil_kaj_baba')??[], 'Maa':p.getStringList('devil_kaj_maa')??[]}); }
  Future<void> _save() async { final p=await SharedPreferences.getInstance(); await p.setStringList('devil_kaj_rubel', data['Rubel']!); await p.setStringList('devil_kaj_baba', data['Baba']!); await p.setStringList('devil_kaj_maa', data['Maa']!); }
  Color _color(String w)=> w=='Rubel'?Colors.blue: w=='Baba'?Colors.amber:Colors.pink;
  Future<void> _pdf() async { final pdf=pw.Document(); pdf.addPage(pw.Page(build: (_)=> pw.Column(children: [pw.Text('Kaj ar Hisabe - December 2026', style: pw.TextStyle(fontSize: 22)), pw.SizedBox(height: 20), for(var e in data.entries) pw.Text('${e.key}: ${e.value.join(', ')}')]))); await Printing.layoutPdf(onLayout: (_) async => pdf.save()); }
  @override Widget build(BuildContext context){ return Scaffold(appBar: AppBar(title: const Text('Kaj Hisab - Work')), body: SingleChildScrollView(padding: const EdgeInsets.all(16), child: Column(children:[DropdownButton<String>(value:_who, items: const [DropdownMenuItem(value:'Rubel', child: Text('Rubel')), DropdownMenuItem(value:'Baba', child: Text('Baba')), DropdownMenuItem(value:'Maa', child: Text('Maa'))], onChanged:(v)=>setState(()=>_who=v!)), Row(children:[Expanded(child: TextField(controller:_ctrl, decoration: const InputDecoration(hintText: 'Kaj + Tika amount, ex: Cement 5000 Tika'))), IconButton(onPressed: (){ if(_ctrl.text.isNotEmpty){ setState(()=> data[_who]!.add(_ctrl.text)); _ctrl.clear(); _save(); }}, icon: const Icon(Icons.add))]), const SizedBox(height:16), for(var e in data.entries) Card(color: _color(e.key).withOpacity(0.2), child: ListTile(title: Text(e.key, style: TextStyle(color: _color(e.key), fontWeight: FontWeight.bold)), subtitle: Text(e.value.isEmpty?'No entry':e.value.join('\n')))), const SizedBox(height:16), ElevatedButton(onPressed:_pdf, child: const Text('Kaj ar Hisabe - December 2026 PDF Download'))]))); }
}
