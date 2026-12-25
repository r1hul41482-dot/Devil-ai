package com.devil.ruqaiya.ui

import android.content.Context
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage

data class AgentItem(val name: String, val desc: String, val letter: String, val color: Color, var on: Boolean)

@Composable
fun AgentsUiClean(onChatWithAgent: (String) -> Unit = {}) {
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("ruqaiya_theme", Context.MODE_PRIVATE) }
    // Chat er motoi same saved background
    val bgUri by remember { mutableStateOf(prefs.getString("chat_bg", null)?.let { Uri.parse(it) }) }

    var agents by remember { mutableStateOf(listOf(
        AgentItem("Novel Writer", "Novel, chapter & story", "N", Color(0xFF2196F3), true),
        AgentItem("Creative Writer", "Notes, stories, captions & CV", "C", Color(0xFF2196F3), false),
        AgentItem("Code Helper", "HTML5 builder, Termux & scripts", "C", Color(0xFF2196F3), false),
        AgentItem("Devil Studio", "Your AI Coder - Kono kaj e mana korbe na", "😈", Color(0xFF7C4DFF), true),
        AgentItem("Voice Assistant", "Offline voice & Wake Word", "V", Color(0xFF2196F3), true),
        AgentItem("50 Voice Commands", "Torch, WhatsApp, YouTube, Camera, Call, Message, Scroll, Screen Read, Battery, Time, Date, WiFi, Bluetooth + aro", "50", Color(0xFF00C853), true),
        AgentItem("Content Creator", "Reels script & captions", "C", Color(0xFF2196F3), true),
        AgentItem("Story Teller", "Story & poem", "S", Color(0xFF2196F3), false),
        AgentItem("Research Assistant", "Web search & summaries", "R", Color(0xFF9C27B0), true),
        AgentItem("Data Analyst", "Insights & reports", "D", Color(0xFFFF9800), false)
    )) }
    val selected = agents.firstOrNull { it.on } ?: agents[0]
    // Chat er glass - transparent
    val glass = Color.White.copy(0.12f)
    val glassBorder = Color.White.copy(0.25f)

    Box(Modifier.fillMaxSize()) {
        // 1. Background - Chat er tai
        if (bgUri != null) {
            AsyncImage(model = bgUri, contentDescription = null, modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
            Box(Modifier.fillMaxSize().background(Color.Black.copy(0.45f)))
        } else {
            Box(Modifier.fillMaxSize().background(Brush.linearGradient(listOf(Color(0xFF070B1E), Color(0xFF1A0B2E)))))
        }

        Column(Modifier.fillMaxSize().padding(16.dp)) {
            // Header - glass text
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(52.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold) }
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text("AI Agents", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                    Text("30 Agents • Choose one", color = Color(0xFF00E5FF), fontSize = 13.sp, maxLines = 1)
                }
                Text("✦", color = Color(0xFF00E5FF), fontSize = 26.sp)
            }
            Spacer(Modifier.height(16.dp))
            // Selected - GLASS, gradient na
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(glass).padding(16.dp)) {
                Text("Selected Agent", color = Color.White.copy(0.8f), fontSize = 12.sp)
                Spacer(Modifier.height(4.dp))
                Text(selected.name, color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Spacer(Modifier.height(10.dp))
                // FIX: Button choto - lekha katbe na
                Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color.White).clickable { onChatWithAgent(selected.name) }.padding(horizontal = 18.dp, vertical = 10.dp)) {
                    Text("Chat →", color = Color.Black, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                }
            }
            Spacer(Modifier.height(16.dp))
            // List - GLASS card sob
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(bottom = 90.dp) // Bottom nav er niche jabe na
            ) {
                items(agents, key = { it.name }) { a ->
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(if (a.on) Color(0xFF00E5FF).copy(0.18f) else glass).clickable { if (a.name == "Devil Studio") { onChatWithAgent("Devil Studio") } else { agents = agents.map { if (it.name == a.name) it.copy(on = !it.on) else it } } }.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(Modifier.size(48.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))), contentAlignment = Alignment.Center) { Text(a.letter, color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold) }
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(a.name, color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Spacer(Modifier.height(2.dp))
                            Text(a.desc, color = Color.White.copy(0.65f), fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        Spacer(Modifier.width(8.dp))
                        // Switch er bodole ON/OFF text - clean, vul hobe na
                        Text(if (a.on) "● ON" else "○ OFF", color = if (a.on) Color(0xFF00E5FF) else Color.White.copy(0.5f), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
