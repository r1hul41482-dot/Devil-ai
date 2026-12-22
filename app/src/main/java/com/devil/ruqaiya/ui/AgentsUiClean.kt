package com.devil.ruqaiya.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

data class AgentItem(val name: String, val desc: String, val letter: String, val color: Color, var on: Boolean)

@Composable
fun AgentsUiClean(onChatWithAgent: (String) -> Unit = {}) {
    var agents by remember { mutableStateOf(listOf(
        AgentItem("Novel Writer", "Story drafting & editing", "N", Color(0xFF2196F3), true),
        AgentItem("Research Assistant", "Web search & summaries", "R", Color(0xFF9C27B0), true),
        AgentItem("Content Creator", "Posts, captions & scripts", "C", Color(0xFF4CAF50), true),
        AgentItem("Data Analyst", "Insights & reports", "D", Color(0xFFFF9800), false),
        AgentItem("Email Manager", "Drafts & inbox sorting", "E", Color(0xFFE91E63), true),
        AgentItem("Voice Assistant", "Offline voice & Wake Word", "V", Color(0xFF00BCD4), true),
        AgentItem("Story Teller", "Story & poem", "S", Color(0xFF795548), false),
        AgentItem("Code Helper", "HTML builder, Termux & scripts", "C", Color(0xFF607D8B), false)
    )) }
    val selected = agents.firstOrNull { it.on } ?: agents[0]
    val grad = Brush.linearGradient(listOf(Color(0xFF2196F3), Color(0xFF7C4DFF)))
    val bg = Color(0xFF070B1E)
    val card = Color(0xFF131A3A)

    Column(Modifier.fillMaxSize().background(bg).padding(16.dp)) {
        // Header
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text("AI Agents", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
            Text("30 Agents", color = Color.White.copy(0.6f), fontSize = 12.sp)
        }
        Spacer(Modifier.height(16.dp))
        // Selected Card - GRADIENT
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(grad).padding(16.dp)) {
            Text("✦ Selected Agent", color = Color.White.copy(0.85f), fontSize = 12.sp)
            Spacer(Modifier.height(8.dp))
            Text(selected.name, color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Spacer(Modifier.height(4.dp))
            Text(selected.desc, color = Color.White.copy(0.8f), fontSize = 13.sp, maxLines = 2)
            Spacer(Modifier.height(14.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color.White).clickable { onChatWithAgent(selected.name) }.padding(horizontal = 16.dp, vertical = 10.dp)) {
                    Text("Chat with ${selected.name}  →", color = Color.Black, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                }
                Box(Modifier.size(48.dp).clip(RoundedCornerShape(12.dp)).background(Color.White.copy(0.2f)), contentAlignment = Alignment.Center) { Text("📖", fontSize = 22.sp) }
            }
        }
        Spacer(Modifier.height(18.dp))
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text("All Agents", color = Color.White, fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
            Text("${agents.count { it.on }} active", color = Color(0xFF7C8DB0), fontSize = 12.sp)
        }
        Spacer(Modifier.height(12.dp))
        // List - protita row alada, overlap impossible
        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.weight(1f)) {
            items(agents, key = { it.name }) { a ->
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(card).clickable { agents = agents.map { if (it.name == a.name) it.copy(on = !it.on) else it } }.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(48.dp).clip(CircleShape).background(a.color), contentAlignment = Alignment.Center) { Text(a.letter, color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold) }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(a.name, color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Spacer(Modifier.height(2.dp))
                        Text(a.desc, color = Color.White.copy(0.6f), fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Spacer(Modifier.width(8.dp))
                    Switch(checked = a.on, onCheckedChange = { agents = agents.map { if (it.name == a.name) it.copy(on = it.on.not()) else it } }, colors = SwitchDefaults.colors(checkedThumbColor = Color.White, checkedTrackColor = Color(0xFF2196F3)))
                }
            }
        }
    }
}
