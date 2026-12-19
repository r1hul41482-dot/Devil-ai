package com.devil.ruqaiya.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot

@Composable
fun HomeScreen(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    onOpenSettings: () -> Unit,
    onOpenChat: () -> Unit,
    onOpenAgents: (Int) -> Unit,
    onOpenMicSheet: () -> Unit
) {
    val userName = snapshot.user?.name?.ifBlank { "Boss" } ?: "Boss"
    LazyColumn(
        modifier = Modifier.fillMaxSize().background(RuqaiyaColors.Background).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth().clickable { onOpenChat() }) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(64.dp).clip(RoundedCornerShape(18.dp)).background(RuqaiyaColors.VioletToRoseBrush), contentAlignment = Alignment.Center) {
                        Text("R", color = Color.White, fontSize = 32.sp, fontWeight = FontWeight.Black)
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text("Assalamu Alaikum, $userName", color = Color.White, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                        Text("Ami Ruqaiya - tomar AI Assistant", color = RuqaiyaColors.Cyan, fontSize = 13.sp)
                        Text("Tap kore kotha bolo", color = RuqaiyaColors.TextSecondary, fontSize = 12.sp)
                    }
                    Icon(Icons.Default.Chat, null, tint = RuqaiyaColors.Cyan)
                }
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                HomeMiniCard(Modifier.weight(1f), Icons.Default.AutoAwesome, "Assistant", "Chat / Ask", RuqaiyaColors.Cyan) { onOpenChat() }
                HomeMiniCard(Modifier.weight(1f), Icons.Default.SmartToy, "Agent", "Tasks / Auto", RuqaiyaColors.Violet) { onOpenAgents(1) }
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                HomeMiniCard(Modifier.weight(1f), Icons.Default.Mic, "Voice", "Kotha bolo", RuqaiyaColors.RoseGold) { onOpenMicSheet() }
                HomeMiniCard(Modifier.weight(1f), Icons.Default.Settings, "Settings", "API Keys", RuqaiyaColors.Cyan) { onOpenSettings() }
            }
        }
    }
}

@Composable
private fun HomeMiniCard(modifier: Modifier, icon: ImageVector, title: String, sub: String, tint: Color, onClick: () -> Unit) {
    RuqaiyaGlassCard(modifier = modifier.clickable { onClick() }) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Icon(icon, null, tint = tint, modifier = Modifier.size(26.dp))
            Text(title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
            Text(sub, color = RuqaiyaColors.TextSecondary, fontSize = 12.sp)
        }
    }
}
