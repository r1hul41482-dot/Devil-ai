package com.devil.ruqaiya.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot

// SUDHU UI - PIC NAI - Chat logic same
@Composable
fun ChatUiStep2(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    onOpenMicSheet: () -> Unit,
    onOpenHistory: () -> Unit
) {
    var input by remember { mutableStateOf("") }
    var msgs by remember { mutableStateOf(listOf("Assalamu Alaikum Boss! Ami Ruqaiya. Ki korte pari?" to false, "Hi Ruqaiya! Help me write something." to true)) }
    var pendingUri by remember { mutableStateOf<Uri?>(null) }
    var pendingName by remember { mutableStateOf<String?>(null) }
    val pickFile = rememberLauncherForActivityResult(contract = ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) { pendingUri = uri; pendingName = uri.lastPathSegment?.substringAfterLast("/") ?: "File" }
    }
    Column(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF0B1226), Color(0xFF131A3A), Color(0xFF0B1226)))).padding(start=16.dp, end=16.dp, top=16.dp, bottom=90.dp).imePadding()) {
        // Top - Pic 2
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(42.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp) }
            Spacer(Modifier.width(10.dp))
            Column(Modifier.weight(1f)) { Text("Ruqaiya", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp); Text("● Online • AI Assistant", color = Color(0xFF00E5FF), fontSize = 11.sp) }
            Text("🕘", fontSize = 22.sp, modifier = Modifier.clickable { onOpenHistory() })
        }
        Spacer(Modifier.height(14.dp))
        LazyColumn(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(msgs) { (t, isMe) ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = if (isMe) Arrangement.End else Arrangement.Start) {
                    if (!isMe) { Box(Modifier.size(32.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold) }; Spacer(Modifier.width(8.dp)) }
                    Box(Modifier.widthIn(max = 280.dp).clip(RoundedCornerShape(16.dp)).background(if (isMe) Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF))) else Brush.linearGradient(listOf(Color(0xFF1E2A4A), Color(0xFF1E2A4A)))).padding(12.dp)) { Text(t, color = Color.White, fontSize = 14.sp) }
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("📖 Novel", "🎬 Reels", "📖 Story", "💡 Help").forEach { q ->
                Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha = 0.08f)).clickable { input = q.replace("📖 ","").replace("🎬 ","").replace("💡 ","") + " likhe dao" }.padding(horizontal = 10.dp, vertical = 6.dp)) { Text(q, color = Color.White, fontSize = 12.sp) }
            }
        }
        // Pending file - ChatGPT er moto, Send na chaple jabe na
        if (pendingName != null) {
            Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Color.White.copy(alpha=0.12f)).padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("📎 " + (pendingName ?: "File"), color = Color.White, fontSize = 13.sp, modifier = Modifier.weight(1f))
                Text("✕", color = Color.White, modifier = Modifier.clickable { pendingUri = null; pendingName = null })
            }
            Spacer(Modifier.height(8.dp))
        }
        Spacer(Modifier.height(10.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(48.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.1f)).clickable { pickFile.launch("*/*") }, contentAlignment = Alignment.Center) { Text("📎", fontSize = 22.sp) }
            Spacer(Modifier.width(8.dp))
            TextField(value = input, onValueChange = { input = it }, placeholder = { Text("Type a message...", color = Color.White.copy(alpha = 0.5f)) }, colors = TextFieldDefaults.colors(focusedContainerColor = Color.White.copy(alpha = 0.08f), unfocusedContainerColor = Color.White.copy(alpha = 0.08f), focusedTextColor = Color.White, unfocusedTextColor = Color.White), modifier = Modifier.weight(1f).clip(RoundedCornerShape(24.dp)))
            Spacer(Modifier.width(8.dp))
            Box(Modifier.size(48.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.1f)).clickable { onOpenMicSheet() }, contentAlignment = Alignment.Center) { Text("🎙", fontSize = 22.sp) }
            Spacer(Modifier.width(8.dp))
            Box(Modifier.size(48.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))).clickable { val f = pendingName; val txt = input.trim(); if (f != null || txt.isNotBlank()) { val full = if (f != null && txt.isNotBlank()) "📎 $f\n$txt" else if (f != null) "📎 $f pathalam" else txt; msgs = msgs + (full to true); input = ""; pendingUri = null; pendingName = null; try { agentManager.sendChatOrCommand(full) } catch (e: Exception) {}; msgs = msgs + ("Peyechi Boss! ${if (f != null) "\"$f\" file ta " else ""}${if (txt.isNotBlank()) "tumi bolso: $txt. " else ""}Ami ekhon offline Devil Brain diye vabchi, API key lagale aro valo reply dibo." to false) } }, contentAlignment = Alignment.Center) { Text("➤", color = Color.White, fontSize = 20.sp) }
        }
    }
}
