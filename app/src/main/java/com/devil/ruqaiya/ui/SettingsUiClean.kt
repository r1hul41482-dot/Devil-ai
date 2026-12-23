package com.devil.ruqaiya.ui

import android.content.Context
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.devil.ruqaiya.agent.AgentManager
import kotlinx.coroutines.launch

@Composable
fun SettingsUiClean(agentManager: AgentManager? = null, onLogout: () -> Unit = {}) {
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("ruqaiya_theme", Context.MODE_PRIVATE) }
    val scope = rememberCoroutineScope()
    val bgUri by remember { mutableStateOf(prefs.getString("chat_bg", null)?.let { Uri.parse(it) }) }
    val glass = Color.White.copy(0.12f)

    var dark by remember { mutableStateOf(prefs.getBoolean("dark_mode", true)) }
    var voice by remember { mutableStateOf(prefs.getBoolean("voice_assistant", true)) }
    var notif by remember { mutableStateOf(prefs.getBoolean("notifications", true)) }
    var autoAgent by remember { mutableStateOf(prefs.getBoolean("auto_agent", false)) }
    var wake by remember { mutableStateOf(prefs.getBoolean("wake_word", false)) }
    var bubble by remember { mutableStateOf(prefs.getBoolean("floating_bubble", false)) }
    // API Key + Model - ager save kora ta load hobe, khali thakbe na
    var apiKey by remember { mutableStateOf(prefs.getString("gemini_api_key", "") ?: "") }
    var model by remember { mutableStateOf(prefs.getString("gemini_model", "gemini-2.0-flash-live-001") ?: "gemini-2.0-flash-live-001") }
    var pin by remember { mutableStateOf(prefs.getString("app_pin", "1234") ?: "1234") }
    var showApi by remember { mutableStateOf(false) }
    var tab by remember { mutableStateOf("Owner") }
    var showModelMenu by remember { mutableStateOf(false) }
    var savedMsg by remember { mutableStateOf("") }
    var showVoicePage by remember { mutableStateOf(false) }
    var showPermPage by remember { mutableStateOf(false) }
    if (showPermPage) { PermissionsSettingsScreen(onBack = { showPermPage = false }); return }
    if (showVoicePage) { VoiceSettingsScreen(agentManager = agentManager, onBack = { showVoicePage = false }); return }

    val models = listOf(
        "gemini-2.0-flash-live-001",
        "gemini-live-2.5-flash-preview",
        "gemini-3.0-live",
        "gemini-3.8-live",
        "gemini-4-live",
        "gemini-2.5-flash",
        "gemini-3-pro"
    )

    fun savePrefs() {
        prefs.edit()
            .putString("gemini_api_key", apiKey)
            .putString("gemini_model", model)
            .putString("app_pin", pin)
            .putBoolean("dark_mode", dark)
            .putBoolean("voice_assistant", voice)
            .putBoolean("notifications", notif)
            .putBoolean("auto_agent", autoAgent)
            .putBoolean("wake_word", wake)
            .putBoolean("floating_bubble", bubble)
            .apply()
    }

    Box(Modifier.fillMaxSize()) {
        if (bgUri != null) {
            AsyncImage(model = bgUri, contentDescription = null, modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
            Box(Modifier.fillMaxSize().background(Color.Black.copy(0.55f)))
        } else Box(Modifier.fillMaxSize().background(Brush.linearGradient(listOf(Color(0xFF070B1E), Color(0xFF1A0B2E)))))

        LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(bottom = 100.dp)) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(56.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontSize = 28.sp, fontWeight = FontWeight.Bold) }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text("Settings", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                        Text("Ruqaiya Pro V23", color = Color(0xFF00E5FF), fontSize = 13.sp)
                    }
                }
            }
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Robel Islam", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    Text("Devil Boy • Owner • Premium", color = Color.White.copy(0.65f), fontSize = 12.sp)
                }
            }
            // Preferences - ebar sotti kaj korbe
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Preferences", color = Color(0xFFFFB300), fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(10.dp))
                    SettingRow("Dark Mode", dark) { dark = it; savePrefs() }
                    SettingRow("Voice Assistant", voice) { voice = it; savePrefs() }
                    SettingRow("Notifications", notif) { notif = it; savePrefs() }
                    SettingRow("Auto Agent", autoAgent) { autoAgent = it; savePrefs() }
                    // Wake Word - asol Service chalu/bondho
                    SettingRow("Wake Word - Hey Ruqaiya", wake) { v ->
                        wake = v; savePrefs()
                        agentManager?.setWakeWordServiceEnabled(v)
                    }
                    // Floating Bubble - asol Service chalu/bondho
                    SettingRow("Floating Bubble", bubble) { v ->
                        bubble = v; savePrefs()
                        agentManager?.setFloatingBubbleEnabled(v)
                    }
                    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color(0xFF00E5FF).copy(0.2f)).clickable { showVoicePage = true }.padding(14.dp), verticalAlignment = Alignment.CenterVertically) { Text("🎤 Voice Settings - Vosk Model + Girl Voice", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f)); Text(">", color = Color(0xFF00E5FF), fontSize = 18.sp, fontWeight = FontWeight.Bold) }
                    Spacer(Modifier.height(8.dp))
                    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color(0xFFFFB300).copy(0.2f)).clickable { showPermPage = true }.padding(14.dp), verticalAlignment = Alignment.CenterVertically) { Text("🔐 Permissions - Mic / Bubble / Notification", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f)); Text(">", color = Color(0xFFFFB300), fontSize = 18.sp, fontWeight = FontWeight.Bold) }
                    Spacer(Modifier.height(8.dp))
                    Text("Bubble ON korle Overlay permission chaibe - Allow dio", color = Color.White.copy(0.5f), fontSize = 11.sp)
                }
            }
            // Gemini Key + Model
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Gemini API Key", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(value = apiKey, onValueChange = { apiKey = it; savedMsg = "" }, placeholder = { Text("AIza...", color = Color.White.copy(0.4f)) }, visualTransformation = if (showApi) androidx.compose.ui.text.input.VisualTransformation.None else PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(), singleLine = true, colors = OutlinedTextFieldDefaults.colors(focusedTextColor = Color.White, unfocusedTextColor = Color.White))
                    Spacer(Modifier.height(8.dp))
                    Row {
                        Box(Modifier.weight(1f).clip(RoundedCornerShape(12.dp)).background(Color(0xFF00E5FF).copy(0.2f)).clickable { showApi = !showApi }.padding(12.dp), contentAlignment = Alignment.Center) { Text(if (showApi) "Hide" else "Show", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold) }
                        Spacer(Modifier.width(8.dp))
                        Box(Modifier.weight(1f).clip(RoundedCornerShape(12.dp)).background(Color(0xFF00E5FF)).clickable {
                            savePrefs()
                            scope.launch { agentManager?.saveGeminiApiKey(apiKey) }
                            savedMsg = "API Key Save Holo Boss! ✅"
                        }.padding(12.dp), contentAlignment = Alignment.Center) { Text("Save Key", color = Color.Black, fontSize = 14.sp, fontWeight = FontWeight.Bold) }
                    }
                    if (savedMsg.isNotEmpty()) { Spacer(Modifier.height(8.dp)); Text(savedMsg, color = Color(0xFF00E5A8), fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                    Spacer(Modifier.height(14.dp))
                    // Model Select - Live models soho
                    Text("Gemini Model - Live / Chat", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(8.dp))
                    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color.White.copy(0.1f)).clickable { showModelMenu = true }.padding(14.dp)) {
                        Text(model, color = Color(0xFF00E5FF), fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    }
                    DropdownMenu(expanded = showModelMenu, onDismissRequest = { showModelMenu = false }) {
                        models.forEach { m ->
                            DropdownMenuItem(text = { Text(m, color = Color.White) }, onClick = { model = m; showModelMenu = false; savePrefs(); savedMsg = "Model: $m Save Holo ✅" })
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Text("3.8 Live / 4 Live na cholle 2.0 Live diye Voice hobe", color = Color.White.copy(0.5f), fontSize = 11.sp)
                    Spacer(Modifier.height(10.dp))
                    Text("Voice Model: $model", color = Color.White.copy(0.6f), fontSize = 12.sp)
                }
            }
            // PIN
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("App Lock PIN", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(value = pin, onValueChange = { if (it.length <= 4) { pin = it; savePrefs() } }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword), visualTransformation = PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(), singleLine = true, colors = OutlinedTextFieldDefaults.colors(focusedTextColor = Color.White, unfocusedTextColor = Color.White))
                    Spacer(Modifier.height(8.dp))
                    Text("4-Digit PIN - App lock er jonno", color = Color.White.copy(0.55f), fontSize = 11.sp)
                }
            }
            item {
                Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(Color(0xFFE53935)).clickable { onLogout() }.padding(16.dp), contentAlignment = Alignment.Center) { Text("Log out", color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.Bold) }
                Spacer(Modifier.height(4.dp))
                Text("Made by Devil Boy • For Ruqaiya", color = Color.White.copy(0.4f), fontSize = 11.sp, modifier = Modifier.fillMaxWidth(), textAlign = androidx.compose.ui.text.style.TextAlign.Center)
            }
        }
    }
}

@Composable
private fun SettingRow(t: String, v: Boolean, f: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(t, color = Color.White, fontSize = 15.sp, modifier = Modifier.weight(1f))
        Switch(checked = v, onCheckedChange = f, colors = SwitchDefaults.colors(checkedTrackColor = Color(0xFF00E5FF)))
    }
}
