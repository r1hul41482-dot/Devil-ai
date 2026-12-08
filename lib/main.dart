import 'package:flutter/material.dart';
import 'screens/welcome_screen.dart';

void main() {
  runApp(const DevilApp());
}

class DevilApp extends StatelessWidget {
  const DevilApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'DEVIL',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark(useMaterial3: true).copyWith(
        scaffoldBackgroundColor: Colors.black,
        colorScheme: const ColorScheme.dark(primary: Colors.redAccent),
      ),
      home: const WelcomeScreen(),
    );
  }
}
