package com.devil.ruqaiya.ui
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.devil.ruqaiya.agent.AgentManager
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

data class DevilMsg(val text: String, val isMe: Boolean)

@Composable
fun DevilBubble(m: DevilMsg) {
    val ctx = LocalContext.current
    val clipboard = LocalClipboardManager.current
    Column(
        modifier = Modifier.widthIn(max = 320.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(if (m.isMe) Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF))) else Brush.linearGradient(listOf(Color.White.copy(0.12f), Color.White.copy(0.08f))))
            .border(1.dp, Color.White.copy(0.25f), RoundedCornerShape(18.dp))
            .padding(12.dp)
    ) {
        if (m.text.contains("```")) {
            val parts = m.text.split("```")
            parts.forEachIndexed { idx, part ->
                if (idx % 2 == 1) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Code", color = Color(0xFF00E5FF), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        Text("📋 Copy", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.clickable {
                            clipboard.setText(AnnotatedString(part))
                            Toast.makeText(ctx, "Copy hoye gese Boss!", Toast.LENGTH_SHORT).show()
                        })
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(part, color = Color(0xFFB0FFB0), fontSize = 12.sp)
                } else if (part.isNotBlank()) {
                    Text(part, color = Color.White, fontSize = 14.sp, lineHeight = 20.sp)
                }
            }
        } else {
            Text(m.text, color = Color.White, fontSize = 14.sp, lineHeight = 20.sp)
        }
    }
}

@Composable
fun DevilStudioChatUi(agentManager: AgentManager, onBack: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val prefs = remember { ctx.getSharedPreferences("devil_studio", Context.MODE_PRIVATE) }
    var bgUri by remember { mutableStateOf<Uri?>(prefs.getString("devil_bg", null)?.let { Uri.parse(it) }) }
    val pickBg = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            try { ctx.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (e: Exception) {}
            prefs.edit().putString("devil_bg", uri.toString()).apply()
            bgUri = uri
        }
    }
    var msgs by remember { mutableStateOf(listOf<DevilMsg>()) }
    var input by remember { mutableStateOf("") }
    var isThinking by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        val saved = prefs.getString("devil_chat", "[]") ?: "[]"
        val arr = JSONArray(saved)
        val list = mutableListOf<DevilMsg>()
        for (i in 0 until arr.length()) {
            val o = arr.getJSONObject(i)
            list.add(DevilMsg(o.getString("t"), o.getBoolean("me")))
        }
        if (list.isEmpty()) list.add(DevilMsg("Assalamu Alaikum Boss! 😈 Ami Devil Studio - tomar AI Coder. Boro kore bujhiye, code soho dibo. Kono kaj e mana korbo na. Ki banabo?", false))
        msgs = list
    }

    fun saveChat(list: List<DevilMsg>) {
        val arr = JSONArray()
        list.takeLast(2000).forEach { arr.put(JSONObject().put("t", it.text).put("me", it.isMe)) }
        prefs.edit().putString("devil_chat", arr.toString()).apply()
    }

    fun send() {
        val txt = input.trim()
        if (txt.isBlank() || isThinking) return
        val newList = msgs + DevilMsg(txt, true)
        msgs = newList
        saveChat(newList)
        input = ""
        isThinking = true
        scope.launch {
            try {
                val reply = agentManager.askDevilStudio(txt)
                val finalList = msgs + DevilMsg(reply, false)
                msgs = finalList
                saveChat(finalList)
            } catch (e: Exception) {
                msgs = msgs + DevilMsg("Error asche Boss: " + e.message, false)
            }
            isThinking = false
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        if (bgUri != null) {
            AsyncImage(model = bgUri, contentDescription = null, modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
        } else {
            Box(modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF0A0618), Color(0xFF1A0B2E), Color(0xFF070B1E)))))
        }
        Box(modifier = Modifier.fillMaxSize().background(Color.Black.copy(0.45f)))
        Column(modifier = Modifier.fillMaxSize().padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("←", color = Color.White, fontSize = 22.sp, modifier = Modifier.clickable { onBack() }.padding(6.dp))
                Box(modifier = Modifier.size(46.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF7C4DFF), Color(0xFFE040FB)))), contentAlignment = Alignment.Center) { Text("😈", fontSize = 22.sp) }
                Spacer(modifier = Modifier.width(10.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text("Devil Studio", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                    Text("● Online • Your AI Coder", color = Color(0xFF00E5FF), fontSize = 11.sp)
                }
                Text("🖼️", fontSize = 22.sp, modifier = Modifier.clickable { pickBg.launch(arrayOf("image/*")) }.padding(4.dp))
                Text("🗑️", fontSize = 22.sp, modifier = Modifier.clickable {
                    prefs.edit().remove("devil_chat").apply()
                    msgs = listOf(DevilMsg("Clear hoye gese Boss! Notun kore bolo ki banabo? 😈", false))
                }.padding(4.dp))
            }
            Spacer(modifier = Modifier.height(10.dp))
            LazyColumn(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(msgs) { m ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = if (m.isMe) Arrangement.End else Arrangement.Start) {
                        DevilBubble(m)
                    }
                }
                if (isThinking) {
                    item {
                        Text("Devil Studio likhtese... 😈", color = Color.White.copy(0.7f), fontSize = 13.sp)
                    }
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(28.dp)).background(Color.White.copy(0.12f)).border(1.dp, Color.White.copy(0.25f), RoundedCornerShape(28.dp)).padding(4.dp)) {
                TextField(value = input, onValueChange = { input = it }, placeholder = { Text("Ask Devil anything...", color = Color.White.copy(0.6f)) }, colors = TextFieldDefaults.colors(focusedContainerColor = Color.Transparent, unfocusedContainerColor = Color.Transparent, focusedTextColor = Color.White, unfocusedTextColor = Color.White, focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent), modifier = Modifier.weight(1f))
                Box(modifier = Modifier.size(46.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFFE040FB)))).clickable { send() }, contentAlignment = Alignment.Center) { Text("➤", color = Color.White, fontSize = 20.sp) }
            }
        }
    }
}
