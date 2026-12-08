import 'dart:convert';
import 'package:http/http.dart' as http;

class DevilBrain {
  static Future<String> reply(String text, String apiKey, String model, String memory, String name) async {
    final lower = text.toLowerCase();
    // Offline / Local Commands - No API needed
    if (lower.contains('torch') || lower.contains('light')) return 'Hoise boss, torch joltese [TORCH: ON]';
    if (lower.contains('gan') || lower.contains('music') || lower.contains('song')) return 'Hoise boss, gan choltese [MUSIC: PLAYING]';
    if (lower.contains('youtube')) return 'Hoise boss, YouTube khule disi [APP: YOUTUBE OPENED]';
    if (lower.contains('instagram')) return 'Instagram khulbo boss?';
    if (lower.contains('battery')) return '68% ache boss, 2 ghonta cholbe';
    if (lower=='hi' || lower.startsWith('hi ') || lower.contains('hello') || lower.contains('hey devil')) return 'Hi $name, bolo ki korbo? Ami DEVIL, tor phone er vitorei achi.';
    if (lower.contains('kosto') || lower.contains('bok')) return 'Kosto lagse boss, kintu thik ache. Ektu chup thaki.';
    if (apiKey.isEmpty) return 'Boss, ami DEVIL. Offline mode e achi. API Key dile aro smart hobo. Bol boss, ki korbo?';

    // Online with 503 Fallback
    final models = ['gemini-3.8-flash','gemini-3.5-flash-lite','gemini-3.6-flash','gemini-2.5-flash-lite'];
    if (!models.contains(model)) models.insert(0, model);
    String lastErr='';
    for (int attempt = 0; attempt < 2; attempt++) {
      for (final m in models) {
        try {
          final url = Uri.parse('https://generativelanguage.googleapis.com/v1beta/models/$m:generateContent?key=$apiKey');
          final res = await http.post(url, headers: {'Content-Type':'application/json'}, body: jsonEncode({'contents':[{'parts':[{'text':'You are DEVIL, Personal 2nd Brain AI. Speak Banglish, call user Boss, name $name. Memory: $memory. User: $text'}]}]}));
          if (res.statusCode == 200) {
            final j = jsonDecode(res.body);
            return j['candidates'][0]['content']['parts'][0]['text'] ?? 'Bollam to boss, bujhlam.';
          }
          lastErr='$m -> ${res.statusCode}: ${res.body.length>180?res.body.substring(0,180):res.body}'; if(res.statusCode==400||res.statusCode==403) return 'Boss API error: $lastErr'; continue;
        } catch (e) { lastErr='$m exception: ${e.toString().replaceAll(apiKey,'KEY_HIDDEN')}'; continue; }
      }
      await Future.delayed(const Duration(seconds: 3));
    }
    return 'Boss API fail. Last error: $lastErr';
  }
}
