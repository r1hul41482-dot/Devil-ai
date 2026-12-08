import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class DevilStore extends ChangeNotifier {
  String firstName = 'Rubel';
  String lastName = '';
  String memory = '';
  String apiKey = '';
  String detectedProvider = 'None';
  String selectedModel = 'gemini-3.8-flash';
  String voice = 'Kore';
  bool autoConversation = true;
  bool autoSwitchModel = true;
  bool heyDevil = true;
  bool bubble = true;
  bool screenReading = true;
  bool screenControl = true;
  bool callAssistant = true;
  bool notificationAccess = true;
  List<String> reminders = [];
  List<String> routines = ['Gym'];

  List<String> get modelsForProvider {
    if (detectedProvider == 'OpenAI') return ['gpt-4o','gpt-4o-mini','gpt-4-turbo','gpt-3.5-turbo'];
    if (detectedProvider == 'Claude') return ['claude-3.5-sonnet','claude-3-opus','claude-3-haiku'];
    if (detectedProvider == 'Groq') return ['llama-3.3-70b-versatile','mixtral-8x7b'];
    if (detectedProvider == 'DeepSeek') return ['deepseek-chat','deepseek-reasoner'];
    if (detectedProvider == 'Mistral') return ['mistral-large','mistral-medium'];
    return ['gemini-3.8-flash','gemini-3.5-flash-lite','gemini-3.6-flash','gemini-2.5-flash-lite'];
  }

  void detectProvider(String key) {
    apiKey = key.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '');
    if (apiKey.startsWith('AIza') || apiKey.startsWith('AQ.')) detectedProvider = 'Gemini';
    else if (apiKey.startsWith('sk-proj-') || (apiKey.startsWith('sk-') && apiKey.length > 40)) detectedProvider = 'OpenAI';
    else if (apiKey.startsWith('sk-ant-')) detectedProvider = 'Claude';
    else if (apiKey.startsWith('gsk_')) detectedProvider = 'Groq';
    else if (apiKey.startsWith('xai-')) detectedProvider = 'xAI Grok';
    else if (apiKey.contains('deepseek')) detectedProvider = 'DeepSeek';
    else if (apiKey.isEmpty) detectedProvider = 'None';
    else detectedProvider = 'Gemini';
    selectedModel = modelsForProvider.first;
    notifyListeners();
    save();
  }

  Future<void> save() async {
    try {
      final p = await SharedPreferences.getInstance();
      await p.setString('firstName', firstName);
      await p.setString('memory', memory);
      await p.setString('apiKey', apiKey);
      await p.setString('model', selectedModel);
      await p.setStringList('reminders', reminders);
      await p.setStringList('routines', routines);
    } catch (_) {}
  }

  Future<void> load() async {
    try {
      final p = await SharedPreferences.getInstance();
      firstName = p.getString('firstName') ?? 'Rubel';
      memory = p.getString('memory') ?? '';
      apiKey = p.getString('apiKey') ?? '';
      if (apiKey.isNotEmpty) detectProvider(apiKey);
      reminders = p.getStringList('reminders') ?? [];
      routines = p.getStringList('routines') ?? ['Gym'];
      notifyListeners();
    } catch (_) {}
  }
}
