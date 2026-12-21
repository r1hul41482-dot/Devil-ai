package com.devil.ruqaiya.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun ChatInputBar(
    onSendText: (String) -> Unit,
    onSendFile: (Uri, String) -> Unit,
    onOpenMic: () -> Unit
) {
    var text by remember { mutableStateOf("") }
    var pickedName by remember { mutableStateOf<String?>(null) }
    var pickedUri by remember { mutableStateOf<Uri?>(null) }

    val picker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) {
            pickedUri = uri
            pickedName = uri.lastPathSegment?.substringAfterLast("/") ?: "File"
        }
    }

    Column(Modifier.fillMaxWidth().background(Color(0xFF0B1226)).padding(10.dp)) {
        // Pick kora file / pic dekhabe
        if (pickedName != null) {
            Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color.White.copy(alpha=0.1f)).padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("📎 $pickedName", color = Color.White, fontSize = 13.sp, modifier = Modifier.weight(1f))
                Text("✕", color = Color.White, modifier = Modifier.clickable { pickedName=null; pickedUri=null })
            }
            Spacer(Modifier.height(8.dp))
        }
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            // Attach - File + Pic 2 tai
            Box(Modifier.size(44.dp).clip(CircleShape).background(Color.White.copy(alpha=0.1f)).clickable { picker.launch("*/*") }, contentAlignment = Alignment.Center) {
                Text("📎", fontSize = 20.sp)
            }
            Spacer(Modifier.width(8.dp))
            TextField(
                value = text,
                onValueChange = { text = it },
                placeholder = { Text("Ruqaiya ke likho...", color = Color.White.copy(alpha=0.5f)) },
                modifier = Modifier.weight(1f).clip(RoundedCornerShape(24.dp)),
                colors = TextFieldDefaults.colors(
                    focusedContainerColor = Color.White.copy(alpha=0.1f),
                    unfocusedContainerColor = Color.White.copy(alpha=0.1f),
                    focusedTextColor = Color.White,
                    unfocusedTextColor = Color.White,
                    focusedIndicatorColor = Color.Transparent,
                    unfocusedIndicatorColor = Color.Transparent
                ),
                maxLines = 4
            )
            Spacer(Modifier.width(8.dp))
            // Mic
            Box(Modifier.size(44.dp).clip(CircleShape).background(Color.White.copy(alpha=0.1f)).clickable { onOpenMic() }, contentAlignment = Alignment.Center) { Text("🎙", fontSize = 20.sp) }
            Spacer(Modifier.width(8.dp))
            // Send
            Box(Modifier.size(48.dp).clip(CircleShape).background(Color(0xFF00E5FF)).clickable {
                if (pickedUri != null) { onSendFile(pickedUri!!, pickedName ?: "File"); pickedUri=null; pickedName=null }
                if (text.isNotBlank()) { onSendText(text); text="" }
            }, contentAlignment = Alignment.Center) { Text("➤", color = Color.Black, fontSize = 20.sp) }
        }
        // Quick chips - ager Novel / Reels gulo
        Row(Modifier.fillMaxWidth().padding(top=10.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
            listOf("📖 Novel","🎬 Reels","📖 Story","💡 Help").forEach {
                Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha=0.08f)).clickable { onSendText(it) }.padding(horizontal=14.dp, vertical=8.dp)) {
                    Text(it, color = Color.White, fontSize = 13.sp)
                }
            }
        }
    }
}
