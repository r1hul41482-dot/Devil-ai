package com.devil.ruqaiya.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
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

// SUDHU UI - PIC NAI - Feature same
@Composable
fun HomeUiStep1(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    onOpenSettings: () -> Unit,
    onOpenChat: () -> Unit,
    onOpenAgents: (Int) -> Unit,
    onOpenMicSheet: () -> Unit
) {
    val userName = snapshot.user?.name?.ifBlank { "Boss" } ?: "Boss"
    Column(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF0B1226), Color(0xFF131A3A), Color(0xFF0B1226)))).padding(16.dp)) {
        // Top Bar - Pic 1
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(42.dp).clip(CircleShape).background(Brush.linearGradient(listOf(Color(0xFF00E5FF), Color(0xFF7C4DFF)))), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp) }
            Spacer(Modifier.width(10.dp))
            Column { Text("Ruqaiya Pro", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp); Text("Your AI, Your Way • Online", color = Color(0xFF00E5FF), fontSize = 11.sp) }
            Spacer(Modifier.weight(1f))
            Text("🔔", fontSize = 22.sp, modifier = Modifier.clickable { onOpenSettings() })
        }
        Spacer(Modifier.height(16.dp))
        // Hero - Pic 1, PIC er jaygay R logo
        Box(Modifier.fillMaxWidth().height(190.dp).shadow(20.dp, RoundedCornerShape(24.dp)).clip(RoundedCornerShape(24.dp)).background(Brush.linearGradient(listOf(Color(0xFF1A2B6D), Color(0xFF6A1B9A), Color(0xFF00ACC1)))).clickable { onOpenChat() }.padding(16.dp)) {
            Row(Modifier.fillMaxSize(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Assalamu Alaikum,", color = Color(0xFF00E5FF), fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    Text("Hi, I'm Ruqaiya", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 22.sp)
                    Text("How can I help you today?", color = Color.White.copy(alpha = 0.8f), fontSize = 13.sp)
                    Spacer(Modifier.height(10.dp))
                    Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color(0xFFB3E5FC)).padding(horizontal = 14.dp, vertical = 8.dp)) { Text("✦ Ask Ruqaiya →", color = Color.Black, fontWeight = FontWeight.Bold, fontSize = 13.sp) }
                }
                Box(Modifier.size(100.dp).clip(RoundedCornerShape(18.dp)).background(Color.White.copy(alpha = 0.2f)), contentAlignment = Alignment.Center) { Text("R", color = Color.White, fontSize = 52.sp, fontWeight = FontWeight.Black) }
            }
        }
        Spacer(Modifier.height(16.dp))
        // Search - Pic 1
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha = 0.08f)).clickable { onOpenChat() }.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) { Text("Ask me anything...", color = Color.White.copy(alpha = 0.8f), fontSize = 14.sp); Text("I can write, plan, learn & do more", color = Color.White.copy(alpha = 0.5f), fontSize = 11.sp) }
            Text("🎙", fontSize = 24.sp, modifier = Modifier.clickable { onOpenMicSheet() })
        }
        Spacer(Modifier.height(16.dp))
        // Assistant + Agent - Pic 1
        Row(Modifier.fillMaxWidth()) {
            Column(Modifier.weight(1f).clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha = 0.08f)).clickable { onOpenChat() }.padding(16.dp)) { Text("🤖", fontSize = 30.sp); Spacer(Modifier.height(8.dp)); Text("Assistant", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp); Text("Chat, answer & create", color = Color.White.copy(alpha = 0.6f), fontSize = 12.sp) }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f).clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha = 0.08f)).clickable { onOpenAgents(1) }.padding(16.dp)) { Text("🚀", fontSize = 30.sp); Spacer(Modifier.height(8.dp)); Text("Agent", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp); Text("Automate tasks for you", color = Color.White.copy(alpha = 0.6f), fontSize = 12.sp) }
        }
        Spacer(Modifier.height(16.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            HomeQuick("🎙", "Voice") { onOpenMicSheet() }
            HomeQuick("💬", "Chat") { onOpenChat() }
            HomeQuick("✅", "Tasks") { onOpenAgents(1) }
            HomeQuick("⚙️", "Settings") { onOpenSettings() }
        }
    }
}
@Composable
fun HomeQuick(emoji: String, label: String, onClick: () -> Unit) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clickable { onClick() }) {
        Box(Modifier.size(56.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.08f)), contentAlignment = Alignment.Center) { Text(emoji, fontSize = 24.sp) }
        Spacer(Modifier.height(6.dp)); Text(label, color = Color.White, fontSize = 12.sp)
    }
}
