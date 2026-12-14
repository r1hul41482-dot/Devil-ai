package com.devil.ruqaiya.agent

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.BufferedInputStream
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.TimeUnit
import java.util.zip.ZipInputStream

/**
 * Unified single VoiceModelDownloader for Ruqaiya Pro V23.
 * Merged into com.devil.ruqaiya.agent to avoid any duplicate class ambiguity.
 *
 * Model directories:
 * - filesDir/voice-models/bn
 * - filesDir/voice-models/en
 */
sealed class OfflineModelResolution {
    data class SherpaZipformer(
        val langTag: String,
        val encoder: File,
        val decoder: File,
        val joiner: File,
        val tokens: File
    ) : OfflineModelResolution()

    data class VoskModelDir(
        val langTag: String,
        val rootDir: File
    ) : OfflineModelResolution()

    data class NotReady(val message: String) : OfflineModelResolution()
}

data class ModelDownloadState(
    val isDownloading: Boolean = false,
    val activeLang: String = "",
    val progressPercent: Int = 0,
    val statusText: String = "Check model status"
)

class VoiceModelDownloader(private val context: Context) {

    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(120, TimeUnit.SECONDS)
        .build()

    private val _downloadState = MutableStateFlow(ModelDownloadState())
    val downloadState: StateFlow<ModelDownloadState> = _downloadState

    fun baseModelsDir(): File = File(context.filesDir, "voice-models").apply {
        if (!exists()) mkdirs()
    }

    fun bnModelDir(): File = File(baseModelsDir(), "bn").apply {
        if (!exists()) mkdirs()
    }

    fun enModelDir(): File = File(baseModelsDir(), "en").apply {
        if (!exists()) mkdirs()
    }

    fun hiModelDir(): File = File(baseModelsDir(), "hi").apply {
        if (!exists()) mkdirs()
    }

    fun modelDirFor(langTag: String): File = when (langTag.lowercase()) {
        "bn" -> bnModelDir()
        "hi" -> hiModelDir()
        else -> enModelDir()
    }

    /**
     * Always pick the LARGEST matching .onnx file.
     * Never prefer small int8 files (en decoder/joiner int8 can be near 0MB and break the model).
     */
    fun pickLargestMatchingModelFile(
        dir: File,
        prefix: String,
        ext: String = ".onnx",
        minBytes: Long = MIN_VALID_ONNX_BYTES
    ): File? {
        if (!dir.exists() || !dir.isDirectory) return null
        return dir.walkTopDown()
            .filter { file ->
                file.isFile &&
                    file.name.startsWith(prefix, ignoreCase = true) &&
                    file.name.endsWith(ext, ignoreCase = true) &&
                    file.length() >= minBytes
            }
            .maxByOrNull { it.length() }
    }

    fun pickTokensFile(dir: File): File? {
        if (!dir.exists() || !dir.isDirectory) return null
        return dir.walkTopDown()
            .filter { it.isFile && it.name.equals("tokens.txt", ignoreCase = true) && it.length() > 16L }
            .maxByOrNull { it.length() }
    }

    fun resolveModelForLanguage(langTag: String): OfflineModelResolution {
        val dir = modelDirFor(langTag)

        // 1. Check Sherpa-ONNX Zipformer (encoder + decoder + joiner + tokens.txt), picking LARGEST files
        val encoder = pickLargestMatchingModelFile(dir, "encoder")
        val decoder = pickLargestMatchingModelFile(dir, "decoder")
        val joiner = pickLargestMatchingModelFile(dir, "joiner")
        val tokens = pickTokensFile(dir)

        if (encoder != null && decoder != null && joiner != null && tokens != null) {
            return OfflineModelResolution.SherpaZipformer(
                langTag = langTag,
                encoder = encoder,
                decoder = decoder,
                joiner = joiner,
                tokens = tokens
            )
        }

        // 2. Check Vosk unpacked model folder (conf/ + am/final.mdl or final.mdl)
        val voskMdl = dir.walkTopDown().firstOrNull {
            it.isFile && it.name.equals("final.mdl", ignoreCase = true) && it.length() > 100_000L
        }
        if (voskMdl != null) {
            val voskRoot = if (voskMdl.parentFile?.name.equals("am", ignoreCase = true)) {
                voskMdl.parentFile?.parentFile ?: dir
            } else {
                voskMdl.parentFile ?: dir
            }
            return OfflineModelResolution.VoskModelDir(langTag = langTag, rootDir = voskRoot)
        }

        return OfflineModelResolution.NotReady("Model download koro Boss ($langTag)")
    }

    fun resolveBestReadyModel(preferredLang: String = "bn"): OfflineModelResolution {
        val primary = resolveModelForLanguage(preferredLang)
        if (primary !is OfflineModelResolution.NotReady) return primary

        for (lang in listOf("bn", "hi", "en")) {
            if (lang == preferredLang) continue
            val r = resolveModelForLanguage(lang)
            if (r !is OfflineModelResolution.NotReady) return r
        }

        return OfflineModelResolution.NotReady("Model download koro Boss")
    }

    fun isAnyModelReady(): Boolean =
        resolveBestReadyModel("bn") !is OfflineModelResolution.NotReady

    fun getStatusSummary(): String {
        val bnStatus = when (val r = resolveModelForLanguage("bn")) {
            is OfflineModelResolution.SherpaZipformer ->
                "BN Zipformer Ready (${formatMb(r.encoder.length() + r.decoder.length() + r.joiner.length())})"
            is OfflineModelResolution.VoskModelDir -> "BN Vosk Ready"
            is OfflineModelResolution.NotReady -> "BN Missing"
        }
        val enStatus = when (val r = resolveModelForLanguage("en")) {
            is OfflineModelResolution.SherpaZipformer ->
                "EN Zipformer Ready (${formatMb(r.encoder.length() + r.decoder.length() + r.joiner.length())})"
            is OfflineModelResolution.VoskModelDir -> "EN Vosk Ready"
            is OfflineModelResolution.NotReady -> "EN Missing"
        }
        val hiStatus = when (val r = resolveModelForLanguage("hi")) {
            is OfflineModelResolution.SherpaZipformer -> "HI Zipformer Ready"
            is OfflineModelResolution.VoskModelDir -> "HI Vosk Ready"
            is OfflineModelResolution.NotReady -> "HI Missing"
        }
        return "$bnStatus | $hiStatus | $enStatus"
    }

    suspend fun downloadAndExtractZipModel(
        langTag: String,
        zipUrl: String = defaultModelUrl(langTag)
    ): Boolean = withContext(Dispatchers.IO) {
        if (langTag.equals("bn", ignoreCase = true)) {
            return@withContext downloadBnZipformer()
        }
        val cleanUrl = zipUrl.trim()
        if (!cleanUrl.startsWith("https://")) {
            _downloadState.value = ModelDownloadState(
                isDownloading = false,
                activeLang = langTag,
                progressPercent = 0,
                statusText = "HTTPS URL lagbe Boss!"
            )
            return@withContext false
        }

        val targetDir = modelDirFor(langTag)
        val tempZip = File(context.cacheDir, "voice_model_${langTag}.zip")

        _downloadState.value = ModelDownloadState(
            isDownloading = true,
            activeLang = langTag,
            progressPercent = 2,
            statusText = "$langTag model download hocche Boss..."
        )

        return@withContext runCatching {
            val req = Request.Builder().url(cleanUrl).build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) error("HTTP ${resp.code}")
                val body = resp.body ?: error("Empty body")
                val totalBytes = body.contentLength()
                var downloaded = 0L
                val buf = ByteArray(16 * 1024)
                BufferedInputStream(body.byteStream()).use { input ->
                    FileOutputStream(tempZip).use { out ->
                        while (true) {
                            val read = input.read(buf)
                            if (read <= 0) break
                            out.write(buf, 0, read)
                            downloaded += read
                            if (totalBytes > 0) {
                                val pct = ((downloaded * 75) / totalBytes).toInt().coerceIn(5, 75)
                                _downloadState.value = ModelDownloadState(
                                    isDownloading = true,
                                    activeLang = langTag,
                                    progressPercent = pct,
                                    statusText = "$langTag downloading... $pct%"
                                )
                            }
                        }
                    }
                }
            }

            _downloadState.value = ModelDownloadState(
                isDownloading = true,
                activeLang = langTag,
                progressPercent = 82,
                statusText = "$langTag ZIP extract hocche..."
            )

            val canonicalTarget = targetDir.canonicalPath
            ZipInputStream(BufferedInputStream(tempZip.inputStream())).use { zis ->
                val buffer = ByteArray(16 * 1024)
                while (true) {
                    val entry = zis.nextEntry ?: break
                    val outFile = File(targetDir, entry.name)
                    if (!outFile.canonicalPath.startsWith(canonicalTarget + File.separator)) {
                        throw SecurityException("Blocked unsafe zip entry: ${entry.name}")
                    }
                    if (entry.isDirectory) {
                        outFile.mkdirs()
                    } else {
                        outFile.parentFile?.mkdirs()
                        FileOutputStream(outFile).use { fos ->
                            while (true) {
                                val count = zis.read(buffer)
                                if (count <= 0) break
                                fos.write(buffer, 0, count)
                            }
                        }
                    }
                    zis.closeEntry()
                }
            }
            tempZip.delete()

            val ready = resolveModelForLanguage(langTag) !is OfflineModelResolution.NotReady
            _downloadState.value = ModelDownloadState(
                isDownloading = false,
                activeLang = langTag,
                progressPercent = if (ready) 100 else 0,
                statusText = if (ready) "$langTag Model Ready Boss!" else "Model incomplete Boss!"
            )
            ready
        }.getOrElse {
            tempZip.delete()
            _downloadState.value = ModelDownloadState(
                isDownloading = false,
                activeLang = langTag,
                progressPercent = 0,
                statusText = "Eita hoilo na Boss, arekta try kori"
            )
            false
        }
    }


    private fun downloadBnZipformer(): Boolean {
        val base = "https://huggingface.co/alphacep/vosk-model-small-streaming-bn/resolve/main"
        val files = listOf(
            "$base/am-onnx/encoder.onnx" to "encoder.onnx",
            "$base/am-onnx/decoder.onnx" to "decoder.onnx",
            "$base/am-onnx/joiner.onnx" to "joiner.onnx",
            "$base/lang/tokens.txt" to "tokens.txt"
        )
        val dir = bnModelDir()
        return runCatching {
            files.forEachIndexed { index, (url, name) ->
                _downloadState.value = ModelDownloadState(true, "bn", 5 + index * 22, "BN $name download hocche Boss...")
                val req = Request.Builder().url(url).build()
                client.newCall(req).execute().use { resp ->
                    if (!resp.isSuccessful) error("HTTP ${resp.code} $name")
                    val body = resp.body ?: error("Empty $name")
                    val tmp = File(dir, "$name.tmp")
                    BufferedInputStream(body.byteStream()).use { input ->
                        FileOutputStream(tmp).use { out -> input.copyTo(out) }
                    }
                    val dest = File(dir, name)
                    if (dest.exists()) dest.delete()
                    check(tmp.renameTo(dest)) { "Rename fail $name" }
                }
            }
            val ready = resolveModelForLanguage("bn") !is OfflineModelResolution.NotReady
            _downloadState.value = ModelDownloadState(false, "bn", if (ready) 100 else 0,
                if (ready) "bn Model Ready Boss!" else "BN model incomplete Boss!")
            ready
        }.getOrElse { e ->
            _downloadState.value = ModelDownloadState(false, "bn", 0, "BN download fail: ${e.message}")
            false
        }
    }

    suspend fun extractLocalZipModel(langTag: String): Boolean = withContext(Dispatchers.IO) {
        val targetDir = modelDirFor(langTag)
        val existingReady = resolveModelForLanguage(langTag) !is OfflineModelResolution.NotReady
        if (existingReady) {
            _downloadState.value = ModelDownloadState(
                isDownloading = false,
                activeLang = langTag,
                progressPercent = 100,
                statusText = "$langTag Model already ready Boss!"
            )
            return@withContext true
        }

        val candidateZip = listOf(
            File(targetDir, "model.zip"),
            File(baseModelsDir(), "${langTag}.zip"),
            File(context.cacheDir, "voice_model_${langTag}.zip")
        ).firstOrNull { it.exists() && it.length() > 1024L }
            ?: targetDir.listFiles()?.firstOrNull { it.isFile && it.extension.equals("zip", ignoreCase = true) }

        if (candidateZip != null) {
            _downloadState.value = ModelDownloadState(
                isDownloading = true,
                activeLang = langTag,
                progressPercent = 45,
                statusText = "$langTag local ZIP extract hocche..."
            )
            val ok = runCatching {
                extractZipSafely(candidateZip, targetDir)
                resolveModelForLanguage(langTag) !is OfflineModelResolution.NotReady
            }.getOrDefault(false)
            _downloadState.value = ModelDownloadState(
                isDownloading = false,
                activeLang = langTag,
                progressPercent = if (ok) 100 else 0,
                statusText = if (ok) "$langTag Model Ready Boss!" else "ZIP invalid Boss!"
            )
            return@withContext ok
        }

        downloadAndExtractZipModel(langTag)
    }

    private fun extractZipSafely(zipFile: File, targetDir: File) {
        val canonicalTarget = targetDir.canonicalPath
        ZipInputStream(BufferedInputStream(zipFile.inputStream())).use { zis ->
            val buffer = ByteArray(16 * 1024)
            while (true) {
                val entry = zis.nextEntry ?: break
                val outFile = File(targetDir, entry.name)
                if (!outFile.canonicalPath.startsWith(canonicalTarget + File.separator)) {
                    throw SecurityException("Blocked unsafe zip entry: ${entry.name}")
                }
                if (entry.isDirectory) {
                    outFile.mkdirs()
                } else {
                    outFile.parentFile?.mkdirs()
                    FileOutputStream(outFile).use { fos ->
                        while (true) {
                            val count = zis.read(buffer)
                            if (count <= 0) break
                            fos.write(buffer, 0, count)
                        }
                    }
                }
                zis.closeEntry()
            }
        }
    }

    private fun formatMb(bytes: Long): String = "%.1f MB".format(bytes / (1024.0 * 1024.0))

    companion object {
        // Reject tiny corrupt/broken int8 placeholder files near 0MB
        private const val MIN_VALID_ONNX_BYTES = 128L * 1024L

        fun defaultModelUrl(langTag: String): String =
            if (langTag.equals("bn", ignoreCase = true)) {
                "https://alphacephei.com/vosk/models/vosk-model-small-bn-in-0.22.zip"
            } else if (langTag.equals("hi", ignoreCase = true)) {
                "https://alphacephei.com/vosk/models/vosk-model-small-hi-0.22.zip"
            } else {
                "https://alphacephei.com/vosk/models/vosk-model-small-en-in-0.4.zip"
            }
    }
}
