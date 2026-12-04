export interface HackingQuizQuestion {
  q: string;
  options: string[];
  answerIndex: number;
}

export interface HackingLesson {
  day: number;
  phase: string;
  title: string;
  prereqCheck: string;
  lessonPoints: string[];
  pythonTip?: string;
  demoType: 'fake-login' | 'link-compare' | 'password-check' | 'safe-lab-audit';
  quizzes: [HackingQuizQuestion, HackingQuizQuestion, HackingQuizQuestion];
}

export const HACKING_SYLLABUS_30_DAYS: HackingLesson[] = [
  {
    day: 1,
    phase: 'Day 1-5 · Foundation & Cyber Law',
    title: 'Hacking ki? Ethical vs Illegal Hacker',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu! Python 25% jano mane logic bujhbi easily.',
    lessonPoints: [
      'Hacking mane computer/system er vitorer working logic bujhe vulnerability khuje ber kora.',
      'Ethical Hacker (White Hat): Permission niye nijer ba company er system safe kore ar taka earn kore.',
      'Illegal Hacker (Black Hat): Permission chara onno karo data churi kore — jar shasti jail o fine.',
    ],
    pythonTip: 'print("Permission + Ethics = Real Ethical Hacker")',
    demoType: 'fake-login',
    quizzes: [
      {
        q: 'Ethical hacking korar age sobcheye important ki lagbe?',
        options: ['Written Permission', 'Fake account', 'Password churi'],
        answerIndex: 0,
      },
      {
        q: 'White Hat hacker er main kaj ki?',
        options: ['System nosto kora', 'System er vul khuje safe kora', 'Onner WiFi churi'],
        answerIndex: 1,
      },
      {
        q: 'Permission chara karo account e dhukle ki hoy?',
        options: ['Bug bounty pawa jay', 'Legal hoy', 'Eta illegal cyber crime'],
        answerIndex: 2,
      },
    ],
  },
  {
    day: 2,
    phase: 'Day 1-5 · Foundation & Cyber Law',
    title: 'IT Act & Cyber Law Basic',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'India r IT Act (Section 43, 66, 66C, 66D) onujayi unauthorized access, identity theft, ba phishing illegal.',
      'Nijer banano lab, nijer local device, ba official Bug Bounty scope er baire test kora nishedh.',
      'Legal thakle skill diye career & freelancing korte parbi, future safe thakbe.',
    ],
    demoType: 'fake-login',
    quizzes: [
      {
        q: 'IT Act e unauthorized access ki hisebe dhora hoy?',
        options: ['Legal practice', 'Cyber offense / Crime', 'Free demo'],
        answerIndex: 1,
      },
      {
        q: 'Tumi kothay security testing practice korte parbi?',
        options: ['Bondhur phone e', 'Nijer local lab ba Bug Bounty scope e', 'Random website e'],
        answerIndex: 1,
      },
      {
        q: 'Fake identity ba phishing link pathano kon dhoroner kaj?',
        options: ['Illegal (IT Act 66C/66D)', 'Safe demo', 'Ethical test'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 3,
    phase: 'Day 1-5 · Foundation & Cyber Law',
    title: 'Password Kivabe Strong Hoy',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu! Python string length len() mone ache?',
    lessonPoints: [
      'Weak password jemon "123456", "rubel123", ba phone number brute-force e 1 second e venge jay.',
      'Strong password e minimum 12+ character, Boro+Choto letter, Number, ar Special symbol thakte hoy.',
      'Prottek account er jonno alada passphrase + 2FA (Two-Factor Auth) use kora best defense.',
    ],
    pythonTip: 'strong = len(pwd) >= 12 and any(c.isdigit() for c in pwd)',
    demoType: 'password-check',
    quizzes: [
      {
        q: 'Kon password ta sobcheye weak?',
        options: ['R#9kL!2026$mQ', 'rubel1234', 'Tea@Morning#88'],
        answerIndex: 1,
      },
      {
        q: 'Strong password er minimum length koto recommended?',
        options: ['4 chars', '6 chars', '12+ chars'],
        answerIndex: 2,
      },
      {
        q: 'Password er sathe extra protection ki lagano uchit?',
        options: ['2FA (Two-Factor Auth)', 'Sob jaygay same password', 'Password note e share kora'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 4,
    phase: 'Day 1-5 · Foundation & Cyber Law',
    title: 'Fake Link & Phishing Page Kivabe Chinbi',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Attacker asol domain er moto dekhte typosquatting link banay, jemon "paypa1.com" ba "faceb00k-login.xyz".',
      'Sob somoy dot(.) er ager main domain check korbi, HTTPS pad-lock ar urgent fear message dekhe alert hobi.',
      'Unknown link e click na kore official app/site direct type kore login kora safe.',
    ],
    demoType: 'link-compare',
    quizzes: [
      {
        q: '"g00gle-security-verify.xyz" kon dhoroner link?',
        options: ['Official Google link', 'Fake / Phishing link', 'Local IP'],
        answerIndex: 1,
      },
      {
        q: 'Phishing chinbar first step ki?',
        options: ['Main domain name check kora', 'Age password diye dekha', 'Friend ke forward kora'],
        answerIndex: 0,
      },
      {
        q: 'Urgent "Account 5 min e bondho hobe" SMS asle ki korbi?',
        options: ['Link e click kore login', 'Ignore kore official app check', 'OTP share'],
        answerIndex: 1,
      },
    ],
  },
  {
    day: 5,
    phase: 'Day 1-5 · Foundation & Cyber Law',
    title: 'Social Engineering Defense & Phase 1 Review',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Technical hack er cheye beshi attack hoy human trust venge (OTP, fake support call, prize scam).',
      'Keu bank, friend, ba admin seje OTP ba PIN chaile kokhono dibi na.',
      'Phase 1 complete holo Boss! Ekhon tui Legal rules, Strong Password & Fake Link detection paros.',
    ],
    demoType: 'fake-login',
    quizzes: [
      {
        q: 'Keu call kore "Ami bank manager, OTP bolo" bolle ki korbi?',
        options: ['OTP bole dibo', 'Call kete official number e check korbo', 'PIN o dibo'],
        answerIndex: 1,
      },
      {
        q: 'Social engineering kake target kore?',
        options: ['CPU fan ke', 'Manusher trust o bhoy ke', 'Monitor brightness ke'],
        answerIndex: 1,
      },
      {
        q: 'Fake login page e kon jinish ta mismatch thake?',
        options: ['URL / Domain name', 'Font color', 'Screen size'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 6,
    phase: 'Day 6-10 · Network & WiFi Defense',
    title: 'IP Address Ki? Public vs Private IP',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'IP mane Internet Protocol address — network e prottek device er ekta thikana.',
      'Private IP (jemon 192.168.1.5) sudhu tor nijer WiFi router er vitore kaj kore.',
      'Public IP tor ISP router ke dey jeta diye internet e site gulo response pathay.',
    ],
    pythonTip: 'import socket; print(socket.gethostname())',
    demoType: 'link-compare',
    quizzes: [
      {
        q: '192.168.1.10 kon dhoroner IP?',
        options: ['Private / Local IP', 'Public Google IP', 'MAC Address'],
        answerIndex: 0,
      },
      {
        q: 'IP address er kaj ki?',
        options: ['Battery charge kora', 'Network e device ke identify kora', 'Screen lock kora'],
        answerIndex: 1,
      },
      {
        q: 'Public IP ke dey?',
        options: ['Tor phone gallery', 'ISP (Internet Service Provider)', 'Bluetooth'],
        answerIndex: 1,
      },
    ],
  },
  {
    day: 7,
    phase: 'Day 6-10 · Network & WiFi Defense',
    title: 'DNS & HTTPS Kivabe Kaj Kore',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'DNS mane internet er phonebook — "google.com" likhle ota IP address e convert kore dey.',
      'HTTP te data khola thake, kintu HTTPS (TLS) data ke encrypt kore pathay jate rastay keu porte na pare.',
      'Tai login ba payment korar age address bar e HTTPS check kora must.',
    ],
    demoType: 'link-compare',
    quizzes: [
      {
        q: 'DNS er kaj ki?',
        options: ['Domain name ke IP address e convert kora', 'WiFi password reset kora', 'Battery save kora'],
        answerIndex: 0,
      },
      {
        q: 'HTTP ar HTTPS er moddhe safe konta?',
        options: ['HTTP', 'HTTPS (Encrypted)', 'Duto same'],
        answerIndex: 1,
      },
      {
        q: 'HTTPS kon layer e data lock kore?',
        options: ['TLS/SSL Encryption', 'Plain text', 'Wallpaper'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 8,
    phase: 'Day 6-10 · Network & WiFi Defense',
    title: 'WiFi Kivabe Kaj Kore & Encryption (WPA2/WPA3)',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'WiFi radio wave diye tor phone ar router er moddhe packet adan-prodan kore.',
      'Purono WEP encryption khub weak; ajker dine WPA2-AES ba WPA3 use kora safe.',
      'Open Public WiFi te sensitive banking/login korle VPN ba Mobile Data use kora bhalo.',
    ],
    demoType: 'password-check',
    quizzes: [
      {
        q: 'Ajker dine sobcheye strong WiFi security konta?',
        options: ['WEP', 'Open WiFi', 'WPA3 / WPA2-AES'],
        answerIndex: 2,
      },
      {
        q: 'Public free WiFi te ki kora unsafe?',
        options: ['Weather dekha', 'Without HTTPS/VPN bank login kora', 'Time dekha'],
        answerIndex: 1,
      },
      {
        q: 'WiFi signal kisher maddhome jay?',
        options: ['Radio waves', 'HDMI cable', 'USB'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 9,
    phase: 'Day 6-10 · Network & WiFi Defense',
    title: 'Tor Nijer WiFi Security Kivabe Check Korbi',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Nijer router admin panel (192.168.1.1 / 192.168.0.1) e giye default "admin/admin" password change kor.',
      'WPS (Wi-Fi Protected Setup) OFF rakh, WPA2/WPA3 ON rakh, ar strong 14-char WiFi key de.',
      'Connected device list check kore dekho kono unknown device jukto ache kina — sudhu nijer network e!',
    ],
    demoType: 'password-check',
    quizzes: [
      {
        q: 'Router security check korar first step ki?',
        options: ['Default admin password change kora', 'WPS sobar jonno open rakha', 'Password "12345678" rakha'],
        answerIndex: 0,
      },
      {
        q: 'Nijer WiFi te security barate konta OFF rakha bhalo?',
        options: ['WPA2', 'WPS', 'Firewall'],
        answerIndex: 1,
      },
      {
        q: 'Unknown device tor nijer router e dekhle ki korbi?',
        options: ['WiFi password change + MAC filter check', 'Router fele dibo', 'Kichu korbo na'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 10,
    phase: 'Day 6-10 · Network & WiFi Defense',
    title: 'Ports & Firewall Basics (Nijer Device Defense)',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Port mane ekta computer er dorja — Port 80 HTTP, Port 443 HTTPS, Port 22 SSH.',
      'Firewall gatekeeper er moto kaj kore: unnecessary port bondho rakhe ar suspicious traffic block kore.',
      'Python diye nijer localhost er open port check kora jay — onno karo server e permission chara scan kora illegal.',
    ],
    pythonTip: 'import socket; s = socket.socket(); s.settimeout(0.5); print(s.connect_ex(("127.0.0.1", 3000)))',
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Port 443 kon service use kore?',
        options: ['HTTPS', 'Telnet', 'Bluetooth'],
        answerIndex: 0,
      },
      {
        q: 'Firewall er kaj ki?',
        options: ['Unwanted network traffic block kora', 'CPU speed barano', 'Video edit kora'],
        answerIndex: 0,
      },
      {
        q: 'Permission chara onner server port scan kora ki?',
        options: ['Safe', 'Illegal / Unauthorized', 'Mandatory'],
        answerIndex: 1,
      },
    ],
  },
  {
    day: 11,
    phase: 'Day 11-15 · Python for Ethical Hacking',
    title: 'Python 25% Recap: Functions & Conditions Security Jonno',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu! Tui 25% Python paros tai def ar if/else easy lagbe.',
    lessonPoints: [
      'Security tool bananor jonno Python er `def`, `if/else`, `for` loop ar string method sobcheye beshi kaje lage.',
      'Amra choto choto defensive script banabo ja tor nijer password ar file protect korbe.',
      'Prottek script clean o readable rakhle pore bug fix kora easy hoy.',
    ],
    pythonTip: 'def is_long(text):\n    return len(text) >= 12',
    demoType: 'password-check',
    quizzes: [
      {
        q: 'Python e function define korte kon keyword use hoy?',
        options: ['func', 'def', 'create'],
        answerIndex: 1,
      },
      {
        q: 'String er length ber korte Python e ki use hoy?',
        options: ['size()', 'count()', 'len()'],
        answerIndex: 2,
      },
      {
        q: 'Defensive Python script ki kaj kore?',
        options: ['Nijer data & password check/protect kore', 'Onner account hack kore', 'Phone hang kore'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 12,
    phase: 'Day 11-15 · Python for Ethical Hacking',
    title: 'Python Diye Tor Nijer Password Strength Checker',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Ekhon tor 25% Python use kore password checker banabo: check korbo length >= 12, uppercase, digit ar symbol.',
      'Jodi common dictionary word jemon "password" ba "123456" thake, script alert dibe "Weak!".',
      'Niche Live Demo te tor nijer password test kore dekh Boss!',
    ],
    pythonTip: 'def check_pwd(p):\n    score = (len(p)>=12) + any(c.isupper() for c in p) + any(c.isdigit() for c in p)\n    return "Strong" if score == 3 else "Weak"',
    demoType: 'password-check',
    quizzes: [
      {
        q: 'Python `any(c.isdigit() for c in p)` ki check kore?',
        options: ['Password e kono number ache kina', 'Password length 10 kina', 'Space ache kina'],
        answerIndex: 0,
      },
      {
        q: 'Password checker keno banano hoy?',
        options: ['Weak password agei dhore strong korar jonno', 'Password leak korar jonno', 'WiFi off korar jonno'],
        answerIndex: 0,
      },
      {
        q: 'Kon Python method uppercase check kore?',
        options: ['c.isbig()', 'c.isupper()', 'c.top()'],
        answerIndex: 1,
      },
    ],
  },
  {
    day: 13,
    phase: 'Day 11-15 · Python for Ethical Hacking',
    title: 'Hashing (SHA-256) Ki? Password Kivabe Save Hoy',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Bhalo website kokhono tor real password database e rakhe na — tara SHA-256 ba bcrypt Hash rakhe.',
      'Hash one-way hoy: "Rubel@123" theke hash banano jay, kintu hash theke ulta password ber kora jay na.',
      'Python `hashlib` diye tor nijer file ba string er SHA-256 fingerprint banano jay.',
    ],
    pythonTip: 'import hashlib\nprint(hashlib.sha256(b"my_safe_file").hexdigest())',
    demoType: 'password-check',
    quizzes: [
      {
        q: 'Hash function er special property ki?',
        options: ['One-way (reverse kora jay na)', 'Plain text e store kore', 'Sudhu image compress kore'],
        answerIndex: 0,
      },
      {
        q: 'Python e SHA-256 korar built-in module konta?',
        options: ['hashlib', 'mathlib', 'random'],
        answerIndex: 0,
      },
      {
        q: 'Website database e password kivabe rakha uchit?',
        options: ['Plain text e', 'Salted Hash kore', 'URL e'],
        answerIndex: 1,
      },
    ],
  },
  {
    day: 14,
    phase: 'Day 11-15 · Python for Ethical Hacking',
    title: 'Tor Nijer File Ke Kivabe Safe & Integrity Check Korbi',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'File safe rakhar 2 ta rule: Backup rakha ar Hash checksum check kora jeno keu file tamper na kore.',
      'Python diye nijer important file er SHA-256 hash save rakhle pore 1 line change holeo dhora pore.',
      'Sensitive file (keys, personal docs) encrypted folder ba password-protected archive e rakha safe.',
    ],
    pythonTip: 'with open("notes.txt", "rb") as f:\n    print(hashlib.sha256(f.read()).hexdigest())',
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'File e 1 byte change hole SHA-256 hash ki hoy?',
        options: ['Same thake', 'Puro change hoye jay', 'Delete hoye jay'],
        answerIndex: 1,
      },
      {
        q: 'Important file harano theke bachte ki korbi?',
        options: ['Regular encrypted backup', 'Public folder e rakha', 'Password muche fela'],
        answerIndex: 0,
      },
      {
        q: 'Python e binary file read korte kon mode lage?',
        options: ['"rb"', '"ww"', '"del"'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 15,
    phase: 'Day 11-15 · Python for Ethical Hacking',
    title: 'URL & Input Validator Script in Python',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Python `urllib.parse` diye kono link er domain alada kore fake domain check kora jay.',
      'User input e dangerous character jemon `<script>` ba `\' OR 1=1` asle sanitize korlei app safe thake.',
      'Phase 3 complete Boss! Python 25% theke tui defensive script banano sikhe geli.',
    ],
    pythonTip: 'from urllib.parse import urlparse\nprint(urlparse("https://paypal.com/login").netloc)',
    demoType: 'link-compare',
    quizzes: [
      {
        q: '`urlparse(url).netloc` ki return kore?',
        options: ['Domain / Host name', 'Battery level', 'Font size'],
        answerIndex: 0,
      },
      {
        q: 'User input validate korle ki lav?',
        options: ['Injection attack atkano jay', 'Internet slow hoy', 'Color change hoy'],
        answerIndex: 0,
      },
      {
        q: 'Clean input validation kothay kora uchit?',
        options: ['Server side (plus client)', 'Kothao na', 'Sudhu CSS e'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 16,
    phase: 'Day 16-20 · Website Security Basic',
    title: 'Ekta Website E Vul Kothay Thake? (OWASP Intro)',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Website er vul beshirvag somoy user input form, broken login check, ba exposed API key te thake.',
      'OWASP Top 10 holo world er sobcheye common 10 ta web security bug er list.',
      'Amra sudhu theory bujhbo ar tor nijer banano local lab website e fix kora sikhbo.',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Website e sobcheye beshi vulnerability kothay thake?',
        options: ['Unvalidated user input & broken auth', 'Logo PNG te', 'Background black color e'],
        answerIndex: 0,
      },
      {
        q: 'OWASP Top 10 ki?',
        options: ['Top 10 web security risks list', 'Top 10 games', 'Phone model'],
        answerIndex: 0,
      },
      {
        q: 'Website test kothay kora legal?',
        options: ['Tor nijer banano lab site e', 'Random shopping site e', 'School er portal e'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 17,
    phase: 'Day 16-20 · Website Security Basic',
    title: 'XSS (Cross-Site Scripting) Ki & Defense',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'XSS hoy jokhon ekta site user er lekha `<script>...</script>` ke text na bhebe code hisebe run kore dey.',
      'Defense khub simple: HTML escape kora (`<` ke `&lt;` banano) ar React er safe JSX/textContent use kora.',
      'Nijer lab site e `innerHTML` er bodole `textContent` use korlei XSS bondho hoy!',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'XSS attack kivabe hoy?',
        options: ['Unsanitized HTML/JS input browser e run hole', 'WiFi off hole', 'Password boro hole'],
        answerIndex: 0,
      },
      {
        q: 'XSS bondho korar sobcheye clean upay ki?',
        options: ['Output encoding / textContent use kora', 'Font boro kora', 'HTTPS bondho kora'],
        answerIndex: 0,
      },
      {
        q: 'React `{userInput}` render korle ki kore?',
        options: ['Auto-escape kore safe rakhe', 'Script run kore', 'Delete kore'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 18,
    phase: 'Day 16-20 · Website Security Basic',
    title: 'SQL Injection Theory & Parameterized Query Defense',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Purono site e user input jodi direct SQL string e jora lagano hoy, input database query er logic bodle dite pare.',
      'Eita rokhar 100% standard solution holo Parameterized Queries / Prepared Statements (`SELECT * WHERE email = ?`).',
      'Kokhono string concatenation diye SQL query banabi na Boss!',
    ],
    pythonTip: 'cursor.execute("SELECT * FROM users WHERE email = ?", (email,))',
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'SQL Injection rokhar best solution ki?',
        options: ['Parameterized Queries / Prepared Statements', 'String + concatenation', 'Alert box'],
        answerIndex: 0,
      },
      {
        q: 'SQL Injection keno hoy?',
        options: ['User input direct SQL command e mix hole', 'CSS missing thakle', 'Image boro hole'],
        answerIndex: 0,
      },
      {
        q: '`cursor.execute("... WHERE id = ?", (uid,))` ki safe?',
        options: ['Haan, 100% safe practice', 'Na', 'Sudhu HTML e'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 19,
    phase: 'Day 16-20 · Website Security Basic',
    title: 'Broken Access Control & API Key Protection',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Kokhono frontend UI hide korlei security hoy na — backend e prottek API call e check korte hoy user authorized kina.',
      'API key ba secret token kokhono browser JS e hardcode korbi na; `.env` ar backend proxy route use korbi.',
      'Tor Ruqaiya app eo dekho: Gemini key server side e thake, client e na!',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Secret API key kothay rakha safe?',
        options: ['Server side `.env` file e', 'Public HTML e', 'Button text e'],
        answerIndex: 0,
      },
      {
        q: 'Access control kothay enforce korte hoy?',
        options: ['Server / Backend e every request e', 'Sudhu button color e', 'Kothao na'],
        answerIndex: 0,
      },
      {
        q: 'IDOR bug mane ki?',
        options: ['URL e `/user/2` diye onner data dekha jawa auth check chara', 'Fast WiFi', 'Dark theme'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 20,
    phase: 'Day 16-20 · Website Security Basic',
    title: 'Tor Nijer Lab Website Audit Review',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Tor nijer website e 4 ta jinish check kor: HTTPS, Input Escape (No XSS), Prepared SQL, ar Hidden Secrets.',
      'Niche Live Safe Lab Demo te buggy code dekhe "Fix Vul" chap — dekh kivabe 1 click e fix hoy!',
      'Phase 4 complete Boss! Website security er core bujhe geli.',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Nijer website audit e kon 3 ta dekha must?',
        options: ['Auth check, Input sanitize, Secret protection', 'Logo, Font, Music', 'Emojis only'],
        answerIndex: 0,
      },
      {
        q: 'Testing korar somoy kon environment safe?',
        options: ['Localhost / Nijer staging lab', 'Live bank website', 'Bondhur phone'],
        answerIndex: 0,
      },
      {
        q: 'Bug fix korar por ki korte hoy?',
        options: ['Re-test kore verify kora', 'Chere dewa', 'Key public kora'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 21,
    phase: 'Day 21-25 · Bug Bounty & Career',
    title: 'Bug Bounty Ki? Legal Taka Earn Korar Rasta',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Boro company (Google, Meta, Flipkart, HackerOne, Bugcrowd) permission diye researcher der bole: "Amar scope e vul khujo, report koro, ami reward dibo!"',
      'Eke Bug Bounty bole — 100% legal, respectful ar bhalo income er rasta.',
      'Always program er "Scope" ar "Rules" pore tarpor e test suru korbi.',
    ],
    demoType: 'link-compare',
    quizzes: [
      {
        q: 'Bug Bounty keno legal?',
        options: ['Company nije official program e permission dey', 'Rate test kora jay', 'Password churi hoy'],
        answerIndex: 0,
      },
      {
        q: 'Popular Bug Bounty platform konta?',
        options: ['HackerOne & Bugcrowd', 'Fake SMS', 'Random Telegram group'],
        answerIndex: 0,
      },
      {
        q: 'Bug Bounty suru korar age ki pora must?',
        options: ['Program Scope & Out-of-Scope rules', 'Kichu na', 'Movie review'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 22,
    phase: 'Day 21-25 · Bug Bounty & Career',
    title: 'Scope & Rules: Ki Test Korbi, Ki Korbi Na',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'In-Scope domain hole test kora jay; Out-of-Scope domain e touch korle ban + legal issue hote pare.',
      'DDoS, spam, social engineering, ar real user er data download kora sob program ei strictly banned.',
      'Test account baniye sudhu nijer 2 ta test account er moddhe bug verify korte hoy.',
    ],
    demoType: 'fake-login',
    quizzes: [
      {
        q: 'Out-of-scope domain test korle ki problem?',
        options: ['Permission nei tai illegal & ban hoye jabi', 'Extra taka pabi', 'Reward double hobe'],
        answerIndex: 0,
      },
      {
        q: 'Access control bug test korar safe upay ki?',
        options: ['Nijer banano 2 ta test account use kora', 'Onner account khola', 'DDoS kora'],
        answerIndex: 0,
      },
      {
        q: 'DDoS attack Bug Bounty te allowed kina?',
        options: ['Kokhono na, strictly banned', 'Haan', 'Friday te'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 23,
    phase: 'Day 21-25 · Bug Bounty & Career',
    title: 'Professional Bug Report Kivabe Likhbi',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Bhalo report e 4 ta part thake: Clear Title, Severity, Step-by-Step Reproduce steps, ar Impact + Fix suggestion.',
      'Polite & clear English e likhle triage team fast accept kore ar bhalo bounty dey.',
      'PoC (Proof of Concept) screenshot/video sudhu minimum impact dekhabe, data damage korbe na.',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Good bug report e ki thaka mandatory?',
        options: ['Title, Steps to Reproduce, Impact & Fix', 'Sudhu "Site hacked" lekha', 'Threat dewa'],
        answerIndex: 0,
      },
      {
        q: 'Bug pele ki korbi?',
        options: ['Privately official program e report korbi', 'Social media te leak korbi', 'Blackmail korbi'],
        answerIndex: 0,
      },
      {
        q: 'Fix suggestion dile ki fayda?',
        options: ['Developer fast fix kore ar report quality bare', 'Loss hoy', 'Account delete hoy'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 24,
    phase: 'Day 21-25 · Bug Bounty & Career',
    title: 'Taka Kivabe Pay & Responsible Disclosure',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Report "Triaged" -> "Resolved" hole severity (Low/Medium/High/Critical) onujayi bounty pay hoy (Bank/PayPal/Payoneer).',
      'Duplicate hole taka pay na, tai age bhalo moto research kore unique bug khujte hoy.',
      'Responsible disclosure mane company fix na kora porjonto bug public na kora.',
    ],
    demoType: 'link-compare',
    quizzes: [
      {
        q: 'Bounty taka kisher upor depend kore?',
        options: ['Bug severity & impact', 'Font size', 'Time of night'],
        answerIndex: 0,
      },
      {
        q: 'Responsible disclosure mane ki?',
        options: ['Fix howar age public na kora', 'Sobai ke bole dewa', 'Sell kora'],
        answerIndex: 0,
      },
      {
        q: 'Duplicate report ki?',
        options: ['Onno keu agei same bug report kore diyeche', 'Double taka pawa', 'New bug'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 25,
    phase: 'Day 21-25 · Bug Bounty & Career',
    title: 'Bug Bounty Starter Toolkit (100% Legal Workflow)',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Browser DevTools (Network & Console tab), Python scripts, ar authorized lab platforms (PortSwigger Academy, TryHackMe) best.',
      'Daily 1 ghonta legal lab practice korle 3-6 mas e solid skill toiri hoy.',
      'Kal theke Final Project suru Boss — tor nijer safe lab website banabo!',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Free legal hacking practice platform konta?',
        options: ['PortSwigger Web Security Academy / TryHackMe', 'Bondhur Instagram', 'Neighbor WiFi'],
        answerIndex: 0,
      },
      {
        q: 'Browser DevTools er kon tab HTTP request dekhay?',
        options: ['Network tab', 'History tab', 'Bookmarks'],
        answerIndex: 0,
      },
      {
        q: 'Skill barate daily ki kora best?',
        options: ['Legal practice lab + notes', 'Illegal shortcut khoja', 'Same password rakha'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 26,
    phase: 'Day 26-30 · Final Safe Lab Project',
    title: 'Project Step 1: Tor Nijer Safe Lab Website Plan',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu! Website Forge + Python mix korbo.',
    lessonPoints: [
      'Amra tor nijer ekta choto Login + Notes lab page design korbo — purely local sandbox e.',
      'Eikhane intentionally 3 ta classic vul chhilo dhore nibo: Weak password check, Unescaped HTML, ar Hardcoded token.',
      'Step by step tui ar ami mile prottek ta khuje thik korbo!',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Amader Final Project kothay run hobe?',
        options: ['Tor nijer local Safe Lab sandbox e', 'Live bank site e', 'Onner phone e'],
        answerIndex: 0,
      },
      {
        q: 'Project e koyta main area check korbo?',
        options: ['Input escape, Password policy, Secret safety', 'Only wallpaper', 'Only sound'],
        answerIndex: 0,
      },
      {
        q: 'Intentional test bug keno rakha hoy lab e?',
        options: ['Sikhar o fix korar practice jonno', 'Damage korar jonno', 'Share korar jonno'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 27,
    phase: 'Day 26-30 · Final Safe Lab Project',
    title: 'Project Step 2: Nijer Lab Site E Input & XSS Vul Khuja',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Lab site e comment box e `<b>test</b>` ba `<script>` dile jodi HTML render hoy, bujhte hobe XSS vul ache.',
      'Fix: `escapeHtml()` function likhe `<` ar `>` encode kore dewa.',
      'Live Demo te "Fix Vul" click kore difference ta dekho Boss!',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Nijer lab form e `<script>` input render hole ki bug?',
        options: ['XSS vulnerability', 'Hardware error', 'Slow internet'],
        answerIndex: 0,
      },
      {
        q: 'XSS fix korar code step ki?',
        options: ['Sanitize / Escape `<` `>` characters', 'Allow all scripts', 'Remove form'],
        answerIndex: 0,
      },
      {
        q: 'Test korar por ki confirm korbi?',
        options: ['Input plain text hisebe dekhacche, run hocche na', 'Alert pop hocche', 'Blank screen'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 28,
    phase: 'Day 26-30 · Final Safe Lab Project',
    title: 'Project Step 3: Auth, Password Policy & Token Lock',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Lab site e password checker lagao jate 8 char er kom ba weak password reject hoy.',
      'Frontend code e kono secret key thakle ota server `.env` e move koro.',
      'Failed login attempt beshi hole rate-limit add kora brute-force atkay.',
    ],
    demoType: 'password-check',
    quizzes: [
      {
        q: 'Brute-force login attack atkanor upay ki?',
        options: ['Rate limiting + Strong password policy', 'Unlimited fast attempts', 'No password'],
        answerIndex: 0,
      },
      {
        q: 'Hardcoded API key client JS e thakle ki risk?',
        options: ['Je keu Inspect kore key dekhe felbe', 'Speed bare', 'Battery save hoy'],
        answerIndex: 0,
      },
      {
        q: 'Strong password check kothay thaka uchit?',
        options: ['Frontend + Backend duitay', 'Kothao na', 'Footer e'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 29,
    phase: 'Day 26-30 · Final Safe Lab Project',
    title: 'Project Step 4: Security Headers & Final Audit',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu!',
    lessonPoints: [
      'Content-Security-Policy (CSP), X-Frame-Options, ar HttpOnly cookies site ke clickjacking o XSS theke bachay.',
      'Tor nijer site er sob endpoint check kor: error message jeno server path ba stack trace leak na kore.',
      'Almost graduate Boss! Kal Day 30 Final Graduation Audit!',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Clickjacking atkate kon header use hoy?',
        options: ['X-Frame-Options / CSP frame-ancestors', 'Color-Mode', 'Audio-Volume'],
        answerIndex: 0,
      },
      {
        q: 'Error response e raw stack trace dekhano keno unsafe?',
        options: ['Server er internal structure leak hoy', 'Font sundor hoy', 'Fast load hoy'],
        answerIndex: 0,
      },
      {
        q: 'HttpOnly cookie ki protect kore?',
        options: ['JS `document.cookie` diye session churi atkay', 'WiFi speed baray', 'RAM clean kore'],
        answerIndex: 0,
      },
    ],
  },
  {
    day: 30,
    phase: 'Day 26-30 · Final Safe Lab Project',
    title: 'Day 30 Graduation: Full Ethical Security Report',
    prereqCheck: 'Eita paris Boss? Na parle ami abar bujhay dimu! Ajke tor 30 din er final challenge!',
    lessonPoints: [
      'Congratulations Boss! Tui 30 din e Ethics, Cyber Law, WiFi Defense, Python Security, OWASP ar Bug Bounty sikhechis.',
      'Nijer Safe Lab e 3 ta audit verify kore ekta clean Security Report likhle tui real Ethical Hacker mindset peye geli.',
      'Rule mone rakhbi: Always Legal, Always Permission, Always Protect!',
    ],
    demoType: 'safe-lab-audit',
    quizzes: [
      {
        q: 'Ethical Hacker er golden rule ki?',
        options: ['Always get written permission & stay legal', 'Hack random WiFi', 'Share passwords'],
        answerIndex: 0,
      },
      {
        q: 'Vulnerability fix korar por professional kaj ki?',
        options: ['Verify fix & document report', 'Ignore it', 'Leak database'],
        answerIndex: 0,
      },
      {
        q: '30 din er pore tor next legal step ki?',
        options: ['Legal labs (TryHackMe/PortSwigger) + Bug Bounty scope', 'Fake link banano', 'Spamming'],
        answerIndex: 0,
      },
    ],
  },
];

export function evaluatePasswordStrength(pwd: string): {
  weak: boolean;
  score: number;
  message: string;
  tips: string[];
} {
  const tips: string[] = [];
  if (pwd.length < 12) tips.push('Minimum 12 characters dao');
  if (!/[A-Z]/.test(pwd)) tips.push('Boro hater letter (A-Z) jog koro');
  if (!/[a-z]/.test(pwd)) tips.push('Choto hater letter (a-z) jog koro');
  if (!/[0-9]/.test(pwd)) tips.push('Number (0-9) dao');
  if (!/[^A-Za-z0-9]/.test(pwd)) tips.push('Special symbol (@ # $ !) dao');
  const lower = pwd.toLowerCase();
  if (/1234|password|qwerty|admin|rubel|ruqaiya/.test(lower)) {
    tips.push('Common word/number pattern bad dao');
  }
  const score = Math.max(0, 5 - tips.length);
  const weak = score < 4 || pwd.length < 10;
  return {
    weak,
    score,
    message: weak
      ? 'Boss tor password ta weak - Eita strong kor!'
      : 'Darun Boss! Ei password ta onek strong!',
    tips,
  };
}
