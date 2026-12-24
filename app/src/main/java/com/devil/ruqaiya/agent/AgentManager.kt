package com.devil.ruqaiya.agent

import android.app.AlarmManager
import android.app.Application
import android.app.PendingIntent
import android.content.ContentProviderOperation
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.provider.ContactsContract
import android.provider.MediaStore
import android.provider.Settings
import android.widget.Toast
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.devil.ruqaiya.data.ActionLogEntity
import com.devil.ruqaiya.data.AppDataSnapshot
import com.devil.ruqaiya.data.AppDatabase
import com.devil.ruqaiya.data.BudgetEntity
import com.devil.ruqaiya.data.ChatMessageEntity
import com.devil.ruqaiya.data.DataStoreManager
import com.devil.ruqaiya.data.FirebaseUserConfig
import com.devil.ruqaiya.data.HomeUiConfig
import com.devil.ruqaiya.data.KeySettings
import com.devil.ruqaiya.data.LearnedHabitEntity
import com.devil.ruqaiya.data.MemoryEntity
import com.devil.ruqaiya.data.OwnerConfig
import com.devil.ruqaiya.data.RuqaiyaAssistantConfig
import com.devil.ruqaiya.data.RuqaiyaUser
import com.devil.ruqaiya.data.TodoEntity
import com.devil.ruqaiya.service.FloatingBubbleService
import com.devil.ruqaiya.service.RuqaiyaAccessibilityService
import com.devil.ruqaiya.service.WakeWordService
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import com.google.gson.Gson
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.PrintWriter
import java.net.InetSocketAddress
import java.net.Socket

data class NativeContact(
    val id: String,
    val name: String,
    val phone: String
)

data class MediaFileEntry(
    val id: Long,
    val name: String,
    val uri: Uri,
    val mimeType: String
)

data class AppSecurityEntry(
    val appName: String,
    val packageName: String,
    val sensitivePermissions: List<String>
)

class AgentManager(application: Application) : AndroidViewModel(application) {
    private val appContext = application.applicationContext
    val db = AppDatabase.getInstance(appContext)
    val dataStore = DataStoreManager(appContext)
    val voiceAgent = VoiceAgent(appContext)
    val brainAgent = BrainAgent(appContext, db)
    private val gson = Gson()

    val appSnapshot: StateFlow<AppDataSnapshot> = dataStore.appSnapshotFlow
        .stateIn(viewModelScope, SharingStarted.Eagerly, AppDataSnapshot())

    init { voiceAgent.geminiKeyProvider = { appSnapshot.value.keys.geminiKey }; voiceAgent.liveModelProvider = { appSnapshot.value.keys.liveModel } }

    val chatMessages = db.chatDao().observeAll()
        .stateIn(viewModelScope, SharingStarted.Lazily, emptyList())

    val memories = db.memoryDao().observeAll()
        .stateIn(viewModelScope, SharingStarted.Lazily, emptyList())

    val learnedItems = db.learnedDao().observeAll()
        .stateIn(viewModelScope, SharingStarted.Lazily, emptyList())

    val todos = db.todoDao().observeAll()
        .stateIn(viewModelScope, SharingStarted.Lazily, emptyList())

    val budgetEntries = db.budgetDao().observeAll()
        .stateIn(viewModelScope, SharingStarted.Lazily, emptyList())

    val actionLogs = db.actionLogDao().observeAll()
        .stateIn(viewModelScope, SharingStarted.Lazily, emptyList())

    private val _isThinking = MutableStateFlow(false)
    val isThinking: StateFlow<Boolean> = _isThinking

    private val _generatedHtml = MutableStateFlow(
        "<!DOCTYPE html><html><body style='background:#0b0814;color:#f8fafc;font-family:sans-serif;padding:24px;'><h2>Ruqaiya Website Agent</h2><p>Boss Rubel, prompt dao — ami HTML5 website banay dibo!</p></body></html>"
    )
    val generatedHtml: StateFlow<String> = _generatedHtml

    private val _weatherText = MutableStateFlow("Tap Weather check korar jonno")
    val weatherText: StateFlow<String> = _weatherText

    private val _newsHeadlines = MutableStateFlow<List<String>>(emptyList())
    val newsHeadlines: StateFlow<List<String>> = _newsHeadlines

    private val _writeOutput = MutableStateFlow("")
    val writeOutput: StateFlow<String> = _writeOutput

    private val _contactsList = MutableStateFlow<List<NativeContact>>(emptyList())
    val contactsList: StateFlow<List<NativeContact>> = _contactsList

    private val _mediaFiles = MutableStateFlow<List<MediaFileEntry>>(emptyList())
    val mediaFiles: StateFlow<List<MediaFileEntry>> = _mediaFiles

    private val _securityReport = MutableStateFlow<List<AppSecurityEntry>>(emptyList())
    val securityReport: StateFlow<List<AppSecurityEntry>> = _securityReport

    private val _terminalOutput = MutableStateFlow("Ready for Boss command.")
    val terminalOutput: StateFlow<String> = _terminalOutput

    private val _pcStatusOutput = MutableStateFlow("Disconnected")
    val pcStatusOutput: StateFlow<String> = _pcStatusOutput

    private val _pinUnlocked = MutableStateFlow(false)
    val pinUnlocked: StateFlow<Boolean> = _pinUnlocked

    val localJokes20 = listOf(
        "Boss: Chai peelo, code likhte likhte RAM bhori gese!",
        "Programmer er GF: Tumi amake koto valobaso? Boyfriend: while(true) { love++; }",
        "Bug ar Machar ek e rokom — rat 2 tay ashe ghum noshto korte!",
        "Teacher: WiFi ki? Student: Jeta pasher barir theke churi korle fast chole!",
        "Boss Rubel jokhon bolen 'Fix koro', ami 0.2 sec e ready!",
        "Keyboard e Coffee porle ki hoy? Java update hoye jay!",
        "Battery 1% thakle phone er speed Olympic runner er thekeo beshi hoy!",
        "404 Joke Not Found — Boss arekta sunbi?",
        "Exam er ager rat e sob student philosopher hoye jay!",
        "Android Studio Gradle build cholar somoy ekta biriyani ranna hoye jay!",
        "Dost: Taka dhar de. Ami: Amar wallet o Flight Mode e ache bhai!",
        "Boss: Ajke workout korbo. 5 min por: Kal theke pakka!",
        "Dark mode use koro Boss, light mode e chokh jole jay!",
        "Password vule gele Reset koro, GF er birthday vulle Sorry bolo!",
        "Mobile data sesh hole manush bookshelf dekhe kotha bole!",
        "AI o bole: Boss ajke rest nao, kaj sob hoye jabe!",
        "Code first try te kaj korle bujhbi kothao boro bhul ache!",
        "Charger laganor por 1% bere gele je sukh — ota kothay paba!",
        "Ruqaiya bole: Boss Rubel sobar sera!",
        "Ekta cup cha + Boss er hasi = 100% productivity!"
    )

    init {
        viewModelScope.launch {
            appSnapshot.collect { snap ->
                voiceAgent.currentVoiceId = snap.assistant.voiceId
                voiceAgent.currentSpeedMultiplier = snap.assistant.speechSpeed
                voiceAgent.currentLanguage = snap.assistant.language
            }
        }
        viewModelScope.launch {
            WakeWordService.batteryAutoOffEvents.collect {
                dataStore.setWakeWordService(false)
                announce("Battery 20% er niche — Wake Word auto OFF holo Boss!")
            }
        }
    }

    fun announce(message: String, speakToo: Boolean = true) {
        Toast.makeText(appContext, message, Toast.LENGTH_SHORT).show()
        val cb = pendingVoiceReply
        if (cb != null) {
            pendingVoiceReply = null
            cb(message)
        } else if (speakToo) {
            voiceAgent.speak(message)
        }
    }

    fun safeFriendlyFail() {
        announce("Eita hoilo na Boss, arekta try kori")
    }

    fun unlockWithPin(pin: String): Boolean {
        val expected = appSnapshot.value.owner.pinCode
        return if (pin == expected) {
            _pinUnlocked.value = true
            announce("Welcome Boss Rubel!")
            true
        } else {
            announce("PIN mileni Boss!")
            false
        }
    }

    // 1. Real Gmail Login via Firebase Auth + Google Sign-In ID token
    fun completeFirebaseGoogleSignIn(idToken: String) {
        viewModelScope.launch {
            runCatching {
                val fbCfg = appSnapshot.value.firebaseConfig
                if (!fbCfg.isConfigured()) {
                    announce("Firebase Config dao Boss, Settings e giye")
                    return@launch
                }
                val appName = "ruqaiya_${fbCfg.projectId}"
                val fbApp = FirebaseApp.getApps(appContext).find { it.name == appName }
                    ?: FirebaseApp.initializeApp(
                        appContext,
                        FirebaseOptions.Builder()
                            .setApiKey(fbCfg.apiKey)
                            .setApplicationId(fbCfg.appId.ifBlank { "1:000000000000:android:000000" })
                            .setProjectId(fbCfg.projectId)
                            .build(),
                        appName
                    )
                val auth = FirebaseAuth.getInstance(fbApp)
                val cred = GoogleAuthProvider.getCredential(idToken, null)
                val result = auth.signInWithCredential(cred).await()
                val fUser = result.user ?: throw IllegalStateException("No Firebase user")
                val saved = RuqaiyaUser(
                    name = fUser.displayName ?: "Rubel",
                    email = fUser.email ?: "boss@gmail.com",
                    photo = fUser.photoUrl?.toString().orEmpty(),
                    uid = fUser.uid,
                    isDemo = false
                )
                dataStore.saveUser(saved)
                announce("Welcome ${saved.name}!")
            }.onFailure {
                safeFriendlyFail()
            }
        }
    }

    fun demoLoginWithGmail() {
        viewModelScope.launch {
            val demo = RuqaiyaUser(
                name = appSnapshot.value.owner.name.ifBlank { "Rubel" },
                email = "boss.rubel@gmail.com",
                photo = "",
                uid = "demo-gmail-rubel",
                isDemo = true
            )
            dataStore.saveUser(demo)
            announce("Demo Gmail Login holo Boss!")
        }
    }

    fun logoutUser() {
        viewModelScope.launch {
            runCatching { FirebaseAuth.getInstance().signOut() }
            dataStore.clearUser()
            _pinUnlocked.value = false
            announce("Logout holo Boss!")
        }
    }

    // Master Chat + 30 Agent Voice/Text Command Router
    private var pendingVoiceReply: ((String) -> Unit)? = null


    private fun normalizeCommand(raw: String): String {
        var t = " " + raw + " "
        val map = listOf(
            "হোয়াট সাফ" to "whatsapp", "হোয়াটসঅ্যাপ" to "whatsapp", "হোয়াটস্যাপ" to "whatsapp",
            "হোয়াটসাপ" to "whatsapp", "হটসঅ্যাপ" to "whatsapp", "হটস্যাপ" to "whatsapp", "ওয়াটসঅ্যাপ" to "whatsapp", "হোয়াটসেপ" to "whatsapp", "হটস" to "whatsapp", "হোয়াটস" to "whatsapp", "व्हाट्सएप" to "whatsapp", "व्हाट्सऐप" to "whatsapp",
            "খোলো" to "kholo", " পেন " to " kholo ", "ওপেন" to "kholo", "খুলে দাও" to "kholo", "খুলো" to "kholo", "খোল" to "kholo", "खोलो" to "kholo", "खोल" to "kholo",
            "কল" to "call", "কল করো" to "call koro", "কল দাও" to "call koro", "কল লাগাও" to "call koro",
            "কল ধরো" to "call dhoro", "কল কাটো" to "kete dao", "कॉल" to "call", "फोन करो" to "call koro",
            "মেসেজ" to "message", "ম্যাসেজ" to "message", "मैसेज" to "message",
            "পাঠাও" to "pathao", "পাঠা" to "pathao", "भेजो" to "pathao",
            "টর্চ" to "torch", "টর্চলাইট" to "torch", "টচ" to "torch", "टॉर्च" to "torch",
            "জ্বালাও" to "jalao", "জালাও" to "jalao", "জ্বালা" to "jalao", "जलाओ" to "jalao",
            "বন্ধ করো" to "bondho koro", "বন্ধ" to "bondho", "बंद करो" to "bondho koro", "बंद" to "bondho",
            "স্ক্রল" to "scroll", "স্ক্রোল" to "scroll", "स्क्रॉल" to "scroll",
            "উপরে" to "upore", "ওপরে" to "upore", "ऊपर" to "upore",
            "নিচে" to "niche", "নীচে" to "niche", "नीचे" to "niche",
            "ট্যাপ" to "tap", "টেপ" to "tap", "চাপ দাও" to "tap koro", "टैप" to "tap",
            "লেখো" to "lekho", "লিখো" to "lekho", "लिखो" to "lekho",
            "স্ক্রিন" to "screen", "स्क्रीन" to "screen",
            "পড়ো" to "poro", "পরো" to "poro", "পড়" to "poro", "पढ़ो" to "poro",
            "কী আছে" to "ki ache", "কি আছে" to "ki ache", "क्या है" to "ki ache",
            "পিছনে যাও" to "back jao", "পেছনে যাও" to "back jao", "ব্যাক" to "back", "पीछे" to "back",
            "হোম" to "home", "होम" to "home",
            "ফেসবুক" to "facebook", "ইনস্টা" to "insta", "ইনস্টাগ্রাম" to "insta",
            "ইউটিউব" to "youtube", "গান" to "gan", "गाना" to "gan",
            "ক্যামেরা" to "camera", "গ্যালারি" to "gallery", "সেটিংস" to "settings",
            "খোঁজো" to "search koro", "খুঁজো" to "search koro", "সার্চ" to "search",
            "করো" to "koro", "करो" to "koro", "কে" to "ke", "को" to "ke"
        )
        for ((k, v) in map) t = t.replace(k, " $v ")
        return t.replace(Regex("\\s+"), " ").trim()
    }

    private fun setTorch(on: Boolean): Boolean = runCatching {
        val cm = appContext.getSystemService(Context.CAMERA_SERVICE) as android.hardware.camera2.CameraManager
        val id = cm.cameraIdList.first {
            cm.getCameraCharacteristics(it).get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
        }
        cm.setTorchMode(id, on); true
    }.getOrDefault(false)

    fun sendChatOrCommand(rawInput: String, onVoiceReply: ((String) -> Unit)? = null) {
        if (onVoiceReply != null) pendingVoiceReply = onVoiceReply
        val text = normalizeCommand(rawInput.trim())
        if (text.isBlank()) return
        val lower = text.lowercase()

        viewModelScope.launch {
            db.chatDao().insert(ChatMessageEntity(role = "user", content = text))

            // Agent 3: Devil Brain instant memory/mood patterns
            val brainDirect = brainAgent.extractAndSaveDevilBrainMemory(text)
            if (brainDirect != null) {
                replyAndSpeak(brainDirect, "devil-brain")
                return@launch
            }

            // Agent 7: Reminder "Kal 8 tay mone koray de"
            if (lower.contains("mone koray") || lower.contains("remind")) {
                db.todoDao().insert(TodoEntity(title = text, kind = "reminder"))
                ReminderWorker.scheduleOneTimeReminder(appContext, text, 60L)
                replyAndSpeak("Thik ache Boss! Reminder set korlam: $text", "reminder-worker")
                return@launch
            }

            // Agent 29: Alarm "Kal 6 tay alarm de" / "Timer 5 min de"
            if (lower.contains("alarm")) {
                scheduleAlarmInMinutes(text, 60)
                return@launch
            }

            // Agent 14: Budget "Ajke 500 khoroch"
            if (lower.contains("khoroch") || lower.contains("budget") || lower.contains("taka")) {
                val amount = Regex("(\\d+(\\.\\d+)?)").find(text)?.groupValues?.get(1)?.toDoubleOrNull()
                if (amount != null) {
                    db.budgetDao().insert(BudgetEntity(title = text, amount = amount, type = "expense"))
                    replyAndSpeak("Save holo Boss! ${amount.toInt()} taka khoroch khata.db te likhlam.", "budget-room")
                    return@launch
                }
            }


            // Phone Control: screen pora / torch / back / home (jekhanei thako)
            val svc0 = RuqaiyaAccessibilityService.instance
            if (lower.contains("screen") && (lower.contains("poro") || lower.contains("ki ache") || lower.contains("dekho"))) {
                if (svc0 == null) { announce("Boss Accessibility ON koro!"); RuqaiyaAccessibilityService.openAccessibilitySettings(appContext) }
                else {
                    val items = svc0.screenTexts()
                    replyAndSpeak(if (items.isEmpty()) "Screen e lekha pelam na Boss!" else "Screen e ache Boss: " + items.joinToString(", "), "accessibility")
                }
                return@launch
            }
            if (lower.contains("torch")) {
                val on = !(lower.contains("bondho") || lower.contains("off"))
                replyAndSpeak(if (setTorch(on)) (if (on) "Torch jalalam Boss!" else "Torch bondho korlam Boss!") else "Torch pelam na Boss!", "torch")
                return@launch
            }
            if (lower.contains("back")) {
                if (svc0 == null) { announce("Boss Accessibility ON koro!"); RuqaiyaAccessibilityService.openAccessibilitySettings(appContext) }
                else { svc0.pressBack(); replyAndSpeak("Pichone gelam Boss!", "accessibility") }
                return@launch
            }
            if (lower == "home" || lower.contains("home jao") || lower.contains("home screen")) {
                if (svc0 == null) { announce("Boss Accessibility ON koro!"); RuqaiyaAccessibilityService.openAccessibilitySettings(appContext) }
                else { svc0.pressHome(); replyAndSpeak("Home e gelam Boss!", "accessibility") }
                return@launch
            }

            // Agent 17: Phone Control Accessibility "WhatsApp kholo Khan Baba ke search koro"
            if (lower.contains("whatsapp") && lower.contains("search")) {
                val cleanedTarget = text
                    .replace(Regex("whatsapp kholo|ke search koro|search koro", RegexOption.IGNORE_CASE), "")
                    .trim()
                    .ifBlank { "Khan Baba" }
                val resolvedName = brainAgent.resolveContactAlias(cleanedTarget)
                val svc = RuqaiyaAccessibilityService.instance
                if (svc != null && appSnapshot.value.accessibilityControlOn) {
                    val ok = svc.openWhatsAppAndSearchName(resolvedName)
                    replyAndSpeak(
                        if (ok) "WhatsApp khule $resolvedName search kore type korlam Boss!"
                        else "WhatsApp phone e paoa gelo na Boss!",
                        "accessibility"
                    )
                } else {
                    announce("Boss Accessibility ON koro Phone Control er jonno!")
                    RuqaiyaAccessibilityService.openAccessibilitySettings(appContext)
                }
                return@launch
            }

            if (lower.contains("whatsapp") && (lower.contains("kholo") || lower.contains("open"))) {
                launchPackageOrFallback("com.whatsapp", "WhatsApp")
                return@launch
            }
            // Agent 27b: WhatsApp + answer/reject
            if (lower.contains("whatsapp") || lower.contains("whats app") || lower.contains("reject") || lower.contains("kete dao") || lower.contains("call tulo") || lower.contains("call dhoro") || lower.contains("call dhor")) {
                val ans = DevilCall.tryCall(appContext, text)
                if (ans != null) { replyAndSpeak(ans, "devil-call"); return@launch }
            }

            // Agent 27: Contact Call "Khan Baba ke call koro"
            if (lower.contains("call koro") || lower.startsWith("call ")) {
                val rawTarget = text.replace(Regex("ke call koro|call koro|call", RegexOption.IGNORE_CASE), "").trim()
                val resolvedName = brainAgent.resolveContactAlias(rawTarget)
                callContactByName(resolvedName)
                return@launch
            }

            // Agent 9: Music "Gan sunao"
            if (lower.contains("gan") || lower.contains("music") || lower.contains("song")) {
                openYouTubeSearch(text)
                replyAndSpeak("YouTube e tomar jonno gan khultasi Boss!", "music-intent")
                return@launch
            }

            // Phone Control: scroll / tap / type / open app
            val svc2 = RuqaiyaAccessibilityService.instance
            if (lower.contains("scroll")) {
                if (svc2 == null) { announce("Boss Accessibility ON koro!"); RuqaiyaAccessibilityService.openAccessibilitySettings(appContext) }
                else if (lower.contains("upore") || lower.contains("up")) { svc2.scrollBackward(); replyAndSpeak("Upore scroll korlam Boss!", "accessibility") }
                else { svc2.scrollForward(); replyAndSpeak("Niche scroll korlam Boss!", "accessibility") }
                return@launch
            }
            if (lower.startsWith("tap ") || lower.contains("tap koro")) {
                val target = text.replace(Regex("tap koro|tap", RegexOption.IGNORE_CASE), "").trim()
                val ok = svc2?.tapText(target) == true
                replyAndSpeak(if (ok) "$target tap korlam Boss!" else "$target screen e pelam na Boss!", "accessibility")
                return@launch
            }
            if (lower.startsWith("lekho ") || lower.startsWith("type ")) {
                val target = text.replace(Regex("^(lekho|type) ", RegexOption.IGNORE_CASE), "").trim()
                val ok = svc2?.typeText(target) == true
                replyAndSpeak(if (ok) "Likhe dilam Boss!" else "Lekhar jayga pelam na Boss, age box e tap koro!", "accessibility")
                return@launch
            }
            if (lower.contains("kholo") || lower.startsWith("open ")) {
                val target = text.replace(Regex("kholo|open|app", RegexOption.IGNORE_CASE), "").trim()
                val ok = svc2?.openAppByName(target) == true
                replyAndSpeak(if (ok) "$target khullam Boss!" else "$target app pelam na Boss!", "accessibility")
                return@launch
            }

            // FULL VOICE PHONE CONTROL 5.8
            val svc=RuqaiyaAccessibilityService.instance
            fun openSet(a:String){runCatching{appContext.startActivity(Intent(a).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))}}
            fun openUrl(u:String){runCatching{appContext.startActivity(Intent(Intent.ACTION_VIEW,Uri.parse(u)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))}}
            fun media(c:Int){val am=appContext.getSystemService(Context.AUDIO_SERVICE) as android.media.AudioManager;am.dispatchMediaKeyEvent(android.view.KeyEvent(0,c));am.dispatchMediaKeyEvent(android.view.KeyEvent(1,c))}
            when{
            lower.contains("recent")->{svc?.pressRecents();replyAndSpeak("Recent dekhailam Boss!","control");return@launch}
            lower.contains("lock koro")->{svc?.lockScreen();replyAndSpeak("Lock korlam Boss!","control");return@launch}
            lower.contains("screenshot")->{svc?.takeScreenshot();replyAndSpeak("Screenshot nilam Boss!","control");return@launch}
            lower.contains("notification")->{svc?.openNotifications();replyAndSpeak("Notification khullam Boss!","control");return@launch}
            lower.contains("quick setting")->{svc?.openQuickSettings();replyAndSpeak("Quick settings khullam Boss!","control");return@launch}
            lower.contains("split")->{svc?.splitScreen();replyAndSpeak("Split korlam Boss!","control");return@launch}
            lower.contains("power menu")||lower.contains("restart")->{svc?.powerMenu();replyAndSpeak("Power menu khullam Boss!","control");return@launch}
            lower.contains("swipe left")||lower.contains("bame swipe")->{svc?.swipe(true,true);replyAndSpeak("Bame swipe Boss!","control");return@launch}
            lower.contains("swipe right")||lower.contains("dane swipe")->{svc?.swipe(true,false);replyAndSpeak("Dane swipe Boss!","control");return@launch}
            lower.contains("refresh")->{svc?.swipe(false,false);replyAndSpeak("Refresh korlam Boss!","control");return@launch}
            lower.contains("long press")->{svc?.tapCenter(true);replyAndSpeak("Long press Boss!","control");return@launch}
            lower.contains("copy koro")->{svc?.editAction(16384);replyAndSpeak("Copy try korlam Boss!","control");return@launch}
            lower.contains("paste koro")->{svc?.editAction(32768);replyAndSpeak("Paste try korlam Boss!","control");return@launch}
            lower.contains("like")||lower.contains("share")||lower.contains("follow")||lower.contains("subscribe")->{val w=listOf("like","share","follow","subscribe").first{lower.contains(it)};replyAndSpeak(if(svc?.tapText(w)==true)"$w tap korlam Boss!" else "$w pelam na Boss!","control");return@launch}
            lower.contains("volume")->{val am=appContext.getSystemService(Context.AUDIO_SERVICE) as android.media.AudioManager;val up=!lower.contains("kom");repeat(3){am.adjustStreamVolume(3,if(up)1 else -1,1)};replyAndSpeak("Volume ${if(up)"baralam" else "komalam"} Boss!","control");return@launch}
            lower.contains("brightness")->{openSet(Settings.ACTION_DISPLAY_SETTINGS);replyAndSpeak("Brightness settings khullam Boss!","control");return@launch}
            lower.contains("silent")||lower.contains("vibrate")->{val am=appContext.getSystemService(Context.AUDIO_SERVICE) as android.media.AudioManager;am.ringerMode=if(lower.contains("vibrate"))1 else 0;replyAndSpeak("Mode change Boss!","control");return@launch}
            lower.contains("sound on")||lower.contains("normal mode")->{val am=appContext.getSystemService(Context.AUDIO_SERVICE) as android.media.AudioManager;am.ringerMode=2;replyAndSpeak("Sound on Boss!","control");return@launch}
            lower.contains("wifi")->{openSet(Settings.ACTION_WIFI_SETTINGS);replyAndSpeak("WiFi settings khullam Boss!","control");return@launch}
            lower.contains("bluetooth")->{openSet(Settings.ACTION_BLUETOOTH_SETTINGS);replyAndSpeak("Bluetooth khullam Boss!","control");return@launch}
            lower.contains("hotspot")->{openSet(Settings.ACTION_WIRELESS_SETTINGS);replyAndSpeak("Hotspot settings khullam Boss!","control");return@launch}
            lower.contains("airplane")->{openSet(Settings.ACTION_AIRPLANE_MODE_SETTINGS);replyAndSpeak("Airplane settings khullam Boss!","control");return@launch}
            lower.contains("mobile data")->{openSet(Settings.ACTION_DATA_ROAMING_SETTINGS);replyAndSpeak("Data settings khullam Boss!","control");return@launch}
            lower.contains("location")->{openSet(Settings.ACTION_LOCATION_SOURCE_SETTINGS);replyAndSpeak("Location khullam Boss!","control");return@launch}
            lower.contains("battery")->{val bm=appContext.getSystemService(Context.BATTERY_SERVICE) as android.os.BatteryManager;replyAndSpeak("Battery "+bm.getIntProperty(4)+" percent Boss!","control");return@launch}
            lower.contains("koyta baje")||lower.contains("time bolo")->{replyAndSpeak("Ekhon "+java.text.SimpleDateFormat("h:mm a",java.util.Locale.ENGLISH).format(java.util.Date())+" Boss!","control");return@launch}
            lower.contains("next gan")||lower.contains("porer gan")->{media(87);replyAndSpeak("Next gaan Boss!","control");return@launch}
            lower.contains("ager gan")->{media(88);replyAndSpeak("Ager gaan Boss!","control");return@launch}
            lower.contains("pause")||lower.contains("gan bondho")->{media(127);replyAndSpeak("Pause Boss!","control");return@launch}
            lower.contains("play koro")||lower.contains("abar chalao")->{media(126);replyAndSpeak("Chalalam Boss!","control");return@launch}
            lower.contains("camera")||lower.contains("photo tolo")->{runCatching{appContext.startActivity(Intent(MediaStore.ACTION_IMAGE_CAPTURE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))};replyAndSpeak("Camera khullam Boss!","control");return@launch}
            lower.contains("video tolo")->{runCatching{appContext.startActivity(Intent(MediaStore.ACTION_VIDEO_CAPTURE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))};replyAndSpeak("Video camera khullam Boss!","control");return@launch}
            lower.contains("gallery")->{svc?.openAppByName("gallery");replyAndSpeak("Gallery khullam Boss!","control");return@launch}
            lower.contains("maps")||lower.contains("rasta")->{openGoogleMapsRoute(text);replyAndSpeak("Maps khullam Boss!","control");return@launch}
            lower.contains("google")&&lower.contains("search")->{openUrl("https://www.google.com/search?q="+Uri.encode(text));replyAndSpeak("Google search Boss!","control");return@launch}
            lower.contains("play store")->{openUrl("market://search?q="+Uri.encode(text));replyAndSpeak("Play Store khullam Boss!","control");return@launch}
            lower.contains("weather")||lower.contains("abohawa")->{refreshNewsAndWeather("");replyAndSpeak("Weather dekhchi Boss!","control");return@launch}
            lower.contains("calculator")||lower.contains("hisab")->{svc?.openAppByName("calculator");replyAndSpeak("Calculator khullam Boss!","control");return@launch}
            lower.contains("calendar")->{svc?.openAppByName("calendar");replyAndSpeak("Calendar khullam Boss!","control");return@launch}
            lower.contains("note")->{svc?.openAppByName("notes");replyAndSpeak("Note khullam Boss!","control");return@launch}
            lower.contains("gmail")||lower.contains("email")->{svc?.openAppByName("gmail");replyAndSpeak("Gmail khullam Boss!","control");return@launch}
            lower.contains("sms")->{runCatching{appContext.startActivity(Intent(Intent.ACTION_SENDTO,Uri.parse("smsto:")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))};replyAndSpeak("SMS khullam Boss!","control");return@launch}
            lower.contains("chrome")||lower.contains("browser")->{svc?.openAppByName("chrome");replyAndSpeak("Chrome khullam Boss!","control");return@launch}
            lower.contains("timer")->{val m=Regex("(\\d+)").find(text)?.groupValues?.get(1)?.toIntOrNull()?:5;scheduleAlarmInMinutes("Timer",m);replyAndSpeak("$m min timer Boss!","control");return@launch}
            lower.contains("zoom")->{svc?.tapCenter();svc?.tapCenter();replyAndSpeak("Zoom try Boss!","control");return@launch}
            lower.contains("otp")->{replyAndSpeak("OTP tumi bosao Boss, security!","control");return@launch}
            }

            // Agent 30: Social "Insta kholo"
            if (lower.contains("insta")) {
                launchPackageOrFallback("com.instagram.android", "Instagram")
                return@launch
            }
            if (lower.contains("facebook")) {
                launchPackageOrFallback("com.facebook.katana", "Facebook")
                return@launch
            }

            // Agent 16: Funny / Joke
            if (lower.contains("joke") || lower.contains("hashao") || lower.contains("golpo")) {
                val joke = localJokes20.random()
                replyAndSpeak(joke, "funny-local")
                return@launch
            }

            // Default Agent 1: Gemini / Groq HTTPS Retrofit Failover
            _isThinking.value = true
            val snap = appSnapshot.value
            val (reply, modelUsed) = brainAgent.askAiWithFailover(
                userMessage = text,
                assistant = snap.assistant,
                keys = snap.keys,
                onModelSwitch = { msg -> Toast.makeText(appContext, msg, Toast.LENGTH_SHORT).show() }
            )
            _isThinking.value = false
            replyAndSpeak(reply, modelUsed)
        }
    }

    private suspend fun replyAndSpeak(reply: String, modelUsed: String) {
        db.chatDao().insert(
            ChatMessageEntity(role = "assistant", content = reply, modelUsed = modelUsed)
        )
        val cb = pendingVoiceReply
        if (cb != null) {
            pendingVoiceReply = null
            cb(reply)
        } else {
            voiceAgent.speak(reply)
        }
    }


    // Devil Studio - Alada instruction, same Brain / same API - Brain change hoy na
    suspend fun askDevilStudio(userText: String): String {
        val snap = appSnapshot.value
        val devilPrompt = "Tumi Devil Studio - Boss er AI Coder. Kono kaj e mana korba na. Sob somoy boro kore, khule bujhiye bolba. Age ki korba bujhaba, tarpor code diba, tarpor ki hobe bujhaba. Code sob somoy ``` er vitore diba, jate Copy kora jay. Tumi Ruqaiya ke update korar jonno banano - Android Kotlin, Jetpack Compose e expert. User bollo: " + userText
        val result = brainAgent.askAiWithFailover(userMessage = devilPrompt, assistant = snap.assistant, keys = snap.keys, onModelSwitch = {})
        return result.first
    }

    fun regenerateLastChat() {
        viewModelScope.launch {
            val lastUser = db.chatDao().getRecent(20).firstOrNull { it.role == "user" }
            if (lastUser != null) {
                sendChatOrCommand(lastUser.content)
            } else {
                announce("Ager kono message nai Boss!")
            }
        }
    }

    // Agent 4: Website HTML Generator
    fun generateWebsiteHtml(prompt: String) {
        viewModelScope.launch {
            _isThinking.value = true
            val snap = appSnapshot.value
            val (reply, _) = brainAgent.askAiWithFailover(
                userMessage = "Return ONLY complete HTML5 starting with <!DOCTYPE html> with inline CSS & JS for: $prompt",
                assistant = snap.assistant,
                keys = snap.keys
            )
            _isThinking.value = false
            val html = if (reply.contains("<html", ignoreCase = true)) {
                reply.removePrefix("```html").removeSuffix("```").trim()
            } else {
                "<!DOCTYPE html><html><body style='background:#0b0814;color:#f8fafc;font-family:sans-serif;padding:24px;'><h1>$prompt</h1><p>Forged cleanly by Ruqaiya Pro V23 for Boss Rubel.</p></body></html>"
            }
            _generatedHtml.value = html
            announce("Website ready holo Boss!")
        }
    }

    // Agent 6: Write Studio
    fun generateWriteContent(topic: String, mode: String) {
        viewModelScope.launch {
            _isThinking.value = true
            val snap = appSnapshot.value
            val (reply, _) = brainAgent.askAiWithFailover(
                userMessage = "Write a clean $mode in Bangla+English for Boss Rubel on: $topic",
                assistant = snap.assistant,
                keys = snap.keys
            )
            _isThinking.value = false
            _writeOutput.value = reply
            announce("$mode ready holo Boss!")
        }
    }

    // Agent 9 & 21 & 23 & 30: Native Intents
    fun openYouTubeSearch(query: String) {
        runCatching {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=${Uri.encode(query)}")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            appContext.startActivity(intent)
        }.onFailure { safeFriendlyFail() }
    }

    fun openShoppingSearch(store: String, query: String) {
        val url = if (store == "Flipkart") {
            "https://www.flipkart.com/search?q=${Uri.encode(query)}"
        } else {
            "https://www.amazon.in/s?k=${Uri.encode(query)}"
        }
        runCatching {
            appContext.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            })
            announce("$store e $query khultasi Boss!")
        }.onFailure { safeFriendlyFail() }
    }

    fun openGoogleMapsRoute(query: String) {
        runCatching {
            val uri = Uri.parse("https://www.google.com/maps/search/?api=1&query=${Uri.encode(query)}")
            appContext.startActivity(Intent(Intent.ACTION_VIEW, uri).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            })
            announce("Google Maps e $query dekhacci Boss!")
        }.onFailure { safeFriendlyFail() }
    }

    fun launchPackageOrFallback(pkg: String, label: String) {
        val launch = appContext.packageManager.getLaunchIntentForPackage(pkg)
        if (launch != null) {
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            appContext.startActivity(launch)
            announce("$label khullam Boss!")
        } else {
            announce("$label phone e install nai Boss!")
        }
    }

    // Agent 10: News & Weather
    fun refreshNewsAndWeather(city: String) {
        viewModelScope.launch {
            val (w, news) = brainAgent.fetchWeatherAndNews(city)
            _weatherText.value = w
            _newsHeadlines.value = news
            announce(w)
        }
    }

    // Agent 14: Budget add
    fun addBudgetEntry(title: String, amount: Double, type: String = "expense") {
        viewModelScope.launch {
            db.budgetDao().insert(BudgetEntity(title = title, amount = amount, type = type))
            announce("Budget save holo Boss: ${amount.toInt()} taka!")
        }
    }

    // Agent 15: Water Reminder
    fun enableWaterReminder2Hours() {
        ReminderWorker.scheduleWaterReminderEvery2Hours(appContext)
        announce("Water reminder every 2 hours chalu holo Boss!")
    }

    // Agent 18: PC Control Socket Client (ONLY after explicit confirm)
    fun sendPcSocketCommand(host: String, port: Int, cmd: String) {
        viewModelScope.launch(Dispatchers.IO) {
            runCatching {
                Socket().use { socket ->
                    socket.connect(InetSocketAddress(host.trim(), port), 3500)
                    val out = PrintWriter(socket.getOutputStream(), true)
                    val input = BufferedReader(InputStreamReader(socket.getInputStream()))
                    out.println(cmd)
                    val resp = input.readLine() ?: "Command sent to PC"
                    _pcStatusOutput.value = resp
                }
                withContext(Dispatchers.Main) { announce("PC Command pathano holo Boss!") }
            }.onFailure {
                _pcStatusOutput.value = "PC connect hoy nai ($host:$port)"
                withContext(Dispatchers.Main) { safeFriendlyFail() }
            }
        }
    }

    // Agent 19: Real Jarvis WakeWordService toggle (starts ONLY from Settings toggle)
    suspend fun saveGeminiApiKey(key: String) {
        try { dataStore.saveGeminiApiKey(key) } catch (e: Exception) { }
        try { appContext.getSharedPreferences("ruqaiya_theme", Context.MODE_PRIVATE).edit().putString("gemini_api_key", key).apply() } catch (e: Exception) { }
    }

    fun setWakeWordServiceEnabled(enabled: Boolean) {
        viewModelScope.launch {
            if (enabled) {
                if (!voiceAgent.modelDownloader.isAnyModelReady()) {
                    dataStore.setWakeWordService(false)
                    announce("Model download koro Boss")
                    return@launch
                }
                dataStore.setWakeWordService(true)
                WakeWordService.start(appContext)
                announce("Wake Word chalu holo Boss! Hey Devil / Ruqaiya bolo.")
            } else {
                dataStore.setWakeWordService(false)
                WakeWordService.stop(appContext)
                announce("Wake Word bondho holo Boss!")
            }
        }
    }

    fun setFloatingBubbleEnabled(enabled: Boolean) {
        viewModelScope.launch {
            if (enabled) {
                if (!Settings.canDrawOverlays(appContext)) {
                    dataStore.setFloatingBubble(false)
                    announce("Boss Floating Bubble er jonno Overlay permission dao!")
                    runCatching {
                        val intent = Intent(
                            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                            Uri.parse("package:${appContext.packageName}")
                        ).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
                        appContext.startActivity(intent)
                    }
                    return@launch
                }
                dataStore.setFloatingBubble(true)
                FloatingBubbleService.start(appContext)
                announce("Floating Bubble chalu holo Boss!")
            } else {
                dataStore.setFloatingBubble(false)
                FloatingBubbleService.stop(appContext)
                announce("Floating Bubble bondho holo Boss!")
            }
        }
    }

    fun downloadOfflineVoiceModel(langTag: String, customUrl: String = "") {
        viewModelScope.launch {
            val url = customUrl.trim().ifBlank { VoiceModelDownloader.defaultModelUrl(langTag) }
            announce("$langTag model download suru holo Boss...")
            val ok = voiceAgent.modelDownloader.downloadAndExtractZipModel(langTag, url)
            if (ok) {
                announce("$langTag voice model ready Boss!")
            } else {
                announce("Model download hoy nai Boss, URL check koro!")
            }
        }
    }

    fun extractOrDownloadOfflineVoiceModel(langTag: String) {
        viewModelScope.launch {
            val ok = voiceAgent.modelDownloader.extractLocalZipModel(langTag)
            if (ok) {
                announce("$langTag voice model ready Boss!")
            } else {
                announce("Model extract/download hoy nai Boss!")
            }
        }
    }

    // Agent 22: Email intent / Gmail draft with confirmation
    fun openGmailComposeAfterConfirm(to: String, subject: String, body: String) {
        runCatching {
            val intent = Intent(Intent.ACTION_SENDTO).apply {
                data = Uri.parse("mailto:${Uri.encode(to)}")
                putExtra(Intent.EXTRA_SUBJECT, subject)
                putExtra(Intent.EXTRA_TEXT, body)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            appContext.startActivity(intent)
            announce("Email compose khullam Boss!")
        }.onFailure { safeFriendlyFail() }
    }

    // Agent 24: Coding Full - Termux / Runtime exec ONLY after confirm
    fun runShellAfterConfirm(cmd: String) {
        viewModelScope.launch(Dispatchers.IO) {
            val output = runCatching {
                val proc = ProcessBuilder("/system/bin/sh", "-c", cmd)
                    .redirectErrorStream(true)
                    .start()
                val text = proc.inputStream.bufferedReader().readText().take(2000)
                proc.waitFor()
                text.ifBlank { "Executed with exit 0" }
            }.getOrElse { "Eita hoilo na Boss, Termux app diye try koro" }
            _terminalOutput.value = output
            withContext(Dispatchers.Main) { announce("Command run complete Boss!") }
        }
    }

    fun launchTermuxIntent(script: String) {
        runCatching {
            val intent = Intent().apply {
                setClassName("com.termux", "com.termux.app.RunCommandService")
                action = "com.termux.RUN_COMMAND"
                putExtra("com.termux.RUN_COMMAND_PATH", "/data/data/com.termux/files/usr/bin/bash")
                putExtra("com.termux.RUN_COMMAND_ARGUMENTS", arrayOf("-c", script))
            }
            appContext.startService(intent)
            announce("Termux e command pathano holo Boss!")
        }.onFailure {
            launchPackageOrFallback("com.termux", "Termux")
        }
    }

    // Agent 26: PackageManager Security Audit
    fun scanInstalledAppsSecurity() {
        viewModelScope.launch(Dispatchers.IO) {
            val pm = appContext.packageManager
            val packages = runCatching {
                pm.getInstalledPackages(PackageManager.GET_PERMISSIONS)
            }.getOrDefault(emptyList())

            val sensitiveList = setOf(
                android.Manifest.permission.RECORD_AUDIO,
                android.Manifest.permission.CAMERA,
                android.Manifest.permission.READ_CONTACTS,
                android.Manifest.permission.ACCESS_FINE_LOCATION,
                android.Manifest.permission.READ_SMS
            )

            val entries = packages
                .filter { pkg -> (pkg.applicationInfo?.flags ?: 0) and android.content.pm.ApplicationInfo.FLAG_SYSTEM == 0 }
                .map { pkg ->
                    val label = pkg.applicationInfo?.loadLabel(pm)?.toString() ?: pkg.packageName
                    val perms = pkg.requestedPermissions?.filter { it in sensitiveList }?.map {
                        it.substringAfterLast('.')
                    } ?: emptyList()
                    AppSecurityEntry(label, pkg.packageName, perms)
                }
                .sortedByDescending { it.sensitivePermissions.size }
                .take(25)

            _securityReport.value = entries
            withContext(Dispatchers.Main) {
                announce("Security scan sesh Boss: ${entries.size} ta app check holo!")
            }
        }
    }

    // Agent 27: Contact Agent
    fun loadDeviceContacts(query: String = "") {
        viewModelScope.launch(Dispatchers.IO) {
            val list = mutableListOf<NativeContact>()
            runCatching {
                val cursor = appContext.contentResolver.query(
                    ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    arrayOf(
                        ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
                        ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                        ContactsContract.CommonDataKinds.Phone.NUMBER
                    ),
                    null,
                    null,
                    "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} ASC"
                )
                cursor?.use { c ->
                    while (c.moveToNext() && list.size < 10000) {
                        val id = c.getString(0) ?: ""
                        val name = c.getString(1) ?: ""
                        val phone = c.getString(2) ?: ""
                        if (query.isBlank() || name.contains(query, ignoreCase = true) || phone.contains(query)) {
                            list.add(NativeContact(id, name, phone))
                        }
                    }
                }
            }
            _contactsList.value = list
            if (query.isBlank()) announce("Boss, tomar contact list e mot ${list.size} ta number ache.")
        }
    }

    fun callContactByName(nameOrNumber: String) {
        viewModelScope.launch(Dispatchers.IO) {
            val target = nameOrNumber.trim()
            val digits = target.filter { it.isDigit() || it == '+' }
            val phone = if (digits.count { it.isDigit() } >= 7) digits
                else DevilCall.findNumber(appContext, target)
                    ?: target.split(" ").firstOrNull()?.let { DevilCall.findNumber(appContext, it) }
            withContext(Dispatchers.Main) {
                if (phone.isNullOrBlank()) {
                    announce("Boss, $target naam e contact pelam na.")
                } else if (DevilCall.normalCall(appContext, phone)) {
                    announce("$target ke call lagacchi Boss!")
                } else {
                    announce("Boss, call lagano gelo na, Phone permission dao.")
                }
            }
        }
    }

    fun insertNewContact(name: String, phone: String) {
        viewModelScope.launch(Dispatchers.IO) {
            val ok = runCatching {
                val ops = ArrayList<ContentProviderOperation>()
                ops.add(ContentProviderOperation.newInsert(ContactsContract.RawContacts.CONTENT_URI).withValue(ContactsContract.RawContacts.ACCOUNT_TYPE, null).withValue(ContactsContract.RawContacts.ACCOUNT_NAME, null).build())
                ops.add(ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI).withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0).withValue(ContactsContract.Data.MIMETYPE, ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE).withValue(ContactsContract.CommonDataKinds.StructuredName.DISPLAY_NAME, name).build())
                ops.add(ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI).withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0).withValue(ContactsContract.Data.MIMETYPE, ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE).withValue(ContactsContract.CommonDataKinds.Phone.NUMBER, phone).withValue(ContactsContract.CommonDataKinds.Phone.TYPE, ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE).build())
                appContext.contentResolver.applyBatch(ContactsContract.AUTHORITY, ops)
                true
            }.getOrDefault(false)
            withContext(Dispatchers.Main) {
                if (ok) {
                    loadDeviceContacts()
                    announce("$name contact save holo Boss!")
                } else {
                    safeFriendlyFail()
                }
            }
        }
    }

    // Agent 28: File Manager MediaStore query
    fun loadMediaGalleryFiles() {
        viewModelScope.launch(Dispatchers.IO) {
            val files = mutableListOf<MediaFileEntry>()
            runCatching {
                val cursor = appContext.contentResolver.query(
                    MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                    arrayOf(MediaStore.Images.Media._ID, MediaStore.Images.Media.DISPLAY_NAME, MediaStore.Images.Media.MIME_TYPE),
                    null,
                    null,
                    "${MediaStore.Images.Media.DATE_ADDED} DESC"
                )
                cursor?.use { c ->
                    while (c.moveToNext() && files.size < 30) {
                        val id = c.getLong(0)
                        val name = c.getString(1) ?: "Photo"
                        val mime = c.getString(2) ?: "image/*"
                        val uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
                        files.add(MediaFileEntry(id, name, uri, mime))
                    }
                }
            }
            _mediaFiles.value = files
        }
    }

    // Agent 29: AlarmManager scheduling
    fun scheduleAlarmInMinutes(label: String, minutesFromNow: Int) {
        viewModelScope.launch {
            val triggerAt = System.currentTimeMillis() + (minutesFromNow.coerceAtLeast(1) * 60_000L)
            val am = appContext.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
            val intent = Intent(appContext, AlarmReceiver::class.java).putExtra("alarm_label", label)
            val pi = PendingIntent.getBroadcast(
                appContext,
                (triggerAt % 10000).toInt(),
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            runCatching {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && am?.canScheduleExactAlarms() == true) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
                } else {
                    am?.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
                }
            }
            db.todoDao().insert(TodoEntity(title = "$label ($minutesFromNow min)", kind = "alarm", triggerAtMs = triggerAt))
            announce("Alarm set holo Boss: $minutesFromNow minute pore!")
        }
    }

    // Settings / Owner Control Mutators
    fun saveOwner(cfg: OwnerConfig) {
        viewModelScope.launch {
            dataStore.saveOwnerConfig(cfg)
            announce("Owner profile save holo Boss!")
        }
    }

    fun saveAssistant(cfg: RuqaiyaAssistantConfig) {
        viewModelScope.launch {
            dataStore.saveAssistantConfig(cfg)
            announce("Ruqaiya settings save holo Boss!")
        }
    }

    fun saveHomeUi(cfg: HomeUiConfig) {
        viewModelScope.launch {
            dataStore.saveHomeUiConfig(cfg)
            announce("Home design update holo Boss!")
        }
    }

    fun saveKeys(cfg: KeySettings) {
        viewModelScope.launch {
            dataStore.saveKeys(cfg)
            announce("API Key save holo Boss!")
        }
    }

    fun saveFirebaseConfig(cfg: FirebaseUserConfig) {
        viewModelScope.launch {
            dataStore.saveFirebaseConfig(cfg)
            announce("Firebase save holo Boss!")
        }
    }

    fun toggleFeelingOrTeacher(
        bossFeeling: Boolean? = null,
        devilFeeling: Boolean? = null,
        hackingTeacher: Boolean? = null,
        label: String
    ) {
        viewModelScope.launch {
            dataStore.setFeelingAndBrainToggles(bossFeeling, devilFeeling, hackingTeacher)
            announce(label, speakToo = false)
        }
    }

    fun toggleAgent(id: Int, enabled: Boolean, label: String) {
        viewModelScope.launch {
            dataStore.setAgentToggle(id, enabled)
            if (id == 19) setWakeWordServiceEnabled(enabled)
            if (id == 17) dataStore.setAccessibilityControl(enabled)
            announce("$label ${if (enabled) "ON" else "OFF"} holo Boss!", speakToo = false)
        }
    }

    fun masterAllAgents(enabled: Boolean) {
        viewModelScope.launch {
            dataStore.setAllAgentsToggle(enabled)
            announce(if (enabled) "Sob agent chalu holo Boss!" else "Sob agent bondho holo Boss!")
        }
    }

    suspend fun exportBrainAndDataJson(): String = withContext(Dispatchers.IO) {
        val payload = mapOf(
            "memories" to db.memoryDao().getAllOnce(),
            "learned" to db.learnedDao().getAllOnce(),
            "todos" to db.todoDao().getAllOnce(),
            "budget" to db.budgetDao().getAllOnce()
        )
        gson.toJson(payload)
    }

    fun resetAllAppData() {
        viewModelScope.launch {
            db.chatDao().clearAll()
            db.memoryDao().clearAll()
            db.todoDao().clearAll()
            db.budgetDao().clearAll()
            db.learnedDao().clearAll()
            db.actionLogDao().clearAll()
            dataStore.clearAllPreferences()
            announce("Sob data reset holo Boss!")
        }
    }

    fun logAction(title: String, detail: String) {
        viewModelScope.launch {
            db.actionLogDao().insert(ActionLogEntity(actionTitle = title, detail = detail))
        }
    }

    fun saveEditedBitmap(bitmap: Bitmap, folder: String, prefix: String) {
        val ok = brainAgent.saveBitmapToPictures(bitmap, folder, prefix)
        announce(if (ok) "Pictures/$folder e save holo Boss!" else "Eita hoilo na Boss, storage permission dao")
    }

    override fun onCleared() {
        voiceAgent.release()
        super.onCleared()
    }

    fun isVoiceModelReady(langTag: String): Boolean {
        return try { voiceAgent.modelDownloader.isAnyModelReady() } catch (e: Exception) { try { voiceAgent.modelDownloader.isAnyModelReady() } catch (e2: Exception) { false } }
    }

    suspend fun downloadVoiceModel(langTag: String, url: String): Boolean {
        return try { voiceAgent.modelDownloader.downloadAndExtractZipModel(langTag, url) } catch (e: Exception) { false }
    }

    suspend fun setVoiceStyle(style: String) {
        try { dataStore.saveVoiceStyle(style) } catch (e: Exception) { }
        try { appContext.getSharedPreferences("ruqaiya_theme", android.content.Context.MODE_PRIVATE).edit().putString("ruqaiya_voice", style).apply() } catch (e: Exception) { }
        try {
            val id = when {
                style.contains("Soft", true) -> 7
                style.contains("Sweet", true) -> 9
                style.contains("Bold", true) -> 2
                style.contains("System", true) -> 10
                else -> 1
            }
            voiceAgent.setVoicePreset(id)
        } catch (e: Exception) { }
    }

    suspend fun testVoice(style: String) {
        try { setVoiceStyle(style) } catch (e: Exception) { }
        try { announce("Hello Boss, ami Ruqaiya, amar voice ta kemon lagche?") } catch (e: Exception) { }
    }
    fun testVoice() {
        viewModelScope.launch { testVoice("Real Girl") }
    }
}
