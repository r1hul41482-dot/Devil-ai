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

@Composable
fun SettingsUiClean(onLogout: () -> Unit = {}) {
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("ruqaiya_theme", Context.MODE_PRIVATE) }
    val bgUri by remember { mutableStateOf(prefs.getString("chat_bg", null)?.let { Uri.parse(it) }) }
    val glass = Color.White.copy(0.12f)

    var dark by remember { mutableStateOf(true) }
    var voice by remember { mutableStateOf(true) }
    var notif by remember { mutableStateOf(true) }
    var autoAgent by remember { mutableStateOf(false) }
    var wake by remember { mutableStateOf(false) }
    var bubble by remember { mutableStateOf(false) }
    var apiKey by remember { mutableStateOf("") }
    var pin by remember { mutableStateOf("1234") }
    var showApi by remember { mutableStateOf(false) }
    var tab by remember { mutableStateOf("Owner") }

    Box(Modifier.fillMaxSize()) {
        if (bgUri != null) {
            AsyncImage(model = bgUri, contentDescription = null, modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
            Box(Modifier.fillMaxSize().background(Color.Black.copy(0.55f)))
        } else Box(Modifier.fillMaxSize().background(Brush.linearGradient(listOf(Color(0xFF070B1E), Color(0xFF1A0B2E)))))

        LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(bottom = 100.dp)) {
            // 1. Header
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
            // 2. Profile - 1 box
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Robel Islam", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    Text("Devil Boy • Owner • Premium", color = Color.White.copy(0.65f), fontSize = 12.sp)
                }
            }
            // 3. Preferences - 1 box, 4 ta row, toggle dan dike
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Preferences", color = Color(0xFFFFB300), fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(10.dp))
                    SettingRow("Dark Mode", dark) { dark = it }
                    SettingRow("Voice Assistant", voice) { voice = it }
                    SettingRow("Notifications", notif) { notif = it }
                    SettingRow("Auto Agent", autoAgent) { autoAgent = it }
                }
            }
            // 4. Gemini Key - LUKANO, khola na
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Gemini API Key", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(value = apiKey, onValueChange = { apiKey = it }, placeholder = { Text("••••••••••••••••", color = Color.White.copy(0.4f)) }, visualTransformation = if (showApi) androidx.compose.ui.text.input.VisualTransformation.None else PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(), singleLine = true, colors = OutlinedTextFieldDefaults.colors(focusedTextColor = Color.White, unfocusedTextColor = Color.White, focusedBorderColor = Color(0xFF00E5FF), unfocusedBorderColor = Color.White.copy(0.3f)))
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color(0xFF7C4DFF)).clickable { showApi = !showApi }.padding(horizontal = 16.dp, vertical = 10.dp)) { Text(if (showApi) "Hide" else "Show", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                        Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color.White).clickable { prefs.edit().putString("gemini_key", apiKey).apply() }.padding(horizontal = 16.dp, vertical = 10.dp)) { Text("Save Key", color = Color.Black, fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                    }
                }
            }
            // 5. Voice / Wake - 1 box
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Voice & Bubble", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(6.dp))
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) { Text("Wake Word (Hey Devil)", color = Color.White, fontSize = 14.sp, modifier = Modifier.weight(1f)); Switch(checked = wake, onCheckedChange = { wake = it }) }
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) { Text("Floating Bubble", color = Color.White, fontSize = 14.sp, modifier = Modifier.weight(1f)); Switch(checked = bubble, onCheckedChange = { bubble = it }) }
                    Text("Voice Model: models/gemini-3.0-live", color = Color.White.copy(0.55f), fontSize = 11.sp)
                }
            }
            // 6. Owner - Tab diye, ektar upor arekta na
            item {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                    Text("Owner Control", color = Color(0xFFFFB300), fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("Owner", "PIN").forEach { t ->
                            Box(Modifier.clip(RoundedCornerShape(20.dp)).background(if (tab == t) Color(0xFFFFB300) else Color.White.copy(0.15f)).clickable { tab = t }.padding(horizontal = 16.dp, vertical = 8.dp)) { Text(t, color = if (tab == t) Color.Black else Color.White, fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                    if (tab == "Owner") {
                        Text("Name: Rubel", color = Color.White, fontSize = 14.sp)
                        Text("Username: @rubelislam", color = Color.White.copy(0.65f), fontSize = 13.sp)
                        Text("Email: boss.rubel@email.com", color = Color.White.copy(0.65f), fontSize = 13.sp)
                    } else {
                        OutlinedTextField(value = pin, onValueChange = { if (it.length <= 4) pin = it }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword), visualTransformation = PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(), singleLine = true, colors = OutlinedTextFieldDefaults.colors(focusedTextColor = Color.White, unfocusedTextColor = Color.White))
                        Spacer(Modifier.height(8.dp))
                        Text("4-Digit PIN - App lock er jonno", color = Color.White.copy(0.55f), fontSize = 11.sp)
                    }
                }
            }
            // 7. Logout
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
