package com.devil.ruqaiya.service

import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.RectF
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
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
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.abs
import kotlin.math.sin

/**
 * Draggable Floating Bubble Overlay over other apps:
 * - 180px black circle + double neon ring
 * - Mic icon + mini waveform inside
 * - Small pill label underneath ("Idle" / "Listening..." / "Thinking...")
 * - Ring color:
 *   * Violet / Rose-Gold (#7C3AED / #E8B4A0) = Idle
 *   * Red glow (#DC2626) = Listening
 *   * Cyan (#22D3EE) = Thinking
 * - Tap bubble = one clean voice command session (no continuous loop ANR)
 */
class FloatingBubbleService : Service() {

    enum class BubbleState { IDLE, LISTENING, THINKING, SPEAKING }

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val mainHandler = Handler(Looper.getMainLooper())
    private var windowManager: WindowManager? = null
    private var bubbleView: RuqaiyaFloatingBubbleView? = null
    private var edgeView: EdgeGlowView? = null
    private var layoutParams: WindowManager.LayoutParams? = null

    private lateinit var dataStore: DataStoreManager
    private lateinit var db: AppDatabase
    private lateinit var brainAgent: BrainAgent
    private var voiceAgent: VoiceAgent? = null

    @Volatile
    private var currentState: BubbleState = BubbleState.IDLE
    @Volatile
    private var callActive: Boolean = false

    override fun onCreate() {
        super.onCreate()
        dataStore = DataStoreManager(applicationContext)
        db = AppDatabase.getInstance(applicationContext)
        brainAgent = BrainAgent(applicationContext, db)
        voiceAgent = VoiceAgent(applicationContext)

        startBubbleForeground()
        attachFloatingBubble()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // Video moto: bubble aslei nije nije suna suru, tap lagbe na
        mainHandler.postDelayed({
            if (currentState == BubbleState.IDLE) onBubbleTapped()
        }, 700L)
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun startBubbleForeground() {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val pi = PendingIntent.getActivity(
            this,
            202,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notif = NotificationCompat.Builder(this, RuqaiyaApp.CHANNEL_BUBBLE_SERVICE)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentTitle("Ruqaiya Floating Mic")
            .setContentText("Tap bubble anywhere to talk to Ruqaiya")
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
        ServiceCompat.startForeground(this, BUBBLE_NOTIF_ID, notif, fgType)
    }

    private fun attachFloatingBubble() {
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(applicationContext, "Overlay permission dao Boss!", Toast.LENGTH_SHORT).show()
            stopSelf()
            return
        }

        val wm = getSystemService(Context.WINDOW_SERVICE) as? WindowManager ?: return
        windowManager = wm

        val density = resources.displayMetrics.density
        // Exact 180px orb diameter + compact state pill directly underneath
        val orbSizePx = 120
        val pillSpacePx = (26 * density).toInt()
        val windowW = orbSizePx + 56
        val windowH = orbSizePx + pillSpacePx + 64

        val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            windowW,
            windowH,
            overlayType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = (24 * density).toInt()
            y = (220 * density).toInt()
        }
        layoutParams = params

        val view = RuqaiyaFloatingBubbleView(this, orbSizePx)
        view.setOnTouchListener(object : View.OnTouchListener {
            private var startX = 0
            private var startY = 0
            private var touchX = 0f
            private var touchY = 0f
            private var moved = false

            override fun onTouch(v: View?, event: MotionEvent): Boolean {
                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        startX = params.x
                        startY = params.y
                        touchX = event.rawX
                        touchY = event.rawY
                        moved = false
                        return true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val dx = (event.rawX - touchX).toInt()
                        val dy = (event.rawY - touchY).toInt()
                        if (abs(dx) > 10 || abs(dy) > 10) {
                            moved = true
                            params.x = startX + dx
                            params.y = startY + dy
                            runCatching { wm.updateViewLayout(view, params) }
                        }
                        return true
                    }
                    MotionEvent.ACTION_UP -> {
                        if (!moved) {
                            onBubbleTapped()
                        }
                        return true
                    }
                }
                return false
            }
        })

        bubbleView = view
        runCatching { wm.addView(view, params) }
        val edge = EdgeGlowView(this)
        val edgeParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            overlayType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        )
        edgeParams.gravity = Gravity.TOP or Gravity.START
        edgeParams.x = 0
        edgeParams.y = 0
        edgeView = edge
        runCatching { wm.addView(edge, edgeParams) }

        serviceScope.launch {
            voiceAgent?.voiceLevel?.collect { lvl ->
                bubbleView?.updateWaveLevel(lvl)
                edgeView?.updateLevel(lvl)
            }
        }
    }

    private fun onBubbleTapped() {
        val va = voiceAgent ?: return
        if (callActive) {
            // Call end tap: ekmatro ekhanei mic off hobe
            callActive = false
            va.inputSuppressed = false
            va.stopSpeaking()
            va.stopListening()
            setState(BubbleState.IDLE)
            WakeWordService.resumeIfRunning(applicationContext)
            return
        }
        callActive = true
        va.inputSuppressed = false
        WakeWordService.pauseIfRunning(applicationContext)
        setState(BubbleState.LISTENING)
        va.startSingleTapListening(
            continuousConversation = true,
            onFinalResult = { spoken ->
                if (currentState == BubbleState.SPEAKING || currentState == BubbleState.THINKING) return@startSingleTapListening
                processSpokenQuery(spoken)
            },
            onStatusMessage = { msg ->
                callActive = false
                va.inputSuppressed = false
                Toast.makeText(applicationContext, msg, Toast.LENGTH_SHORT).show()
                setState(BubbleState.IDLE)
                WakeWordService.resumeIfRunning(applicationContext)
            }
        )
    }

    private fun processSpokenQuery(spoken: String) {
        val va = voiceAgent ?: return
        if (!callActive) return
        va.inputSuppressed = true
        setState(BubbleState.THINKING)
        serviceScope.launch {
            val reply = withContext(Dispatchers.IO) {
                val snap = dataStore.getSnapshotOnce()
                db.chatDao().insert(ChatMessageEntity(role = "user", content = spoken))
                val direct = brainAgent.extractAndSaveDevilBrainMemory(spoken)
                if (direct != null) {
                    direct
                } else {
                    val (aiReply, modelUsed) = brainAgent.askAiWithFailover(
                        userMessage = spoken,
                        assistant = snap.assistant,
                        keys = snap.keys
                    )
                    db.chatDao().insert(
                        ChatMessageEntity(role = "assistant", content = aiReply, modelUsed = modelUsed)
                    )
                    if (aiReply.contains("Boss", ignoreCase = true)) aiReply else "Boss, $aiReply"
                }
            }
            if (!callActive) return@launch
            setState(BubbleState.SPEAKING)
            va.speak(reply) {
                // Or awaj er sesh echo ta par hote dao, tarpor suno. Mic restart hobe na.
                mainHandler.postDelayed({
                    if (callActive) {
                        va.inputSuppressed = false
                        setState(BubbleState.LISTENING)
                    }
                }, 700L)
            }
        }
    }

    private fun setState(state: BubbleState) {
        currentState = state
        mainHandler.post {
            bubbleView?.setBubbleState(state)
            edgeView?.setEdgeState(state)
        }
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        voiceAgent?.release()
        runCatching {
            bubbleView?.let { windowManager?.removeViewImmediate(it) }
            edgeView?.let { windowManager?.removeViewImmediate(it) }
        }
        bubbleView = null
        serviceScope.cancel()
        super.onDestroy()
    }

    private class RuqaiyaFloatingBubbleView(
        context: Context,
        private val orbDiameterPx: Int
    ) : View(context) {
        private var state: BubbleState = BubbleState.IDLE
        private var waveLevel: Float = 0.2f
        private var phase: Float = 0f
        private val density = context.resources.displayMetrics.density

        private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0B0814")
            style = Paint.Style.FILL
        }
        private val outerRingPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 6f
        }
        private val innerRingPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 3f
        }
        private val micPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            style = Paint.Style.FILL
        }
        private val micStrokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            style = Paint.Style.STROKE
            strokeWidth = 3.5f
            strokeCap = Paint.Cap.ROUND
        }
        private val wavePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 3.5f
            strokeCap = Paint.Cap.ROUND
        }
        private val pillBgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#EE1A1230")
            style = Paint.Style.FILL
        }
        private val pillBorderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 2f
        }
        private val pillTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textAlign = Paint.Align.CENTER
            textSize = 10f * density
            isFakeBoldText = true
        }

        private val ticker = object : Runnable {
            override fun run() {
                phase += 0.25f
                invalidate()
                postDelayed(this, 60L)
            }
        }

        init {
            setLayerType(LAYER_TYPE_SOFTWARE, null)
            post(ticker)
        }

        override fun onDetachedFromWindow() {
            removeCallbacks(ticker)
            super.onDetachedFromWindow()
        }

        fun setBubbleState(next: BubbleState) {
            state = next
            invalidate()
        }

        fun updateWaveLevel(level: Float) {
            waveLevel = level.coerceIn(0.1f, 1f)
        }

        override fun onDraw(canvas: Canvas) {
            val cx = width / 2f
            val r = (orbDiameterPx / 2f) - 8f
            val cy = r + 34f

            val (outerColor, innerColor, pillLabel) = when (state) {
                BubbleState.IDLE -> Triple(Color.parseColor("#00BFFF"), Color.parseColor("#7DF9FF"), "Idle")
                BubbleState.LISTENING -> Triple(Color.parseColor("#00E5FF"), Color.parseColor("#B3F5FF"), "Listening...")
                BubbleState.THINKING -> Triple(Color.parseColor("#2979FF"), Color.parseColor("#82B1FF"), "Thinking...")
                BubbleState.SPEAKING -> Triple(Color.parseColor("#00BFFF"), Color.parseColor("#7DF9FF"), "Speaking...")
            }

            val pulse = if (state == BubbleState.LISTENING || state == BubbleState.SPEAKING) maxOf(waveLevel, 0.45f + 0.35f * abs(sin(phase * 1.7f))) else 0.25f
            val rr = r * (1f + pulse * 0.045f * abs(sin(phase)))
            outerRingPaint.color = outerColor
            outerRingPaint.setShadowLayer(26f, 0f, 0f, outerColor)
            for (i in 0..2) {
                val grow = ((phase * 9f + i * 15f) % 45f)
                outerRingPaint.alpha = ((1f - grow / 45f) * 150f * pulse).toInt().coerceIn(0, 255)
                outerRingPaint.strokeWidth = 3f
                canvas.drawCircle(cx, cy, rr + 5f + grow, outerRingPaint)
            }
            outerRingPaint.strokeWidth = 6f
            canvas.drawCircle(cx, cy, rr - 2f, bgPaint)

            // Double neon glowing rings
            outerRingPaint.color = outerColor
            outerRingPaint.alpha = 205
            canvas.drawCircle(cx, cy, rr, outerRingPaint)

            innerRingPaint.color = innerColor
            innerRingPaint.alpha = 240
            canvas.drawCircle(cx, cy, rr - 9f, innerRingPaint)

            micPaint.color = outerColor
            micPaint.setShadowLayer(18f, 0f, 0f, outerColor)
            micStrokePaint.color = outerColor
            // Mic icon + mini waveform inside orb
            val micW = r * 0.16f
            val micH = r * 0.52f
            val micTop = cy - r * 0.54f
            canvas.drawRoundRect(
                cx - micW,
                micTop,
                cx + micW,
                micTop + micH * 1.15f,
                micW,
                micW,
                micPaint
            )
            canvas.drawArc(
                cx - micW * 2.1f,
                micTop + micH * 0.42f,
                cx + micW * 2.1f,
                micTop + micH * 1.55f,
                0f,
                180f,
                false,
                micStrokePaint
            )

            canvas.drawLine(cx, cy + r * 0.27f, cx, cy + r * 0.42f, micStrokePaint)
            canvas.drawLine(cx - micW * 1.5f, cy + r * 0.42f, cx + micW * 1.5f, cy + r * 0.42f, micStrokePaint)
            wavePaint.color = Color.parseColor("#FF2E9E")
            wavePaint.setShadowLayer(12f, 0f, 0f, Color.parseColor("#FF2E9E"))
            val bars = 5
            val barSpacing = r * 0.19f
            val startBarX = cx - ((bars - 1) * barSpacing) / 2f
            val baseWaveY = cy + r * 0.66f
            for (i in 0 until bars) {
                val ampBoost = if (state == BubbleState.IDLE) 0.35f else maxOf(waveLevel, 0.5f + 0.4f * abs(sin(phase * 1.3f)))
                val h = (r * 0.07f) * (0.4f + abs(sin(phase + i * 0.9f)) * ampBoost * 1.6f)
                val bx = startBarX + i * barSpacing
                canvas.drawLine(bx, baseWaveY - h, bx, baseWaveY + h, wavePaint)
            }

            // Small pill label underneath the 180px orb
            val pillTop = cy + r + 16f
            val pillBottom = height - 4f
            val textW = pillTextPaint.measureText(pillLabel)
            val pillHalfW = (textW / 2f + 12f * density).coerceAtMost(width / 2f - 4f)
            val pillRect = RectF(cx - pillHalfW, pillTop, cx + pillHalfW, pillBottom)
            val corner = (pillBottom - pillTop) / 2f

            canvas.drawRoundRect(pillRect, corner, corner, pillBgPaint)
            pillBorderPaint.color = outerColor
            canvas.drawRoundRect(pillRect, corner, corner, pillBorderPaint)

            val baselineY = pillRect.centerY() - ((pillTextPaint.descent() + pillTextPaint.ascent()) / 2f)
            canvas.drawText(pillLabel, cx, baselineY, pillTextPaint)
        }
    }

    private class EdgeGlowView(context: Context) : View(context) {
        private var level: Float = 0f
        private var edgeState: BubbleState = BubbleState.IDLE
        private var phase: Float = 0f
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            color = Color.parseColor("#00BFFF")
        }
        private val ticker = object : Runnable {
            override fun run() { phase += 0.3f; invalidate(); postDelayed(this, 60L) }
        }
        init { setLayerType(LAYER_TYPE_SOFTWARE, null); post(ticker) }
        override fun onDetachedFromWindow() { removeCallbacks(ticker); super.onDetachedFromWindow() }
        fun updateLevel(l: Float) { level = l.coerceIn(0f, 1f) }
        fun setEdgeState(s: BubbleState) { edgeState = s; invalidate() }
        override fun onDraw(canvas: Canvas) {
            val active = edgeState == BubbleState.LISTENING || edgeState == BubbleState.SPEAKING
            val amt = if (active) maxOf(level, 0.45f + 0.3f * abs(sin(phase))) else 0.12f
            paint.setShadowLayer(38f, 0f, 0f, Color.parseColor("#00BFFF"))
            for (i in 0..2) {
                paint.alpha = ((0.55f - i * 0.16f) * amt * 255f).toInt().coerceIn(0, 255)
                paint.strokeWidth = 5f + i * 9f
                val inset = 3f + i * 7f
                canvas.drawRoundRect(inset, inset, width - inset, height - inset, 42f, 42f, paint)
            }
        }
    }

    companion object {
        private const val BUBBLE_NOTIF_ID = 4024

        fun start(context: Context) {
            runCatching {
                val intent = Intent(context, FloatingBubbleService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            }
        }

        fun stop(context: Context) {
            runCatching {
                context.stopService(Intent(context, FloatingBubbleService::class.java))
            }
        }
    }
}
