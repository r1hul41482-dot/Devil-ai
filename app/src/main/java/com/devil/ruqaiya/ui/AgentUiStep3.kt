package com.devil.ruqaiya.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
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

// SUDHU UI - PIC NAI - Agent logic same
@Composable
fun AgentUiStep3(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    initialAgentId: Int,
    onNavigateChat: () -> Unit
) {
    var selected by remember(initialAgentId) { mutableStateOf(initialAgentId.coerceIn(1, 30)) }
    val agents = listOf(
        Triple(10, "Researcher", "Web search, news & live facts"),
        Triple(6, "Creative Writer", "Notes, stories, captions & CV"),
        Triple(24, "Code Helper", "HTML5 builder, Termux & scripts"),
        Triple(2, "Voice Assistant", "Offline voice & Wake Word"),
        Triple(1, "Novel Writer", "Novel, chapter & story"),
        Triple(3, "Content Creator", "Reels script & captions"),
        Triple(4, "Story Teller", "Story & poem"),
        Triple(5, "Study Helper", "Homework & notes")
    )
    Column(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF0B1226), Color(0xFF131A3A), Color(0xFF0B1226)))).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(42.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp) }
            Spacer(Modifier.width(10.dp))
            Column(Modifier.weight(1f)) { Text("AI Agents", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 22.sp); Text("30 Agents • Choose one", color = Color(0xFF00E5FF), fontSize = 12.sp) }
            Text("✦", color = Color(0xFF00E5FF), fontSize = 24.sp)
        }
        Spacer(Modifier.height(14.dp))
        Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))).padding(16.dp)) {
            Column { Text("Selected Agent", color = Color.White.copy(alpha = 0.8f), fontSize = 12.sp); Text(agents.firstOrNull { it.first == selected }?.second ?: "Agent $selected", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp); Spacer(Modifier.height(8.dp)); Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color.White).clickable { onNavigateChat() }.padding(horizontal = 14.dp, vertical = 8.dp)) { Text("Chat with Agent →", color = Color(0xFF7C4DFF), fontWeight = FontWeight.Bold, fontSize = 13.sp) } }
        }
        Spacer(Modifier.height(14.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            itemsIndexed(agents) { _, a ->
                val isSel = a.first == selected
                val on = try { snapshot.agentToggles[a.first] ?: true } catch (e: Exception) { true }
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(if (isSel) Color(0xFF00E5FF).copy(alpha = 0.15f) else Color.White.copy(alpha = 0.06f)).clickable { selected = a.first }.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(44.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))), contentAlignment = Alignment.Center) { Text(a.second.take(1), color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp) }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) { Text(a.second, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp); Text(a.third, color = Color.White.copy(alpha = 0.6f), fontSize = 12.sp) }
                    Text(if (on) "● ON" else "○ OFF", color = if (on) Color(0xFF00E5FF) else Color.White.copy(alpha = 0.5f), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
