import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'services/devil_store.dart';
import 'screens/welcome_screen.dart';
import 'screens/home_screen.dart';
import 'screens/chat_screen.dart';
import 'screens/work_kaj_screen.dart';
import 'screens/future_screen.dart';
import 'screens/setting_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const DevilApp());
}

class DevilApp extends StatelessWidget {
  const DevilApp({super.key});
  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => DevilStore(),
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'Devil',
        theme: ThemeData.dark().copyWith(
          scaffoldBackgroundColor: Colors.black,
          useMaterial3: true,
        ),
        home: const DevilShell(),
      ),
    );
  }
}

class DevilShell extends StatefulWidget {
  const DevilShell({super.key});
  @override
  State<DevilShell> createState() => _DevilShellState();
}

class _DevilShellState extends State<DevilShell> {
  int _index = 1;
  bool _loggedIn = true;
  @override void initState(){ super.initState(); SharedPreferences.getInstance().then((p){ if(mounted) setState(()=>_loggedIn=p.getBool('loggedIn')??false); }); }

  final _pages = const [
    HomeScreen(),
    ChatScreen(),
    WorkKajScreen(),
    FutureScreen(),
    SettingScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    if (!_loggedIn) {
      return WelcomeScreen(onLogin: () async { final p=await SharedPreferences.getInstance(); await p.setBool('loggedIn',true); setState(()=>_loggedIn=true); });
    }
    return Scaffold(
      body: _pages[_index],
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _index,
        onTap: (i) => setState(() => _index = i),
        type: BottomNavigationBarType.fixed,
        backgroundColor: Colors.black,
        selectedItemColor: Colors.redAccent,
        unselectedItemColor: Colors.white54,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.home), label: 'HOME'),
          BottomNavigationBarItem(icon: Icon(Icons.chat), label: 'CHAT'),
          BottomNavigationBarItem(icon: Icon(Icons.work), label: 'WORK'),
          BottomNavigationBarItem(icon: Icon(Icons.visibility), label: 'FUTURE'),
          BottomNavigationBarItem(icon: Icon(Icons.settings), label: 'SETTING'),
        ],
      ),
    );
  }
}
