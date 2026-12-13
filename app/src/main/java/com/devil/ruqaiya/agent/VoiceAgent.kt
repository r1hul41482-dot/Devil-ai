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
    private var cachedVoskModel: Model? = null
    private var cachedVoskPath: String? = null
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

    fun setMuted(muted: Boolean) {
        _isMuted.value = muted
        if (muted) {
            stopListening()
        }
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
        onModelNotReady: (String) -> Unit
    ) {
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

                var voskRecognizer: Recognizer? = null
                var sherpaSession: SherpaReflectionSession? = null

                try {
                    when (resolution) {
                        is OfflineModelResolution.VoskModelDir -> {
                            val modelPath = resolution.rootDir.absolutePath
                            val model = if (cachedVoskPath == modelPath && cachedVoskModel != null) {
                                cachedVoskModel!!
                            } else {
                                Model(modelPath).also {
                                    cachedVoskModel = it
                                    cachedVoskPath = modelPath
                                }
                            }
                            voskRecognizer = Recognizer(model, sampleRate.toFloat())
                        }

                        is OfflineModelResolution.SherpaZipformer -> {
                            sherpaSession = SherpaReflectionSession.createOrNull(resolution, sampleRate)
                            if (sherpaSession == null) {
                                // Check if Vosk backup exists for other lang
                                val altLang = if (resolution.langTag == "bn") "en" else "bn"
                                val alt = modelDownloader.resolveModelForLanguage(altLang)
                                if (alt is OfflineModelResolution.VoskModelDir) {
                                    val model = Model(alt.rootDir.absolutePath)
                                    voskRecognizer = Recognizer(model, sampleRate.toFloat())
                                } else {
                                    mainHandler.post {
                                        speak("Model download koro Boss")
                                        onModelNotReady("Model download koro Boss")
                                    }
                                    return@launch
                                }
                            }
                        }

                        is OfflineModelResolution.NotReady -> {
                            mainHandler.post {
                                speak("Model download koro Boss")
                                onModelNotReady("Model download koro Boss")
                            }
                            return@launch
                        }
                    }

                    val record = AudioRecord(
                        MediaRecorder.AudioSource.VOICE_RECOGNITION,
                        sampleRate,
                        AudioFormat.CHANNEL_IN_MONO,
                        AudioFormat.ENCODING_PCM_16BIT,
                        minBuf * 2
                    )
                    if (record.state != AudioRecord.STATE_INITIALIZED) {
                        record.release()
                        mainHandler.post { onModelNotReady("Mic busy ache Boss") }
                        return@launch
                    }

                    activeAudioRecord = record
                    record.startRecording()
                    _isListening.value = true

                    val shortBuf = ShortArray(2048)
                    val byteBuf = ByteArray(4096)

                    while (isActive && activeSessionFlag.get() && !_isMuted.value) {
                        val readShorts = record.read(shortBuf, 0, shortBuf.size)
                        if (readShorts <= 0) continue

                        // Real waveform amplitude (0..1)
                        var sumSq = 0.0
                        for (i in 0 until readShorts) {
                            val s = shortBuf[i].toDouble() / 32768.0
                            sumSq += s * s
                            byteBuf[i * 2] = (shortBuf[i].toInt() and 0xFF).toByte()
                            byteBuf[i * 2 + 1] = ((shortBuf[i].toInt() shr 8) and 0xFF).toByte()
                        }
                        val rms = sqrt(sumSq / readShorts).toFloat()
                        _voiceLevel.value = (rms * 4.5f).coerceIn(0f, 1f)

                        if (voskRecognizer != null) {
                            val isFinal = voskRecognizer.acceptWaveForm(byteBuf, readShorts * 2)
                            if (isFinal) {
                                val text = runCatching {
                                    JSONObject(voskRecognizer.result).optString("text").trim()
                                }.getOrDefault("")
                                if (text.isNotBlank()) {
                                    _partialText.value = text
                                    mainHandler.post { onTranscript(text) }
                                    if (!continuous) break
                                }
                            } else {
                                val partial = runCatching {
                                    JSONObject(voskRecognizer.partialResult).optString("partial").trim()
                                }.getOrDefault("")
                                if (partial.isNotBlank()) {
                                    _partialText.value = partial
                                }
                            }
                        } else if (sherpaSession != null) {
                            val (isEndpoint, text) = sherpaSession.acceptAndDecode(shortBuf, readShorts, sampleRate)
                            if (text.isNotBlank()) {
                                _partialText.value = text
                            }
                            if (isEndpoint && text.isNotBlank()) {
                                mainHandler.post { onTranscript(text) }
                                sherpaSession.reset()
                                if (!continuous) break
                            }
                        }
                    }
                } catch (_: Throwable) {
                    mainHandler.post { onModelNotReady("Model download koro Boss") }
                } finally {
                    _isListening.value = false
                    _voiceLevel.value = 0f
                    runCatching {
                        activeAudioRecord?.stop()
                        activeAudioRecord?.release()
                    }
                    activeAudioRecord = null
                    runCatching { voskRecognizer?.close() }
                    runCatching { sherpaSession?.release() }
                }
            }
        }
    }

    /**
     * Allowed ONLY for ONE single manual tap session (no continuous loop, no auto-restart on error).
     * Tries offline model first if ready; otherwise runs one single-tap Google SpeechRecognizer shot.
     */
    fun startSingleTapListening(
        onFinalResult: (String) -> Unit,
        onStatusMessage: ((String) -> Unit)? = null
    ) {
        if (_isMuted.value) {
            _isMuted.value = false
        }

        // Always stop previous instance first so only ONE recognizer runs at a time
        stopListening()

        if (modelDownloader.isAnyModelReady()) {
            startOfflineWakeOrCommandLoop(
                continuousWakeMode = false,
                onTranscript = { text ->
                    stopListening()
                    onFinalResult(text)
                },
                onModelNotReady = { msg -> onStatusMessage?.invoke(msg) }
            )
            return
        }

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
    private val recognizerObj: Any,
    private val streamObj: Any
) {
    fun acceptAndDecode(samples: ShortArray, count: Int, sampleRate: Int): Pair<Boolean, String> {
        return runCatching {
            val floatSamples = FloatArray(count) { i -> samples[i] / 32768.0f }
            streamObj.javaClass.getMethod(
                "acceptWaveform",
                FloatArray::class.java,
                Int::class.javaPrimitiveType
            ).invoke(streamObj, floatSamples, sampleRate)

            val isReadyMethod = recognizerObj.javaClass.getMethod("isReady", streamObj.javaClass)
            val decodeMethod = recognizerObj.javaClass.getMethod("decode", streamObj.javaClass)
            while (isReadyMethod.invoke(recognizerObj, streamObj) == true) {
                decodeMethod.invoke(recognizerObj, streamObj)
            }
            val resultObj = recognizerObj.javaClass.getMethod("getResult", streamObj.javaClass)
                .invoke(recognizerObj, streamObj)
            val text = resultObj?.javaClass?.getMethod("getText")?.invoke(resultObj) as? String ?: ""
            val isEndpoint = recognizerObj.javaClass.getMethod("isEndpoint", streamObj.javaClass)
                .invoke(recognizerObj, streamObj) as? Boolean ?: false
            isEndpoint to text.trim()
        }.getOrDefault(false to "")
    }

    fun reset() {
        runCatching {
            recognizerObj.javaClass.getMethod("reset", streamObj.javaClass)
                .invoke(recognizerObj, streamObj)
        }
    }

    fun release() {
        runCatching { streamObj.javaClass.getMethod("release").invoke(streamObj) }
        runCatching { recognizerObj.javaClass.getMethod("release").invoke(recognizerObj) }
    }

    companion object {
        fun createOrNull(spec: OfflineModelResolution.SherpaZipformer, sampleRate: Int): SherpaReflectionSession? {
            return runCatching {
                val transducerCls = Class.forName("com.k2fsa.sherpa.onnx.OnlineTransducerModelConfig")
                val transducer = transducerCls.getDeclaredConstructor().newInstance().apply {
                    javaClass.getMethod("setEncoder", String::class.java).invoke(this, spec.encoder.absolutePath)
                    javaClass.getMethod("setDecoder", String::class.java).invoke(this, spec.decoder.absolutePath)
                    javaClass.getMethod("setJoiner", String::class.java).invoke(this, spec.joiner.absolutePath)
                }
                val modelCfgCls = Class.forName("com.k2fsa.sherpa.onnx.OnlineModelConfig")
                val modelCfg = modelCfgCls.getDeclaredConstructor().newInstance().apply {
                    javaClass.getMethod("setTransducer", transducerCls).invoke(this, transducer)
                    javaClass.getMethod("setTokens", String::class.java).invoke(this, spec.tokens.absolutePath)
                    javaClass.getMethod("setNumThreads", Int::class.javaPrimitiveType).invoke(this, 2)
                }
                val featCfgCls = Class.forName("com.k2fsa.sherpa.onnx.FeatureConfig")
                val featCfg = featCfgCls.getDeclaredConstructor().newInstance().apply {
                    javaClass.getMethod("setSampleRate", Int::class.javaPrimitiveType).invoke(this, sampleRate)
                    javaClass.getMethod("setFeatureDim", Int::class.javaPrimitiveType).invoke(this, 80)
                }
                val recCfgCls = Class.forName("com.k2fsa.sherpa.onnx.OnlineRecognizerConfig")
                val recCfg = recCfgCls.getDeclaredConstructor().newInstance().apply {
                    javaClass.getMethod("setModelConfig", modelCfgCls).invoke(this, modelCfg)
                    javaClass.getMethod("setFeatConfig", featCfgCls).invoke(this, featCfg)
                    javaClass.getMethod("setEnableEndpoint", Boolean::class.javaPrimitiveType).invoke(this, true)
                }
                val recCls = Class.forName("com.k2fsa.sherpa.onnx.OnlineRecognizer")
                val recognizer = recCls.getDeclaredConstructor(
                    android.content.res.AssetManager::class.java,
                    recCfgCls
                ).newInstance(null, recCfg)
                val stream = recCls.getMethod("createStream", String::class.java).invoke(recognizer, "")
                    ?: error("Stream null")
                SherpaReflectionSession(recognizer, stream)
            }.getOrNull()
        }
    }
}
