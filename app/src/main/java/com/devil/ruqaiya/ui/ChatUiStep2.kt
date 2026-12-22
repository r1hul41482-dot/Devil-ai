package com.devil.ruqaiya.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import android.content.Context
import android.content.Intent
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot

data class ChatMsg(val text: String, val isMe: Boolean, val fileName: String? = null, val fileUri: Uri? = null)

@Composable
fun ChatUiStep2(agentManager: AgentManager, snapshot: AppDataSnapshot, onOpenMicSheet: () -> Unit, onOpenHistory: () -> Unit) {
    var input by remember { mutableStateOf("") }
    var msgs by remember { mutableStateOf(listOf(ChatMsg("Assalamu Alaikum Boss! 👋 Ami Ruqaiya, tomar AI assistant. Ajke tomake kivabe help korte pari?", false))) }
    // Asol Brain reply - DB theke, Voice ja bole Chat eo tai dekhabe
    val dbMsgs by agentManager.chatMessages.collectAsState(initial = emptyList())
    val displayMsgs = if (dbMsgs.isEmpty()) msgs else dbMsgs.map { ChatMsg(it.content, it.role == "user") }
    var pendingUri by remember { mutableStateOf<Uri?>(null) }
    var pendingName by remember { mutableStateOf<String?>(null) }
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("ruqaiya_theme", Context.MODE_PRIVATE) }
    var bgUri by remember { mutableStateOf<Uri?>(prefs.getString("chat_bg", null)?.let { Uri.parse(it) }) }
    val pickFile = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? -> if (uri != null) { pendingUri = uri; pendingName = uri.lastPathSegment?.substringAfterLast("/") ?: "File" } }
    val pickBg = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? -> if (uri != null) { try { ctx.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (e: Exception) {}; prefs.edit().putString("chat_bg", uri.toString()).apply(); bgUri = uri } }
    val grad = Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF), Color(0xFFE040FB)))
    // Glass colors - transparent
    val glass = Color.White.copy(alpha = 0.12f)
    val glassBorder = Color.White.copy(alpha = 0.25f)

    fun replyFor(txt: String, file: String?): String {
        val low = txt.lowercase()
        return when {
            "story" in low -> "Obossoi! ✨\n\nEkta shanto sondha... akashe halka beguni alo, batase notun golper gondho. Sekhan theke shuru holo ekta choto golpo. Chao to full golpo boro kore likhe di?"
            "novel" in low -> "Novel likhchi Boss! 📖\n\nChapter 1 - Shuru ta ekta rohosso diye kori? Bolo - romance / thriller / fantasy konta?"
            "reels" in low -> "Reels script ready! 🎬\n\nHook: 'Tumi ki jano...'\nScene 1: 0-3s - Chokh atkano shot\nCTA: Follow for Part 2"
            file != null -> "Peyechi Boss! 📎 \"$file\" ta peye gelam.\n\nTumi bolso: $txt\nAmi file ta dekhe oi onujayi kaj kore dicchi."
            else -> "Bujhlam Boss! \"$txt\" - bolo Story / Novel / Reels konta chai? Ami sathe sathe baniye dibo."
        }
    }

    Box(Modifier.fillMaxSize()) {
        // BACKGROUND - Gallery pic / default gradient
        if (bgUri != null) { AsyncImage(model = bgUri, contentDescription = null, modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop) } else { Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF070B1E), Color(0xFF131A3A), Color(0xFF0B1226))))) }
        // Dark overlay - jate lekha pora jay, glass feel thake
        Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = if (bgUri != null) 0.45f else 0.0f)))

        Column(Modifier.fillMaxSize().padding(start=14.dp, end=14.dp, top=12.dp, bottom=88.dp).imePadding()) {
            // Header - GLASS
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).border(1.dp, glassBorder, RoundedCornerShape(20.dp)).padding(12.dp)) {
                Box(Modifier.size(46.dp).shadow(12.dp, CircleShape).clip(CircleShape).background(grad), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 22.sp) }
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) { Text("Ruqaiya", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp); Text(" ✓", color = Color(0xFF00E5FF), fontSize = 16.sp) }
                    Text("● Online • AI Assistant", color = Color(0xFF00E5FF), fontSize = 11.sp)
                }
                // Theme button - Gallery theke background
                Text("🖼️", fontSize = 22.sp, modifier = Modifier.clickable { pickBg.launch(arrayOf("image/*")) }.padding(4.dp))
                Text("🕘", fontSize = 22.sp, modifier = Modifier.clickable { onOpenHistory() })
            }
            Spacer(Modifier.height(6.dp))
            Box(Modifier.align(Alignment.CenterHorizontally).clip(RoundedCornerShape(20.dp)).background(glass).border(1.dp, glassBorder, RoundedCornerShape(20.dp)).padding(horizontal=12.dp, vertical=4.dp)) { Text("Today", color = Color.White.copy(0.85f), fontSize = 11.sp) }
            Spacer(Modifier.height(10.dp))

            LazyColumn(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(displayMsgs) { m ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = if (m.isMe) Arrangement.End else Arrangement.Start) {
                        if (!m.isMe) { Box(Modifier.size(32.dp).clip(CircleShape).background(grad), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold) }; Spacer(Modifier.width(8.dp)) }
                        Column(Modifier.widthIn(max = 300.dp).shadow(10.dp, RoundedCornerShape(18.dp)).clip(RoundedCornerShape(18.dp)).background(if (m.isMe) Brush.linearGradient(listOf(Color(0xFF00E5FF).copy(0.85f), Color(0xFF7C4DFF).copy(0.85f))) else Brush.linearGradient(listOf(glass, glass))).border(1.dp, glassBorder, RoundedCornerShape(18.dp)).padding(12.dp)) {
                            if (m.fileUri != null) { AsyncImage(model = m.fileUri, contentDescription = null, modifier = Modifier.fillMaxWidth().height(170.dp).clip(RoundedCornerShape(12.dp)), contentScale = ContentScale.Crop); Spacer(Modifier.height(8.dp)) }
                            else if (m.fileName != null) { Text("📄 " + m.fileName, color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold); Spacer(Modifier.height(6.dp)) }
                            Text(m.text, color = Color.White, fontSize = 14.sp, lineHeight = 20.sp)
                        }
                    }
                }
            }
            Spacer(Modifier.height(10.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("📖 Novel", "🎬 Reels", "📖 Story", "💡 Help").forEach { q ->
                    Box(Modifier.clip(RoundedCornerShape(20.dp)).background(glass).border(1.dp, glassBorder, RoundedCornerShape(20.dp)).clickable { input = q.replace("📖 ","").replace("🎬 ","").replace("💡 ","") + " likhe dao" }.padding(horizontal = 12.dp, vertical = 7.dp)) { Text(q, color = Color.White, fontSize = 12.sp) }
                }
            }
            Spacer(Modifier.height(10.dp))
            // Pending - asol photo preview
            if (pendingUri != null) {
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(glass).border(1.dp, glassBorder, RoundedCornerShape(14.dp)).padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    AsyncImage(model = pendingUri, contentDescription = null, modifier = Modifier.size(56.dp).clip(RoundedCornerShape(10.dp)), contentScale = ContentScale.Crop)
                    Spacer(Modifier.width(8.dp))
                    Column(Modifier.weight(1f)) { Text(pendingName ?: "File", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Bold, maxLines = 1); Text("Photo • Ready to send", color = Color.White.copy(0.7f), fontSize = 11.sp) }
                    Text("✕", color = Color.White, fontSize = 18.sp, modifier = Modifier.clickable { pendingUri = null; pendingName = null }.padding(6.dp))
                }
                Spacer(Modifier.height(8.dp))
            }
            // Input - GLASS BAR
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().shadow(12.dp, RoundedCornerShape(28.dp)).clip(RoundedCornerShape(28.dp)).background(glass).border(1.dp, glassBorder, RoundedCornerShape(28.dp)).padding(4.dp)) {
                Box(Modifier.size(44.dp).clip(CircleShape).background(Color.White.copy(0.15f)).clickable { pickFile.launch("*/*") }, contentAlignment = Alignment.Center) { Text("📎", fontSize = 20.sp) }
                TextField(value = input, onValueChange = { input = it }, placeholder = { Text("Message Ruqaiya...", color = Color.White.copy(0.6f)) }, colors = TextFieldDefaults.colors(focusedContainerColor = Color.Transparent, unfocusedContainerColor = Color.Transparent, focusedTextColor = Color.White, unfocusedTextColor = Color.White, focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent), modifier = Modifier.weight(1f))
                Box(Modifier.size(44.dp).clip(CircleShape).background(Color.White.copy(0.15f)).clickable { onOpenMicSheet() }, contentAlignment = Alignment.Center) { Text("🎙", fontSize = 20.sp) }
                Spacer(Modifier.width(6.dp))
                Box(Modifier.size(46.dp).clip(CircleShape).background(grad).clickable {
                    val f = pendingName; val fu = pendingUri; val txt = input.trim()
                    if (f != null || txt.isNotBlank()) { val sendTxt = txt.ifBlank { "Ei pic ta dekho" }; input = ""; pendingUri = null; pendingName = null; try { agentManager.sendChatOrCommand(sendTxt) } catch (e: Exception) {} }
                }, contentAlignment = Alignment.Center) { Text("➤", color = Color.White, fontSize = 20.sp) }
            }
        }
    }
}
