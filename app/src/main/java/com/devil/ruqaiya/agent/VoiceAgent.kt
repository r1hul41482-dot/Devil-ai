package com.devil.ruqaiya.agent

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.ToneGenerator
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import org.json.JSONObject
import org.vosk.Model
import org.vosk.Recognizer
import java.util.Locale
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.sqrt

data class VoicePreset(
    val id: Int,
    val name: String,
    val pitch: Float,
    val rate: Float,
    val localeTag: String
)

val TEN_VOICE_PRESETS = listOf(
    VoicePreset(1, "Real Meye", 1.3f, 0.92f, "bn-BD"),
    VoicePreset(2, "Meye2", 1.5f, 1.1f, "bn-BD"),
    VoicePreset(3, "Chele", 0.7f, 1.0f, "bn-BD"),
    VoicePreset(4, "Chele2", 0.5f, 0.95f, "bn-BD"),
    VoicePreset(5, "Robot", 0.3f, 0.86f, "en-IN"),
    VoicePreset(6, "Cartoon", 1.8f, 1.37f, "bn-BD"),
    VoicePreset(7, "Slow Sweet", 1.2f, 0.78f, "bn-BD"),
    VoicePreset(8, "Fast", 1.0f, 1.59f, "bn-BD"),
    VoicePreset(9, "Bangla Meye", 1.2f, 1.0f, "bn-BD"),
    VoicePreset(10, "English Meye", 1.3f, 1.0f, "en-IN")
)

/**
 * Thread-safe VoiceAgent:
 * - Uses offline Vosk / Sherpa-ONNX model from filesDir/voice-models/bn & /en.
 * - Never falls back to Google SpeechRecognizer in a continuous auto-restart loop (prevents ANR + beep).
 * - Google SpeechRecognizer is allowed ONLY for ONE single manual tap session.
 * - Single active recognizer at a time (synchronized; stops old instance before starting new).
 * - All model loading & AudioRecord runs strictly on Dispatchers.IO.
 */
class VoiceAgent(private val context: Context) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val bgScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    val modelDownloader = VoiceModelDownloader(context.applicationContext)

    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private val recognizerLock = Any()

    // Single-tap Google SpeechRecognizer instance (NEVER continuous auto-restart)
    private var singleTapRecognizer: SpeechRecognizer? = null

    // Offline AudioRecord job (Vosk / Sherpa-ONNX)
    private var offlineListenJob: Job? = null
    private var activeAudioRecord: AudioRecord? = null
    @Volatile var continuousWakeActive: Boolean = false
    private val cachedVoskModels = mutableMapOf<String, Model>()
    private val activeSessionFlag = AtomicBoolean(false)

    private val _isListening = MutableStateFlow(false)
    val isListening: StateFlow<Boolean> = _isListening

    private val _isSpeaking = MutableStateFlow(false)
    val isSpeaking: StateFlow<Boolean> = _isSpeaking

    private val _isMuted = MutableStateFlow(false)
    val isMuted: StateFlow<Boolean> = _isMuted

    private val _partialText = MutableStateFlow("")
    val partialText: StateFlow<String> = _partialText

    private val _voiceLevel = MutableStateFlow(0f)
    val voiceLevel: StateFlow<Float> = _voiceLevel

    
    fun setVoicePreset(index: Int) { if (index in TEN_VOICE_PRESETS.indices) { currentVoiceId = index } }
    fun setVoicePresetByName(name: String) {
        // name theke index ber koro - id Int holeo, name diye match koro
        val idx = TEN_VOICE_PRESETS.indexOfFirst { it.toString().contains(name, ignoreCase = true) }
        if (idx >= 0) currentVoiceId = idx
    }
    var currentVoiceId: Int = 1
    var currentSpeedMultiplier: Float = 1.0f
    var currentLanguage: String = "Auto"

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) {
                        _isSpeaking.value = true
                    }

                    override fun onDone(utteranceId: String?) {
                        _isSpeaking.value = false
                    }

                    @Deprecated("Deprecated in Java")
                    override fun onError(utteranceId: String?) {
                        _isSpeaking.value = false
                    }
                })
            }
        }
    }

    fun cleanTextForTts(raw: String): String {
        val noEmoji = raw.replace(Regex("[\\p{So}\\p{Cn}\\u200D\\uFE0F]"), " ")
        val noMarkdown = noEmoji.replace(Regex("[*#_~`|<>\\[\\]]"), " ")
        return noMarkdown.replace(Regex("\\.{3,}"), ".").replace(Regex("\\s+"), " ").trim()
    }

    fun speak(rawText: String, onDone: (() -> Unit)? = null) {
        val clean = cleanTextForTts(rawText)
        if (clean.isBlank() || !ttsReady) {
            onDone?.invoke()
            return
        }
        val preset = TEN_VOICE_PRESETS.find { it.id == currentVoiceId } ?: TEN_VOICE_PRESETS.first()
        val locale = when {
            currentLanguage == "English" || preset.localeTag == "en-IN" -> Locale("en", "IN")
            else -> Locale("bn", "BD")
        }
        val uttId = "ruq_${System.currentTimeMillis()}"
        mainHandler.post {
            runCatching {
                val res = tts?.setLanguage(locale)
                if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                    tts?.setLanguage(Locale("en", "IN"))
                }
                tts?.setPitch(preset.pitch)
                tts?.setSpeechRate((preset.rate * currentSpeedMultiplier).coerceIn(0.4f, 2.0f))
                if (onDone != null) {
                    tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                        override fun onStart(id: String?) {
                            _isSpeaking.value = true
                        }

                        override fun onDone(id: String?) {
                            _isSpeaking.value = false
                            if (id == uttId) mainHandler.post { onDone() }
                        }

                        @Deprecated("Deprecated in Java")
                        override fun onError(id: String?) {
                            _isSpeaking.value = false
                            if (id == uttId) mainHandler.post { onDone() }
                        }
                    })
                }
                tts?.speak(clean, TextToSpeech.QUEUE_FLUSH, null, uttId)
            }.onFailure {
                onDone?.invoke()
            }
        }
    }

    fun stopSpeaking() {
        mainHandler.post {
            runCatching { tts?.stop() }
            _isSpeaking.value = false
        }
    }

    @Volatile var inputSuppressed: Boolean = false

    fun setMuted(muted: Boolean) {
        _isMuted.value = muted
        if (liveAgent.running.get()) { liveAgent.applyMute(muted); return }
        if (muted) stopListening()
    }

    fun stopLive() {
        liveAgent.stop("Live bondho Boss")
        _isListening.value = false
    }

    fun playWakeDing() {
        runCatching {
            val tone = ToneGenerator(AudioManager.STREAM_MUSIC, 65)
            tone.startTone(ToneGenerator.TONE_PROP_BEEP, 130)
            mainHandler.postDelayed({ runCatching { tone.release() } }, 220)
        }
    }

    /**
     * Offline recognition loop using ONLY Vosk / Sherpa-ONNX model files in filesDir/voice-models/.
     * If model is NOT ready -> speaks/shows "Model download koro Boss" and STOPS.
     * Never falls back to Google SpeechRecognizer in a loop!
     */
    fun startOfflineWakeOrCommandLoop(
        continuousWakeMode: Boolean,
        onTranscript: (String) -> Unit,
        onModelNotReady: (String) -> Unit,
        wakeMode: Boolean = continuousWakeMode
    ) {
        continuousWakeActive = wakeMode
        if (_isMuted.value) return
        val hasMicPerm = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
        if (!hasMicPerm) {
            onModelNotReady("Mic permission dao Boss!")
            return
        }

        // Stop any existing instance before starting new one
        stopListening()

        bgScope.launch {
            val preferred = if (currentLanguage == "English") "en" else "bn"
            val resolved = modelDownloader.resolveBestReadyModel(preferred)
            if (resolved is OfflineModelResolution.NotReady) {
                val msg = "Model download koro Boss"
                mainHandler.post {
                    speak(msg)
                    onModelNotReady(msg)
                }
                return@launch
            }

            startOfflineAudioWorker(
                resolution = resolved,
                continuous = continuousWakeMode,
                onTranscript = onTranscript,
                onModelNotReady = onModelNotReady
            )
        }
    }

    private fun startOfflineAudioWorker(
        resolution: OfflineModelResolution,
        continuous: Boolean,
        onTranscript: (String) -> Unit,
        onModelNotReady: (String) -> Unit
    ) {
        synchronized(recognizerLock) {
            activeSessionFlag.set(true)
            offlineListenJob = bgScope.launch {
                val sampleRate = 16000
                val minBuf = AudioRecord.getMinBufferSize(
                    sampleRate,
                    AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT
                ).coerceAtLeast(4096)

                val voskRecognizers = mutableMapOf<String, Recognizer>()
                val voskGrammar = mutableMapOf<String, Recognizer>()
                val sherpaSessions = mutableMapOf<String, SherpaReflectionSession>()
                var recordRef: AudioRecord? = null
                try {
                    val record = AudioRecord(
                        MediaRecorder.AudioSource.VOICE_RECOGNITION, sampleRate,
                        AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, minBuf * 16
                    )
                    if (record.state != AudioRecord.STATE_INITIALIZED) {
                        record.release()
                        mainHandler.post { onModelNotReady("Mic busy ache Boss") }
                        return@launch
                    }
                    recordRef = record
                    runCatching { android.media.audiofx.NoiseSuppressor.create(record.audioSessionId)?.enabled = true }
                    runCatching { android.media.audiofx.AutomaticGainControl.create(record.audioSessionId)?.enabled = false }
                    runCatching { android.media.audiofx.AcousticEchoCanceler.create(record.audioSessionId)?.enabled = true }
                    activeAudioRecord = record
                    record.startRecording()
                    _isListening.value = true
                    _partialText.value = ""
                    for (lang in if (currentLanguage == "English") listOf("en") else listOf("bn")) {
                        when (val r = modelDownloader.resolveModelForLanguage(lang)) {
                            is OfflineModelResolution.SherpaZipformer ->
                                SherpaReflectionSession.createOrNull(r, sampleRate)?.let { sherpaSessions[lang] = it }
                            is OfflineModelResolution.VoskModelDir ->
                                runCatching { val m = synchronized(cachedVoskModels) { cachedVoskModels.getOrPut(lang) { Model(r.rootDir.absolutePath) } }; voskRecognizers[lang] = Recognizer(m, sampleRate.toFloat())
                                val grammar = "[\"টর্চ জ্বালাও\",\"টর্চ বন্ধ করো\",\"হোয়াটসঅ্যাপ খোলো\",\"ইউটিউব খোলো\",\"ক্যামেরা খোলো\",\"স্ক্রিন পড়ো\",\"উপরে যাও\",\"নিচে যাও\",\"কল করো\",\"মেসেজ পাঠাও\",\"ব্যাটারি কত\",\"কয়টা বাজে\",\"আজ তারিখ কত\",\"ওয়াইফাই চালু করো\",\"ব্লুটুথ চালু করো\",\"[unk]\"]"
                                runCatching { voskGrammar[lang] = Recognizer(m, sampleRate.toFloat(), grammar) } }
                            is OfflineModelResolution.NotReady -> Unit
                        }
                    }
                    if (voskRecognizers.isEmpty() && sherpaSessions.isEmpty()) {
                        mainHandler.post { speak("Model download koro Boss"); onModelNotReady("Model download koro Boss") }
                        return@launch
                    }
                    val shortBuf = ShortArray(1600)
                    val byteBuf = ByteArray(3200)
                    var speechHeardAt = 0L
                    var pendingText = ""
                    var pendingAt = 0L
                    var lastLoudAt = System.currentTimeMillis()
                    while (isActive && activeSessionFlag.get() && !_isMuted.value) {
                        val readShorts = record.read(shortBuf, 0, shortBuf.size)
                        if (readShorts <= 0) continue
                        var sumSq = 0.0
                        for (i in 0 until readShorts) {
                            val boosted = (shortBuf[i] * 3 / 2).coerceIn(-32768, 32767)
                            shortBuf[i] = boosted.toShort()
                            val v = boosted / 32768.0
                            sumSq += v * v
                            byteBuf[i * 2] = (boosted and 0xFF).toByte()
                            byteBuf[i * 2 + 1] = ((boosted shr 8) and 0xFF).toByte()
                        }
                        if (inputSuppressed) {
                            voskRecognizers.values.forEach { runCatching { it.reset() } }
                            sherpaSessions.values.forEach { runCatching { it.reset() } }
                            _voiceLevel.value = 0f
                            _partialText.value = ""
                            speechHeardAt = 0L
                            lastLoudAt = System.currentTimeMillis()
                            continue
                        }
                        val rms = sqrt(sumSq / readShorts).toFloat()
                        _voiceLevel.value = (rms * 3f).coerceIn(0f, 1f)
                        val now = System.currentTimeMillis()
                        if (rms > 0.09f) { if (speechHeardAt == 0L) speechHeardAt = now; lastLoudAt = now }
                        var finalText = ""
                        for ((lang, rec) in voskRecognizers) {
                            if (rec.acceptWaveForm(byteBuf, readShorts * 2)) {
                                val t = runCatching { JSONObject(rec.result).optString("text").trim() }.getOrDefault("")
                                if (finalText.isBlank() && t.isNotBlank()) finalText = t
                            } else {
                                val partial = runCatching { JSONObject(rec.partialResult).optString("partial").trim() }.getOrDefault("")
                                if (partial.length > _partialText.value.length) _partialText.value = partial
                            }
                        }
                        for ((lang, rec) in voskGrammar) {
                            if (rec.acceptWaveForm(byteBuf, readShorts * 2)) {
                                val g = runCatching { JSONObject(rec.result).optString("text").trim() }.getOrDefault("")
                                if (g.isNotBlank() && !g.contains("[unk]")) { finalText = g; pendingText = "" }
                            }
                        }
                        for ((lang, session) in sherpaSessions) {
                            val (endpoint, t) = session.acceptAndDecode(shortBuf, readShorts, sampleRate)
                            if (t.isNotBlank()) _partialText.value = t
                            if (endpoint && t.isNotBlank()) {
                                if (finalText.isBlank() && t.isNotBlank()) finalText = t
                                session.reset()
                            }
                        }
                        if (finalText.isNotBlank()) {
                            pendingText = (pendingText + " " + finalText).trim()
                            pendingAt = now
                            _partialText.value = pendingText
                        }
                        if (pendingText.isNotBlank() && now - lastLoudAt > 1200L && now - pendingAt > 700L) {
                            val full = pendingText
                            pendingText = ""
                            speechHeardAt = 0L
                            if (full.length >= 3) {
                                mainHandler.post { onTranscript(full) }
                            } else {
                                mainHandler.post { speak("Bujhlam na Boss, abar bolo") }
                            }
                            if (!continuous) break
                        } else if (!continuous && speechHeardAt == 0L && now - lastLoudAt > 10000L) {
                            mainHandler.post { onModelNotReady("Sunte pelam na Boss, abar bolo") }
                            break
                        } else if (!continuous && speechHeardAt > 0L && now - lastLoudAt > 2500L) {
                            mainHandler.post { speak("Bujhlam na Boss, abar bolo"); onModelNotReady("Bujhlam na Boss, abar bolo") }
                            break
                        }
                    }
                } catch (e: Throwable) {
                    mainHandler.post { onModelNotReady("Mic error Boss: " + (e.message ?: e.javaClass.simpleName)) }
                } finally {
                    _isListening.value = false
                    _voiceLevel.value = 0f
                    runCatching { recordRef?.stop(); recordRef?.release() }
                    if (activeAudioRecord === recordRef) activeAudioRecord = null
                    voskRecognizers.values.forEach { runCatching { it.close() } }
                    voskGrammar.values.forEach { runCatching { it.close() } }
                    sherpaSessions.values.forEach { runCatching { it.release() } }
                }
            }
        }
    }

    /**
     * Allowed ONLY for ONE single manual tap session (no continuous loop, no auto-restart on error).
     * Tries offline model first if ready; otherwise runs one single-tap Google SpeechRecognizer shot.
     */
    var geminiKeyProvider: () -> String = { "" }
    var liveModelProvider: () -> String = { "models/gemini-4-live" }
    val liveAgent by lazy { GeminiLiveAgent(context) }

    fun startSingleTapListening(
        onFinalResult: (String) -> Unit,
        onStatusMessage: ((String) -> Unit)? = null,
        continuousConversation: Boolean = false
    ) {
        if (_isMuted.value) {
            _isMuted.value = false
        }

        val liveKey = geminiKeyProvider().trim()
        if (liveKey.isNotBlank()) {
            if (liveAgent.running.get()) {
                onStatusMessage?.invoke("Live cholche Boss, bondho korte End chapo")
                return
            }
            stopListening(); stopSpeaking()
            _isMuted.value = false
            liveAgent.onStatus = { msg ->
                if (msg.contains("bondho") || msg.contains("fail")) _isListening.value = false
                onStatusMessage?.invoke(msg)
            }
            _isListening.value = true
            liveAgent.start(liveKey, liveModelProvider())
            return
        }
        // Always stop previous instance first so only ONE recognizer runs at a time
        stopListening()

        if (modelDownloader.isAnyModelReady()) {
            startOfflineWakeOrCommandLoop(
                continuousWakeMode = continuousConversation,
                wakeMode = false,
                onTranscript = { text ->
                    if (!continuousConversation) stopListening()
                    onFinalResult(text)
                },
                onModelNotReady = { msg -> onStatusMessage?.invoke(msg) }
            )
            return
        }

        // Google mic bad Boss er hukum: model na thakle download korte bolo
        speak("Model download koro Boss")
        onStatusMessage?.invoke("Model download koro Boss")
        return
                // Single manual tap via Google SpeechRecognizer (STRICTLY ONE SHOT, ZERO AUTO-RESTART LOOP)
        mainHandler.post {
            if (!SpeechRecognizer.isRecognitionAvailable(context)) {
                val msg = "Model download koro Boss"
                speak(msg)
                onStatusMessage?.invoke(msg)
                return@post
            }

            val sr = SpeechRecognizer.createSpeechRecognizer(context.applicationContext)
            synchronized(recognizerLock) {
                singleTapRecognizer = sr
            }
            sr.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    _isListening.value = true
                }

                override fun onBeginningOfSpeech() {
                    _isListening.value = true
                }

                override fun onRmsChanged(rmsdB: Float) {
                    _voiceLevel.value = ((rmsdB + 2f) / 12f).coerceIn(0.05f, 1f)
                }

                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}

                override fun onError(error: Int) {
                    // NEVER auto-restart in a loop — stop cleanly!
                    _isListening.value = false
                    _voiceLevel.value = 0f
                    destroySingleTapRecognizerOnly()
                    onStatusMessage?.invoke("Model download koro Boss")
                }

                override fun onResults(results: Bundle?) {
                    val best = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        ?.firstOrNull()?.trim().orEmpty()
                    _partialText.value = ""
                    _isListening.value = false
                    _voiceLevel.value = 0f
                    destroySingleTapRecognizerOnly()
                    if (best.isNotBlank()) {
                        onFinalResult(best)
                    }
                }

                override fun onPartialResults(partialResults: Bundle?) {
                    val text = partialResults
                        ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        ?.firstOrNull().orEmpty()
                    if (text.isNotBlank()) {
                        _partialText.value = text
                    }
                }

                override fun onEvent(eventType: Int, params: Bundle?) {}
            })

            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, if (currentLanguage == "English") "en-IN" else "bn-BD")
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            }
            runCatching { sr.startListening(intent) }.onFailure {
                _isListening.value = false
                destroySingleTapRecognizerOnly()
            }
        }
    }

    fun stopWakeListeningOnly() {
        if (continuousWakeActive) stopListening()
    }

    fun stopListening() {
        activeSessionFlag.set(false)
        synchronized(recognizerLock) {
            offlineListenJob?.cancel()
            offlineListenJob = null
            runCatching {
                activeAudioRecord?.stop()
                activeAudioRecord?.release()
            }
            activeAudioRecord = null
        }
        _isListening.value = false
        _voiceLevel.value = 0f
        mainHandler.post {
            destroySingleTapRecognizerOnly()
        }
    }

    private fun destroySingleTapRecognizerOnly() {
        synchronized(recognizerLock) {
            runCatching {
                singleTapRecognizer?.cancel()
                singleTapRecognizer?.destroy()
            }
            singleTapRecognizer = null
        }
    }

    fun release() {
        stopListening()
        bgScope.cancel()
        mainHandler.post {
            runCatching {
                tts?.stop()
                tts?.shutdown()
            }
        }
    }
}

/**
 * Reflection bridge for optional Sherpa-ONNX AAR in app/libs/ so the project compiles
 * cleanly in all environments while automatically utilizing native Zipformer when present.
 */
private class SherpaReflectionSession private constructor(
    private val recognizer: com.k2fsa.sherpa.onnx.OnlineRecognizer,
    private val stream: com.k2fsa.sherpa.onnx.OnlineStream
) {
    fun acceptAndDecode(samples: ShortArray, count: Int, sampleRate: Int): Pair<Boolean, String> {
        return runCatching {
            val floatSamples = FloatArray(count) { samples[it] / 32768.0f }
            stream.acceptWaveform(floatSamples, sampleRate)
            while (recognizer.isReady(stream)) {
                recognizer.decode(stream)
            }
            val text = recognizer.getResult(stream).text.trim()
            recognizer.isEndpoint(stream) to text
        }.getOrDefault(false to "")
    }

    fun reset() {
        runCatching { recognizer.reset(stream) }
    }

    fun release() {
        runCatching { stream.release() }
        runCatching { recognizer.release() }
    }

    companion object {
        fun createOrNull(spec: OfflineModelResolution.SherpaZipformer, sampleRate: Int): SherpaReflectionSession? {
            return runCatching {
                val config = com.k2fsa.sherpa.onnx.OnlineRecognizerConfig(
                    featConfig = com.k2fsa.sherpa.onnx.FeatureConfig(
                        sampleRate = sampleRate,
                        featureDim = 80
                    ),
                    modelConfig = com.k2fsa.sherpa.onnx.OnlineModelConfig(
                        transducer = com.k2fsa.sherpa.onnx.OnlineTransducerModelConfig(
                            encoder = spec.encoder.absolutePath,
                            decoder = spec.decoder.absolutePath,
                            joiner = spec.joiner.absolutePath
                        ),
                        tokens = spec.tokens.absolutePath,
                        numThreads = 2,
                        debug = false,
                        provider = "cpu"
                    ),
                    enableEndpoint = true,
                    decodingMethod = "greedy_search"
                )
                val recognizer = com.k2fsa.sherpa.onnx.OnlineRecognizer(null, config)
                SherpaReflectionSession(recognizer, recognizer.createStream())
            }.getOrNull()
        }
    }
}
