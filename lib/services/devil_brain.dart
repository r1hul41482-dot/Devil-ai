import 'dart:convert';
import 'package:http/http.dart' as http;

class DevilBrain {
  static Future<String> reply(String text, String apiKey, String model, String memory, String name, List<String> history) async {
    final lower = text.toLowerCase();
    if (lower.contains('torch') || lower.contains('light')) return 'Hoise boss, torch joltese [TORCH: ON]';
    if (lower.contains('gan') || lower.contains('music') || lower.contains('song')) return 'Hoise boss, gan choltese [MUSIC: PLAYING]';
    if (lower.contains('youtube')) return 'Hoise boss, YouTube khule disi [APP: YOUTUBE OPENED]';
    if (lower.contains('instagram')) return 'Instagram khulbo boss?';
    if (lower.contains('battery')) return '68% ache boss, 2 ghonta cholbe';
    if (lower=='hi' || lower.startsWith('hi ') || lower.contains('hello') || lower.contains('hey devil')) return 'Hi $name, bolo ki korbo? Ami DEVIL, tor phone er vitorei achi.';
    if (lower.contains('kosto') || lower.contains('bok')) return 'Kosto lagse boss, kintu thik ache. Ektu chup thaki.';
    if (apiKey.isEmpty) return 'Boss, ami DEVIL. Offline mode e achi. API Key dile aro smart hobo. Bol boss, ki korbo?';

    // History banano - sesh 10 ta message
    List<Map<String,dynamic>> contents = [];
    contents.add({'role':'user','parts':[{'text':'You are DEVIL, Personal 2nd Brain AI. Speak Banglish, call user Boss, name $name. Memory: $memory. Never ask same question twice. Remember previous chat.'}]});
    for (final h in history.take(10)) {
      if (h.startsWith('YOU: ')) {
        contents.add({'role':'user','parts':[{'text': h.substring(5)}]});
      } else if (h.startsWith('DEVIL: ')) {
        contents.add({'role':'model','parts':[{'text': h.substring(7)}]});
      }
    }
    contents.add({'role':'user','parts':[{'text': text}]});

    final models = ['gemini-3.8-flash','gemini-3.5-flash-lite','gemini-3.6-flash','gemini-2.5-flash-lite'];
    if (!models.contains(model)) models.insert(0, model);
    String lastErr='';
    for (int attempt = 0; attempt < 2; attempt++) {
      for (final m in models) {
        try {
          final url = Uri.parse('https://generativelanguage.googleapis.com/v1beta/models/$m:generateContent?key=$apiKey');
          final res = await http.post(url, headers: {'Content-Type':'application/json'}, body: jsonEncode({'contents': contents}));
          if (res.statusCode == 200) {
            final j = jsonDecode(res.body);
            return j['candidates'][0]['content']['parts'][0]['text'] ?? 'Bollam to boss, bujhlam.';
          }
          lastErr='$m -> ${res.statusCode}';
          if(res.statusCode==400||res.statusCode==403) return 'Boss API error: $lastErr';
          continue;
        } catch (e) { lastErr='$m exception: $e'; continue; }
      }
      await Future.delayed(const Duration(seconds: 3));
    }
    return 'Boss API fail. Last error: $lastErr';
  }
}
