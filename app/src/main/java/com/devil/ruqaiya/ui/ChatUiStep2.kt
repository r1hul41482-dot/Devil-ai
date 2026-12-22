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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot

data class ChatMsg(val text: String, val isMe: Boolean, val fileName: String? = null)

@Composable
fun ChatUiStep2(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    onOpenMicSheet: () -> Unit,
    onOpenHistory: () -> Unit
) {
    var input by remember { mutableStateOf("") }
    var msgs by remember { mutableStateOf(listOf(ChatMsg("Assalamu Alaikum Boss! 👋 Ami Ruqaiya, tomar AI assistant. Ajke tomake kivabe help korte pari?", false))) }
    var pendingUri by remember { mutableStateOf<Uri?>(null) }
    var pendingName by remember { mutableStateOf<String?>(null) }
    val pickFile = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) { pendingUri = uri; pendingName = uri.lastPathSegment?.substringAfterLast("/") ?: "File" }
    }
    val grad = Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF), Color(0xFFE040FB)))
    val bg = Brush.verticalGradient(listOf(Color(0xFF070B1E), Color(0xFF131A3A), Color(0xFF0B1226)))

    fun replyFor(txt: String, file: String?): String {
        val low = txt.lowercase()
        val isImg = file?.lowercase()?.let { it.endsWith(".png") || it.endsWith(".jpg") || it.endsWith(".jpeg") || it.endsWith(".webp") } ?: false
        return when {
            "story" in low -> "Obossoi! ✨\n\n${if (isImg) "Ei photo ta dekhe mone hocche - " else ""}Ekta shanto sondha... akashe halka beguni alo, batase notun golper gondho. Sekhan theke shuru holo ekta choto golpo, jeta sudhu tomar jonno. Chao to ami full golpo ta boro kore likhe di?"
            "novel" in low -> "Novel likhchi Boss! 📖\n\nChapter 1 - Shuru ta ekta rohosso diye kori? Tumi bolo - romance / thriller / fantasy konta chai, ami oivabe sajiye dibo."
            "reels" in low -> "Reels script ready! 🎬\n\nHook: 'Tumi ki jano...'\nScene 1: 0-3s - Chokh atkano shot\nScene 2: 3-15s - Main golpo\nCTA: Follow for Part 2"
            file != null -> "Peyechi Boss! 📎 \"$file\" ta peye gelam.\n\nTumi bolso: $txt\nAmi file ta dekhe oi onujayi kaj kore dicchi. Aro detail bolo - ami exactly oivabe baniye dibo."
            "hi" == low.trim() || "hello" == low.trim() -> "Hi Boss! 😊 Kemon acho? Ajke ki likhbo - Story, Novel, na Reels?"
            else -> "Bujhlam Boss! \"$txt\" - ei niye ami vabchi.\n\nTumi ektu bolo - Story / Novel / Reels / Caption konta chai? Ami sathe sathe baniye dibo."
        }
    }

    Column(Modifier.fillMaxSize().background(bg).padding(start=14.dp, end=14.dp, top=12.dp, bottom=88.dp).imePadding()) {
        // Header - Glow Avatar
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha=0.06f)).border(1.dp, Color.White.copy(alpha=0.12f), RoundedCornerShape(20.dp)).padding(12.dp)) {
            Box(Modifier.size(46.dp).shadow(12.dp, CircleShape).clip(CircleShape).background(grad), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 22.sp) }
            Spacer(Modifier.width(10.dp))
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) { Text("Ruqaiya", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp); Text(" ✓", color = Color(0xFF00E5FF), fontSize = 16.sp) }
                Text("● Online • AI Assistant", color = Color(0xFF00E5FF), fontSize = 11.sp)
            }
            Text("🕘", fontSize = 22.sp, modifier = Modifier.clickable { onOpenHistory() })
        }
        Spacer(Modifier.height(6.dp))
        Box(Modifier.align(Alignment.CenterHorizontally).clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha=0.08f)).padding(horizontal=12.dp, vertical=4.dp)) { Text("Today", color = Color.White.copy(alpha=0.7f), fontSize = 11.sp) }
        Spacer(Modifier.height(10.dp))

        LazyColumn(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(msgs) { m ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = if (m.isMe) Arrangement.End else Arrangement.Start) {
                    if (!m.isMe) { Box(Modifier.size(32.dp).clip(CircleShape).background(grad), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold) }; Spacer(Modifier.width(8.dp)) }
                    Column(Modifier.widthIn(max = 300.dp).shadow(8.dp, RoundedCornerShape(18.dp)).clip(RoundedCornerShape(18.dp)).background(if (m.isMe) grad else Brush.linearGradient(listOf(Color(0xFF1E2A4A), Color(0xFF1E2A4A)))).border(1.dp, Color.White.copy(alpha=0.12f), RoundedCornerShape(18.dp)).padding(12.dp)) {
                        if (m.fileName != null) {
                            Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Brush.linearGradient(listOf(Color(0xFFFF9A3C), Color(0xFFFF5E7A)))).padding(12.dp)) {
                                Column { Text(if (m.fileName.lowercase().endsWith(".png") || m.fileName.lowercase().endsWith(".jpg")) "🖼️ Photo" else "📄 File", fontSize = 22.sp); Text(m.fileName, color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                            }
                            Spacer(Modifier.height(8.dp))
                        }
                        Text(m.text, color = Color.White, fontSize = 14.sp, lineHeight = 20.sp)
                    }
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("📖 Novel", "🎬 Reels", "📖 Story", "💡 Help").forEach { q ->
                Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha = 0.08f)).border(1.dp, Color.White.copy(alpha=0.12f), RoundedCornerShape(20.dp)).clickable { input = q.replace("📖 ","").replace("🎬 ","").replace("💡 ","") + " likhe dao" }.padding(horizontal = 12.dp, vertical = 7.dp)) { Text(q, color = Color.White, fontSize = 12.sp) }
            }
        }
        Spacer(Modifier.height(10.dp))
        // Pending file - ChatGPT style
        if (pendingName != null) {
            Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Color.White.copy(alpha=0.12f)).border(1.dp, Color(0xFF00E5FF).copy(alpha=0.4f), RoundedCornerShape(14.dp)).padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("📎 " + (pendingName ?: "File"), color = Color.White, fontSize = 13.sp, modifier = Modifier.weight(1f))
                Text("✕ Remove", color = Color(0xFFFF8A80), fontSize = 12.sp, modifier = Modifier.clickable { pendingUri = null; pendingName = null })
            }
            Spacer(Modifier.height(8.dp))
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(48.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.1f)).border(1.dp, Color.White.copy(alpha=0.15f), CircleShape).clickable { pickFile.launch("*/*") }, contentAlignment = Alignment.Center) { Text("📎", fontSize = 22.sp) }
            Spacer(Modifier.width(8.dp))
            TextField(value = input, onValueChange = { input = it }, placeholder = { Text("Message Ruqaiya...", color = Color.White.copy(alpha = 0.5f)) }, colors = TextFieldDefaults.colors(focusedContainerColor = Color.White.copy(alpha = 0.08f), unfocusedContainerColor = Color.White.copy(alpha = 0.08f), focusedTextColor = Color.White, unfocusedTextColor = Color.White), modifier = Modifier.weight(1f).clip(RoundedCornerShape(24.dp)))
            Spacer(Modifier.width(8.dp))
            Box(Modifier.size(48.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.1f)).clickable { onOpenMicSheet() }, contentAlignment = Alignment.Center) { Text("🎙", fontSize = 22.sp) }
            Spacer(Modifier.width(8.dp))
            Box(Modifier.size(48.dp).shadow(10.dp, CircleShape).clip(CircleShape).background(grad).clickable {
                val f = pendingName; val txt = input.trim()
                if (f != null || txt.isNotBlank()) {
                    msgs = msgs + ChatMsg(txt.ifBlank { "File pathalam" }, true, f)
                    input = ""; pendingUri = null; pendingName = null
                    try { agentManager.sendChatOrCommand(txt) } catch (e: Exception) {}
                    msgs = msgs + ChatMsg(replyFor(txt, f), false)
                }
            }, contentAlignment = Alignment.Center) { Text("➤", color = Color.White, fontSize = 20.sp) }
        }
    }
}
