import 'package:flutter_contacts/flutter_contacts.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:url_launcher/url_launcher.dart';

class DevilCall {
  static Future<String?> findNumber(String name) async {
    if (await Permission.contacts.request().isDenied) return null;
    final contacts = await FlutterContacts.getContacts(withProperties: true);
    final n = name.toLowerCase().trim();
    for (final c in contacts) {
      if (c.displayName.toLowerCase().contains(n)) {
        if (c.phones.isNotEmpty) return c.phones.first.number;
      }
    }
    return null;
  }

  static String clean(String num) {
    return num.replaceAll(RegExp(r'[^0-9+]'), '');
  }

  static Future<bool> normalCall(String number) async {
    if (await Permission.phone.request().isDenied) return false;
    final uri = Uri(scheme: 'tel', path: clean(number));
    return await launchUrl(uri);
  }

  static Future<bool> whatsappChat(String number) async {
    String c = clean(number);
    if (c.startsWith('+91')) c = c.substring(1);
    else if (c.length == 10) c = '91$c';
    else if (c.startsWith('0')) c = '91${c.substring(1)}';
    final uri = Uri.parse('https://wa.me/$c');
    return await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  static Future<bool> whatsappCall(String number) async {
    // WhatsApp er direct call API nai, tai chat khule call button e jabe
    return await whatsappChat(number);
  }
}
