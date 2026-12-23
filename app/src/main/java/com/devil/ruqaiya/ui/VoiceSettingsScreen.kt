package com.devil.ruqaiya.ui

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devil.ruqaiya.agent.AgentManager
import kotlinx.coroutines.launch

@Composable
fun VoiceSettingsScreen(agentManager: AgentManager? = null, onBack: () -> Unit = {}) {
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("ruqaiya_theme", Context.MODE_PRIVATE) }
    val scope = rememberCoroutineScope()
    val glass = Color.White.copy(0.12f)
    var selectedVoice by remember { mutableStateOf(prefs.getString("ruqaiya_voice", "Ruqaiya - Real Girl") ?: "Ruqaiya - Real Girl") }
    var showVoiceMenu by remember { mutableStateOf(false) }
    var downloading by remember { mutableStateOf("") }
    var msg by remember { mutableStateOf("") }
    var refresh by remember { mutableStateOf(0) }

    // Kon model download hoyse kina - status check
    val models = listOf(
        Triple("en", "English - Vosk Small (40MB)", "https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip"),
        Triple("hi", "Hindi - Vosk Small (40MB)", "https://alphacephei.com/vosk/models/vosk-model-small-hi-0.22.zip"),
        Triple("bn", "Bangla - Vosk Small (40MB)", "https://alphacephei.com/vosk/models/vosk-model-small-bn-0.1.zip")
    )
    // refresh change hole abar check hobe
    val readyMap = remember(refresh) {
        models.associate { it.first to (agentManager?.isVoiceModelReady(it.first) ?: false) }
    }

    Box(Modifier.fillMaxSize().background(Brush.linearGradient(listOf(Color(0xFF070B1E), Color(0xFF1A0B2E))))) {
        LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.clip(RoundedCornerShape(12.dp)).background(Color.White.copy(0.15f)).clickable { onBack() }.padding(horizontal = 14.dp, vertical = 10.dp)) { Text("← Back", color = Color.White, fontWeight = FontWeight.Bold) }
                    Spacer(Modifier.width(12.dp))
                    Text("Voice Settings", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                }
            }
            // Voice Change
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Voice Change - Real Meyer Voice", color = Color(0xFFFFB300), fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(10.dp))
                    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color.White.copy(0.1f)).clickable { showVoiceMenu = true }.padding(14.dp)) {
                        Text(selectedVoice, color = Color(0xFF00E5FF), fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    }
                    DropdownMenu(expanded = showVoiceMenu, onDismissRequest = { showVoiceMenu = false }) {
                        listOf("Ruqaiya - Real Girl", "Ruqaiya - Soft Girl", "Ruqaiya - Sweet Girl", "Ruqaiya - Bold Girl", "System Female Voice").forEach { v ->
                            DropdownMenuItem(text = { Text(v, color = Color.White) }, onClick = {
                                selectedVoice = v; showVoiceMenu = false
                                prefs.edit().putString("ruqaiya_voice", v).apply()
                                scope.launch { agentManager?.setVoiceStyle(v) }
                                msg = "Voice: $v Select Holo ✅"
                            })
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    Text("Real Girl voice er jonno phone er TTS e Female Voice download thakte hobe.", color = Color.White.copy(0.5f), fontSize = 11.sp)
                    Row(Modifier.fillMaxWidth().padding(top = 10.dp)) {
                        Box(Modifier.weight(1f).clip(RoundedCornerShape(12.dp)).background(Color(0xFF00E5FF)).clickable {
                            scope.launch { agentManager?.testVoice(selectedVoice); msg = "Test Voice Bajche... 🔊" }
                        }.padding(12.dp), contentAlignment = Alignment.Center) { Text("🔊 Test Voice", color = Color.Black, fontWeight = FontWeight.Bold) }
                    }
                }
            }
            // Vosk Models - Download / Downloaded dekhabe
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Vosk Voice Model - Download Status", color = Color(0xFFFFB300), fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    Text("Sobuj ✅ mane download hoyse, Lal ⬇️ mane hoynai.", color = Color.White.copy(0.5f), fontSize = 11.sp)
                    Spacer(Modifier.height(10.dp))
                    models.forEach { (lang, name, url) ->
                        val ready = readyMap[lang] ?: false
                        Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text(name, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                                Text(if (ready) "✅ Downloaded - Ready" else "⬇️ Not Downloaded", color = if (ready) Color(0xFF00E5A8) else Color(0xFFFF5252), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                            Box(Modifier.clip(RoundedCornerShape(10.dp)).background(if (ready) Color(0xFF00E5A8).copy(0.2f) else Color(0xFF00E5FF)).clickable {
                                if (downloading.isEmpty()) {
                                    downloading = lang
                                    scope.launch {
                                        val ok = agentManager?.downloadVoiceModel(lang, url) ?: false
                                        downloading = ""
                                        msg = if (ok) "$name Download Holo ✅" else "Download Fail - Net check koro"
                                        refresh++
                                    }
                                }
                            }.padding(horizontal = 14.dp, vertical = 10.dp)) {
                                Text(if (downloading == lang) "Downloading..." else if (ready) "Re-Download" else "Download", color = if (ready) Color(0xFF00E5A8) else Color.Black, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                    if (msg.isNotEmpty()) { Spacer(Modifier.height(8.dp)); Text(msg, color = Color(0xFF00E5A8), fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                }
            }
        }
    }
}
