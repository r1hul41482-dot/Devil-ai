package com.devil.ruqaiya.agent

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.hardware.camera2.CameraManager
import android.media.*
import android.os.Handler
import android.os.Looper
import android.util.Base64
import androidx.core.content.ContextCompat
import android.content.Intent
import com.devil.ruqaiya.service.LiveVoiceService
import com.devil.ruqaiya.service.RuqaiyaAccessibilityService
import okhttp3.*
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

class GeminiLiveAgent(private val context: Context) {
    private val client = OkHttpClient.Builder().pingInterval(20, TimeUnit.SECONDS).build()
    private val main = Handler(Looper.getMainLooper())
    private var ws: WebSocket? = null
    private var record: AudioRecord? = null
    private var track: AudioTrack? = null
    val running = AtomicBoolean(false)
    @Volatile var busy = false
    @Volatile var muted = false
    companion object { @Volatile var active: GeminiLiveAgent? = null }
    var onStatus: ((String) -> Unit)? = null

    fun applyMute(m: Boolean) {
        muted = m
        if (m) ws?.send(JSONObject().put("realtimeInput", JSONObject().put("audioStreamEnd", true)).toString())
        onStatus?.invoke(if (m) "Mic mute Boss" else "Mic on Boss, shunchi")
    }

    fun toggle(apiKey: String) { if (running.get()) stop("Live bondho Boss") else start(apiKey) }

    fun start(apiKey: String, model: String = "models/gemini-4-live") {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            onStatus?.invoke("Mic permission dao Boss"); return
        }
        running.set(true); busy = false; muted = false; active = this
        runCatching { context.startForegroundService(Intent(context, LiveVoiceService::class.java)) }
        onStatus?.invoke("Ruqaiya Live connect hocche Boss...")
        val req = Request.Builder().url(
            "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=" + apiKey.trim()
        ).build()
        ws = client.newWebSocket(req, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) { webSocket.send(setupJson(model).toString()) }
            override fun onMessage(webSocket: WebSocket, text: String) { handle(text) }
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                stop("Live fail Boss: " + (runCatching { response?.body?.string() }.getOrNull()?.take(160) ?: t.message ?: response?.code))
            }
            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) { if (running.get()) stop("Live bondho Boss: $code $reason") }
        })
    }

    fun stop(msg: String? = null) {
        if (!running.getAndSet(false) && ws == null) return
        runCatching { record?.stop(); record?.release() }; record = null
        runCatching { track?.pause(); track?.flush(); track?.release() }; track = null
        runCatching { ws?.close(1000, "bye") }; ws = null
        if (active === this) active = null
        runCatching { context.stopService(Intent(context, LiveVoiceService::class.java)) }
        msg?.let { main.post { onStatus?.invoke(it) } }
    }

    private fun tool(name: String, desc: String, vararg props: Pair<String, String>): JSONObject {
        val p = JSONObject(); val req = JSONArray()
        for ((k, t) in props) { p.put(k, JSONObject().put("type", t)); req.put(k) }
        return JSONObject().put("name", name).put("description", desc)
            .put("parameters", JSONObject().put("type", "OBJECT").put("properties", p).put("required", req))
    }

    private fun setupJson(model: String): JSONObject {
        val tools = JSONArray()
            .put(tool("open_app", "Open an Android app by English name like whatsapp, youtube, facebook, gallery, settings", "name" to "STRING"))
            .put(tool("whatsapp_search", "Open WhatsApp and search a contact name, does not send anything", "name" to "STRING"))
            .put(tool("tap_text", "Tap visible text or button on current screen", "text" to "STRING"))
            .put(tool("type_text", "Type text into the focused or first editable field, does not send", "text" to "STRING"))
            .put(tool("scroll", "Scroll screen, direction down or up", "direction" to "STRING"))
            .put(tool("read_screen", "Read visible texts on current screen"))
            .put(tool("press_back", "Press Android back"))
            .put(tool("press_home", "Press Android home"))
            .put(tool("torch", "Turn flashlight on or off", "on" to "BOOLEAN"))
            .put(tool("wait", "Wait seconds for an app or screen to load", "seconds" to "NUMBER"))
        val sys = "Tumi Ruqaiya, Boss Robel er full phone agent. Boss Bangla/Banglish e kotha bole, tumi oivabei choto kore bolo. " +
            "Phone e kono kaj chaile obossoi tool call koro, sudhu mukhe bolo na je korecho. Tool result na paowa porjonto kaj hoise bolo na. " +
            "Boro kaj venge venge ekta ekta tool diye koro, dorkar hole read_screen diye dekho screen e ki ache. " +
            "Message pathano, call kora, taka, delete: age Boss er kache confirm nao, tarpor koro. App er nam tool e English e dao."
        return JSONObject().put("setup", JSONObject()
            .put("model", model.ifBlank { "models/gemini-4-live" })
            .put("generationConfig", JSONObject()
                .put("responseModalities", JSONArray().put("AUDIO"))
)
            .put("systemInstruction", JSONObject().put("parts", JSONArray().put(JSONObject().put("text", sys))))
            .put("tools", JSONArray().put(JSONObject().put("functionDeclarations", tools)))
            .put("inputAudioTranscription", JSONObject())
            .put("outputAudioTranscription", JSONObject()))
    }

    private fun handle(text: String) {
        val root = runCatching { JSONObject(text) }.getOrNull() ?: return
        if (root.has("setupComplete")) {
            main.post { onStatus?.invoke("Ruqaiya Live shunchi Boss, bolo") }
            startMic(); startSpeaker(); return
        }
        root.optJSONObject("toolCall")?.optJSONArray("functionCalls")?.let { calls ->
            busy = true
            ws?.send(JSONObject().put("realtimeInput", JSONObject().put("audioStreamEnd", true)).toString())
            main.post { onStatus?.invoke("Kaj kortesi Boss, ekhon kotha sunbo na...") }
            Thread {
                val responses = JSONArray()
                for (i in 0 until calls.length()) {
                    val c = calls.getJSONObject(i)
                    val result = execute(c.optString("name"), c.optJSONObject("args") ?: JSONObject())
                    responses.put(JSONObject().put("id", c.optString("id")).put("name", c.optString("name"))
                        .put("response", JSONObject().put("result", result)))
                }
                ws?.send(JSONObject().put("toolResponse",
                    JSONObject().put("functionResponses", responses)).toString())
            }.start()
        }
        val sc = root.optJSONObject("serverContent") ?: return
        if (sc.optBoolean("turnComplete") && busy) {
            busy = false
            main.post { onStatus?.invoke("Kaj sesh Boss, abar shunchi bolo") }
        }
        if (sc.optBoolean("interrupted")) runCatching { track?.pause(); track?.flush(); track?.play() }
        sc.optJSONObject("inputTranscription")?.optString("text")?.takeIf { it.isNotBlank() }
            ?.let { t -> main.post { onStatus?.invoke("Boss: $t") } }
        val parts = sc.optJSONObject("modelTurn")?.optJSONArray("parts") ?: return
        for (i in 0 until parts.length()) {
            val data = parts.getJSONObject(i).optJSONObject("inlineData")?.optString("data")
            if (!data.isNullOrBlank()) {
                val pcm = Base64.decode(data, Base64.DEFAULT)
                track?.write(pcm, 0, pcm.size)
            }
        }
    }

    private fun onMain(block: () -> String): String {
        var out = "fail"; val latch = CountDownLatch(1)
        main.post { out = runCatching(block).getOrElse { "error: " + it.message }; latch.countDown() }
        latch.await(3, TimeUnit.SECONDS); return out
    }

    private fun execute(name: String, args: JSONObject): String {
        if (name == "wait") { Thread.sleep((args.optDouble("seconds", 1.0) * 1000).toLong().coerceIn(200, 8000)); return "waited" }
        if (name == "torch") return runCatching {
            val cm = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
            cm.setTorchMode(cm.cameraIdList[0], args.optBoolean("on")); "torch ok"
        }.getOrElse { "torch fail" }
        val svc = RuqaiyaAccessibilityService.instance ?: return "Accessibility OFF ache Boss, ON korte bolo"
        return onMain {
            when (name) {
                "open_app" -> if (svc.openAppByName(args.optString("name"))) "opened " + args.optString("name") else "app pelam na"
                "whatsapp_search" -> if (svc.openWhatsAppAndSearchName(args.optString("name"))) "whatsapp search khullam" else "whatsapp khullona"
                "tap_text" -> if (svc.tapText(args.optString("text"))) "tapped " + args.optString("text") else "lekha ta screen e nai"
                "type_text" -> if (svc.typeText(args.optString("text"))) "likhlam, pathai nai" else "lekhar jayga pelam na"
                "scroll" -> { if (args.optString("direction") == "up") svc.scrollBackward() else svc.scrollForward(); "scrolled" }
                "read_screen" -> svc.screenTexts().joinToString(" | ").ifBlank { "screen faka" }
                "press_back" -> { svc.pressBack(); "back" }
                "press_home" -> { svc.pressHome(); "home" }
                else -> "unknown tool"
            }
        }
    }

    private fun startMic() {
        val min = AudioRecord.getMinBufferSize(16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val rec = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, 16000,
            AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, maxOf(min, 6400))
        record = rec; rec.startRecording()
        Thread {
            val buf = ByteArray(3200)
            while (running.get()) {
                val n = rec.read(buf, 0, buf.size)
                if (n > 0 && !busy && !muted) {
                    val b64 = Base64.encodeToString(buf.copyOf(n), Base64.NO_WRAP)
                    ws?.send(JSONObject().put("realtimeInput", JSONObject().put("audio",
                        JSONObject().put("data", b64).put("mimeType", "audio/pcm;rate=16000"))).toString())
                }
            }
        }.start()
    }

    private fun startSpeaker() {
        val min = AudioTrack.getMinBufferSize(24000, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)
        track = AudioTrack.Builder()
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setAudioFormat(AudioFormat.Builder().setSampleRate(24000)
                .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
            .setBufferSizeInBytes(maxOf(min, 9600)).setTransferMode(AudioTrack.MODE_STREAM).build()
        track?.play()
    }
}
