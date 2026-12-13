package com.devil.ruqaiya.service

import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.BatteryManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import com.devil.ruqaiya.MainActivity
import com.devil.ruqaiya.RuqaiyaApp
import com.devil.ruqaiya.agent.BrainAgent
import com.devil.ruqaiya.agent.VoiceAgent
import com.devil.ruqaiya.data.AppDatabase
import com.devil.ruqaiya.data.ChatMessageEntity
import com.devil.ruqaiya.data.DataStoreManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/**
 * WakeWordService:
 * - Starts ONLY when Boss enables the Settings toggle (never auto-started from MainActivity.onCreate).
 * - Uses ONLY offline Vosk/Sherpa-ONNX model from filesDir/voice-models/.
 * - If model is not ready -> speaks/shows "Model download koro Boss" and STOPS cleanly (zero Google loop).
 * - On wake ("Hey Devil" / "Ruqaiya" / "Hey Boss"):
 *   speaks "Haan Boss, bolo?", listens ONE command, replies in Banglish calling user "Boss", then returns to wake mode.
 */
class WakeWordService : Service() {
    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var dataStore: DataStoreManager
    private lateinit var db: AppDatabase
    private lateinit var brainAgent: BrainAgent
    private var voiceAgent: VoiceAgent? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    @Volatile
    private var handlingCommand = false

    override fun onCreate() {
        super.onCreate()
        isRunning = true
        dataStore = DataStoreManager(applicationContext)
        db = AppDatabase.getInstance(applicationContext)
        brainAgent = BrainAgent(applicationContext, db)
        voiceAgent = VoiceAgent(applicationContext)

        acquirePartialWakeLock()
        startSilentForeground()
        startOfflineWakeListening()
        startBatteryGuardLoop()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PAUSE_FOR_BUBBLE -> {
                voiceAgent?.stopListening()
            }
            ACTION_RESUME_WAKE -> {
                if (!handlingCommand) {
                    startOfflineWakeListening()
                }
            }
        }
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun acquirePartialWakeLock() {
        val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Ruqaiya:WakeWordLock").apply {
            setReferenceCounted(false)
            runCatching { acquire(60 * 60 * 1000L) }
        }
    }

    private fun startSilentForeground() {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val pi = PendingIntent.getActivity(
            this,
            101,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notif = NotificationCompat.Builder(this, RuqaiyaApp.CHANNEL_WAKE_SERVICE)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentTitle("Ruqaiya sunche...")
            .setContentText("Hey Devil / Ruqaiya bolle jege uthbe (Offline)")
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setSilent(true)
            .setOngoing(true)
            .setContentIntent(pi)
            .build()

        val fgType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
        } else {
            0
        }
        ServiceCompat.startForeground(this, FOREGROUND_ID, notif, fgType)
    }

    private fun startOfflineWakeListening() {
        val va = voiceAgent ?: return
        va.startOfflineWakeOrCommandLoop(
            continuousWakeMode = true,
            onTranscript = { heard ->
                if (handlingCommand) return@startOfflineWakeOrCommandLoop
                val lower = heard.lowercase()
                val triggered = lower.contains("hey devil") ||
                    lower.contains("hey ruqaiya") ||
                    lower.contains("ruqaiya") ||
                    lower.contains("hey boss")

                if (triggered) {
                    onWakeWordDetected(heard)
                }
            },
            onModelNotReady = { msg ->
                Toast.makeText(applicationContext, msg, Toast.LENGTH_SHORT).show()
                serviceScope.launch {
                    dataStore.setWakeWordService(false)
                    stopSelf()
                }
            }
        )
    }

    private fun onWakeWordDetected(heard: String) {
        handlingCommand = true
        val va = voiceAgent ?: return
        // Single active recognizer guarantee: stop wake listener before prompting & listening for command
        va.stopListening()
        va.playWakeDing()
        serviceScope.launch {
            _wakeEvents.emit(heard)
        }

        va.speak("Haan Boss, bolo?") {
            va.startOfflineWakeOrCommandLoop(
                continuousWakeMode = false,
                onTranscript = { command ->
                    handleSingleCommandAndReturnToWake(command)
                },
                onModelNotReady = { msg ->
                    Toast.makeText(applicationContext, msg, Toast.LENGTH_SHORT).show()
                    handlingCommand = false
                    stopSelf()
                }
            )
        }
    }

    private fun handleSingleCommandAndReturnToWake(command: String) {
        val va = voiceAgent ?: return
        va.stopListening()
        serviceScope.launch {
            val reply = withContext(Dispatchers.IO) {
                val snap = dataStore.getSnapshotOnce()
                db.chatDao().insert(ChatMessageEntity(role = "user", content = command))
                val brainDirect = brainAgent.extractAndSaveDevilBrainMemory(command)
                val finalReply = if (brainDirect != null) {
                    brainDirect
                } else {
                    val (aiReply, modelUsed) = brainAgent.askAiWithFailover(
                        userMessage = command,
                        assistant = snap.assistant,
                        keys = snap.keys
                    )
                    db.chatDao().insert(
                        ChatMessageEntity(role = "assistant", content = aiReply, modelUsed = modelUsed)
                    )
                    aiReply
                }
                if (finalReply.contains("Boss", ignoreCase = true)) {
                    finalReply
                } else {
                    "Boss, $finalReply"
                }
            }

            va.speak(reply) {
                handlingCommand = false
                mainHandler.postDelayed({
                    if (isRunning) startOfflineWakeListening()
                }, 400L)
            }
        }
    }

    private fun startBatteryGuardLoop() {
        serviceScope.launch(Dispatchers.IO) {
            while (true) {
                delay(30_000L)
                val bm = getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
                val level = bm?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: 100
                val statusIntent = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
                val plugged = statusIntent?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0
                if (level in 1..19 && plugged == 0) {
                    dataStore.setWakeWordService(false)
                    _batteryAutoOffEvents.emit(Unit)
                    stopSelf()
                    break
                }
            }
        }
    }

    override fun onDestroy() {
        isRunning = false
        mainHandler.removeCallbacksAndMessages(null)
        voiceAgent?.release()
        runCatching {
            if (wakeLock?.isHeld == true) wakeLock?.release()
        }
        serviceScope.cancel()
        super.onDestroy()
    }

    companion object {
        private const val FOREGROUND_ID = 4023
        const val ACTION_PAUSE_FOR_BUBBLE = "com.devil.ruqaiya.PAUSE_WAKE"
        const val ACTION_RESUME_WAKE = "com.devil.ruqaiya.RESUME_WAKE"

        @Volatile
        var isRunning: Boolean = false
            private set

        private val _wakeEvents = MutableSharedFlow<String>(extraBufferCapacity = 4)
        val wakeEvents: SharedFlow<String> = _wakeEvents

        private val _batteryAutoOffEvents = MutableSharedFlow<Unit>(extraBufferCapacity = 2)
        val batteryAutoOffEvents: SharedFlow<Unit> = _batteryAutoOffEvents

        fun start(context: Context) {
            runCatching {
                val intent = Intent(context, WakeWordService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            }
        }

        fun stop(context: Context) {
            runCatching {
                context.stopService(Intent(context, WakeWordService::class.java))
            }
        }

        fun pauseIfRunning(context: Context) {
            if (!isRunning) return
            runCatching {
                context.startService(
                    Intent(context, WakeWordService::class.java).apply {
                        action = ACTION_PAUSE_FOR_BUBBLE
                    }
                )
            }
        }

        fun resumeIfRunning(context: Context) {
            if (!isRunning) return
            runCatching {
                context.startService(
                    Intent(context, WakeWordService::class.java).apply {
                        action = ACTION_RESUME_WAKE
                    }
                )
            }
        }
    }
}
