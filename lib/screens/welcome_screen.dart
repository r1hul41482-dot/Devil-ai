import 'package:flutter/material.dart';
class WelcomeScreen extends StatelessWidget {
  final VoidCallback onLogin;
  const WelcomeScreen({super.key, required this.onLogin});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: LinearGradient(colors: [Color(0xFF002424), Colors.black], begin: Alignment.topCenter, end: Alignment.bottomCenter)),
        padding: const EdgeInsets.all(24),
        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          Container(width: 60, height: 60, decoration: BoxDecoration(shape: BoxShape.circle, boxShadow: [BoxShadow(color: Colors.teal.withOpacity(0.8), blurRadius: 30)], color: Colors.tealAccent)),
          const SizedBox(height: 20),
          const Text('Welcome to Devil', style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold)),
          const Text('Your voice AI assistant', style: TextStyle(color: Colors.white70)),
          const SizedBox(height: 30),
          SizedBox(width: double.infinity, child: ElevatedButton(onPressed: onLogin, child: const Text('Continue with Google'))),
          const Padding(padding: EdgeInsets.symmetric(vertical: 10), child: Text('OR')),
          SizedBox(width: double.infinity, child: OutlinedButton(onPressed: onLogin, child: const Text('Continue with Email'))),
          const SizedBox(height: 20),
          const Text('By continuing, you agree to the Terms and acknowledge the Privacy Policy', textAlign: TextAlign.center, style: TextStyle(fontSize: 11, color: Colors.white54)),
        ]),
      ),
    );
  }
}
